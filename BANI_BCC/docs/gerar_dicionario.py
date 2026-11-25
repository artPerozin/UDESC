"""Gera o dicionário de dados (notação relacional) lendo o catálogo do PostgreSQL."""
from collections import defaultdict

from app.tabelas import TABELAS

COLUNAS = """
SELECT table_name, column_name, data_type, character_maximum_length,
       numeric_precision, numeric_scale, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position
"""

RESTRICOES = """
SELECT c.relname, con.contype, pg_get_constraintdef(con.oid),
       ARRAY(SELECT a.attname FROM unnest(con.conkey) k
             JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = k)
FROM pg_constraint con JOIN pg_class c ON c.oid = con.conrelid
WHERE c.relnamespace = 'public'::regnamespace
ORDER BY c.relname, con.contype, con.conname
"""

REGRAS = [
    "**RI1** — a quantidade de ingressos vendidos de um tipo (pedidos não cancelados) não pode exceder `tipo_ingresso.quantidade` (trigger `trg_valida_venda_ingresso`).",
    "**RI2** — não se vende ingresso de sessão cuja `data_hora` já passou (mesmo trigger).",
    "**RI3** — um usuário é cliente ou organizador, nunca ambos (triggers `trg_valida_subtipo_cliente` e `trg_valida_subtipo_organizador`).",
    "**RI4** — o total do pedido é a soma dos preços dos ingressos menos o desconto do cupom; é calculado por consulta, não armazenado.",
    "**RI5** — `preco >= 0`, `quantidade > 0`, status do pedido em (`PENDENTE`, `PAGO`, `CANCELADO`) — constraints `CHECK`.",
]


def _tipo(tipo, tamanho, precisao, escala):
    if tipo == "character varying":
        return f"VARCHAR({tamanho})"
    if tipo == "character":
        return f"CHAR({tamanho})"
    if tipo == "numeric":
        return f"NUMERIC({precisao},{escala})"
    if tipo == "timestamp without time zone":
        return "TIMESTAMP"
    return tipo.upper()


def gerar_dicionario(conn) -> str:
    with conn.cursor() as cur:
        cur.execute(COLUNAS)
        colunas = defaultdict(list)
        for tabela, col, tipo, tam, prec, esc, nulo, padrao in cur.fetchall():
            colunas[tabela].append((col, _tipo(tipo, tam, prec, esc), nulo == "YES", padrao))
        cur.execute(RESTRICOES)
        pk, fk, notas = defaultdict(set), defaultdict(dict), defaultdict(lambda: defaultdict(list))
        for tabela, tipo, definicao, cols in cur.fetchall():
            if tipo == "p":
                pk[tabela] |= set(cols)
            elif tipo == "f":
                alvo = definicao.split("REFERENCES ", 1)[1]
                for c in cols:
                    fk[tabela][c] = alvo
            elif tipo == "u":
                for c in cols:
                    notas[tabela][c].append("UNIQUE" if len(cols) == 1 else f"UNIQUE({', '.join(cols)})")
            elif tipo == "c":
                for c in cols:
                    notas[tabela][c].append(definicao.replace("CHECK ", "CHECK", 1))

    saida = [
        "Notação: <u>sublinhado</u> = chave primária; `#` = chave estrangeira.\n",
    ]
    for nome in TABELAS:
        def _nome(c):
            texto = f"#{c}" if c in fk[nome] else c
            return f"<u>{texto}</u>" if c in pk[nome] else texto

        cabecalho = ", ".join(_nome(c) for c, *_ in colunas[nome])
        saida.append(f"{nome.upper()}({cabecalho})\n")
        saida.append("| Coluna | Tipo | Nulo | Restrições |\n|---|---|---|---|")
        for c, tipo, nulo, padrao in colunas[nome]:
            r = []
            if c in pk[nome]:
                r.append("PK")
            if c in fk[nome]:
                r.append(f"FK → {fk[nome][c]}")
            r += notas[nome][c]
            if padrao and "nextval" not in padrao:
                r.append(f"DEFAULT {padrao.split('::')[0]}")
            saida.append(f"| {c} | {tipo} | {'sim' if nulo else 'não'} | {'; '.join(r)} |")
        saida.append("")
    saida.append("### Regras de integridade\n")
    saida += [f"- {r}" for r in REGRAS]
    return "\n".join(saida) + "\n"

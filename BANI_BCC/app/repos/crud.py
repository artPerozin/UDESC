"""CRUD genérico: SQL montado com psycopg2.sql a partir dos metadados de app.tabelas."""
from datetime import date, datetime
from decimal import Decimal, InvalidOperation

from psycopg2 import sql

from app.tabelas import Coluna, Tabela


def _converter(coluna: Coluna, texto: str):
    try:
        if coluna.tipo == "inteiro":
            return int(texto)
        if coluna.tipo == "decimal":
            valor = Decimal(texto.replace(",", "."))
            if not valor.is_finite():  # NaN e Infinity passariam pelos CHECKs do PostgreSQL
                raise ValueError
            return valor
        if coluna.tipo == "data":
            return date.fromisoformat(texto)
        if coluna.tipo == "datahora":
            return datetime.fromisoformat(texto)
    except (ValueError, InvalidOperation):
        raise ValueError(f"Valor inválido para {coluna.rotulo}: '{texto}'") from None
    return texto


def listar(conn, tabela: Tabela):
    colunas = [c.nome for c in tabela.colunas]
    consulta = sql.SQL("SELECT {} FROM {} ORDER BY {}").format(
        sql.SQL(", ").join(map(sql.Identifier, colunas)),
        sql.Identifier(tabela.nome),
        sql.SQL(", ").join(map(sql.Identifier, tabela.pk)),
    )
    try:
        with conn.cursor() as cur:
            cur.execute(consulta)
            return colunas, cur.fetchall()
    except Exception:
        conn.rollback()
        raise


def inserir(conn, tabela: Tabela, valores: dict) -> None:
    nomes, dados = [], []
    for coluna in tabela.colunas:
        texto = (valores.get(coluna.nome) or "").strip()
        if not texto:
            if coluna.obrigatoria:
                raise ValueError(f"{coluna.rotulo.capitalize()} é obrigatório")
            continue  # automática ou opcional: usa DEFAULT / NULL
        nomes.append(sql.Identifier(coluna.nome))
        dados.append(_converter(coluna, texto))
    consulta = sql.SQL("INSERT INTO {} ({}) VALUES ({})").format(
        sql.Identifier(tabela.nome),
        sql.SQL(", ").join(nomes),
        sql.SQL(", ").join(sql.Placeholder() * len(dados)),
    )
    try:
        with conn.cursor() as cur:
            cur.execute(consulta, dados)
        conn.commit()
    except Exception:
        conn.rollback()
        raise


def remover(conn, tabela: Tabela, chave: dict) -> int:
    condicao = sql.SQL(" AND ").join(
        sql.SQL("{} = {}").format(sql.Identifier(p), sql.Placeholder()) for p in tabela.pk
    )
    consulta = sql.SQL("DELETE FROM {} WHERE {}").format(sql.Identifier(tabela.nome), condicao)
    try:
        with conn.cursor() as cur:
            cur.execute(consulta, [chave[p] for p in tabela.pk])
            removidas = cur.rowcount
        conn.commit()
        return removidas
    except Exception:
        conn.rollback()
        raise

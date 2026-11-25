import uuid

import psycopg2.errors
import pytest

from app.repos.crud import inserir, listar, remover
from app.tabelas import TABELAS


def _u():
    return uuid.uuid4().hex


def _digitos(n):
    return str(uuid.uuid4().int)[:n].zfill(n)


# Valores válidos por tabela, apoiados nos ids da seed.
VALORES = {
    "usuario": lambda: dict(nome="Novo", email=f"{_u()}@t.com", senha_hash="x"),
    "local": lambda: dict(nome="L", cidade="C", uf="SC", endereco="R"),
    "setor": lambda: dict(local_id="1", nome=_u()[:10], capacidade="10"),
    "categoria_evento": lambda: dict(nome=_u()[:20]),
    "evento": lambda: dict(organizador_id="4", categoria_id="1", local_id="1", titulo="E"),
    "sessao": lambda: dict(evento_id="1", data_hora="2030-01-01 20:00"),
    "tipo_ingresso": lambda: dict(sessao_id="1", setor_id="2", nome=_u()[:10],
                                  preco="10,50", quantidade="5"),
    "cupom": lambda: dict(codigo=_u()[:10], percentual="5", validade="2030-01-01"),
    "pedido": lambda: dict(cliente_id="1"),
    "ingresso": lambda: dict(pedido_id="1", tipo_ingresso_id="1", codigo=_u()),
    "pagamento": lambda: dict(pedido_id="1", forma="PIX", valor="10"),
}
SUBTIPOS = {
    "cliente": lambda uid: dict(usuario_id=uid, cpf=_digitos(11), data_nascimento="2000-01-01"),
    "organizador": lambda uid: dict(usuario_id=uid, cnpj=_digitos(14), razao_social="Org"),
}


def _chave_da_ultima(conn, tabela):
    cols, linhas = listar(conn, tabela)
    return {p: linhas[-1][cols.index(p)] for p in tabela.pk}


@pytest.mark.parametrize("nome", sorted(TABELAS))
def test_listar_todas_as_tabelas(conn, nome):
    tabela = TABELAS[nome]
    cols, linhas = listar(conn, tabela)
    assert cols == [c.nome for c in tabela.colunas]
    assert len(linhas) >= 3


@pytest.mark.parametrize("nome", sorted(TABELAS))
def test_inserir_e_remover_em_todas(conn, nome):
    tabela = TABELAS[nome]
    pai = None
    if nome in SUBTIPOS:
        pai = TABELAS["usuario"]
        inserir(conn, pai, VALORES["usuario"]())
        uid = str(_chave_da_ultima(conn, pai)["id"])
        valores = SUBTIPOS[nome](uid)
    else:
        valores = VALORES[nome]()
    antes = len(listar(conn, tabela)[1])
    inserir(conn, tabela, valores)
    assert len(listar(conn, tabela)[1]) == antes + 1
    assert remover(conn, tabela, _chave_da_ultima(conn, tabela)) == 1
    assert len(listar(conn, tabela)[1]) == antes
    if pai:
        assert remover(conn, pai, {"id": int(uid)}) == 1


@pytest.mark.parametrize("nome_vazio", ["", "   "])
def test_inserir_obrigatorio_vazio(conn, nome_vazio):
    valores = VALORES["usuario"]()
    valores["nome"] = nome_vazio
    antes = len(listar(conn, TABELAS["usuario"])[1])
    with pytest.raises(ValueError, match="obrigatório"):
        inserir(conn, TABELAS["usuario"], valores)
    assert len(listar(conn, TABELAS["usuario"])[1]) == antes


def test_inserir_numero_invalido(conn):
    valores = VALORES["tipo_ingresso"]()
    valores["preco"] = "abc"
    with pytest.raises(ValueError, match="inválido"):
        inserir(conn, TABELAS["tipo_ingresso"], valores)


def test_remover_em_uso_levanta_fk(conn):
    with pytest.raises(psycopg2.errors.ForeignKeyViolation):
        remover(conn, TABELAS["evento"], {"id": 1})
    assert len(listar(conn, TABELAS["evento"])[1]) >= 3  # conexão continua utilizável


def test_listar_banco_vazio(conn):
    nomes = ", ".join(TABELAS)
    conn.cursor().execute(f"TRUNCATE {nomes} CASCADE")
    cols, linhas = listar(conn, TABELAS["usuario"])
    assert cols and linhas == []


@pytest.mark.parametrize("valor", ["NaN", "inf", "-Infinity"])
def test_inserir_decimal_nao_finito_invalido(conn, valor):
    dados = VALORES["tipo_ingresso"]()
    dados["preco"] = valor
    with pytest.raises(ValueError, match="inválido"):
        inserir(conn, TABELAS["tipo_ingresso"], dados)

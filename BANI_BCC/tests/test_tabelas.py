import psycopg2
import pytest

from app.db import traduzir_erro
from app.tabelas import TABELAS
from tests.helpers import novo_cliente, novo_pedido, novo_tipo, vender


def test_tabelas_batem_com_o_banco(conn):
    cur = conn.cursor()
    assert len(TABELAS) == 13
    for nome, tabela in TABELAS.items():
        cur.execute(
            "SELECT column_name FROM information_schema.columns "
            "WHERE table_schema = 'public' AND table_name = %s",
            (nome,),
        )
        assert {c.nome for c in tabela.colunas} == {r[0] for r in cur.fetchall()}, nome
        assert set(tabela.pk) <= {c.nome for c in tabela.colunas}


def test_traduzir_erro_fk(conn):
    cur = conn.cursor()
    with pytest.raises(psycopg2.Error) as info:
        cur.execute("DELETE FROM evento WHERE id = 1")
    assert "em uso" in traduzir_erro(info.value)


def test_traduzir_erro_estoque(conn):
    cur = conn.cursor()
    tipo = novo_tipo(cur, quantidade=1)
    pedido = novo_pedido(cur, novo_cliente(cur))
    vender(cur, pedido, tipo)
    with pytest.raises(psycopg2.Error) as info:
        vender(cur, pedido, tipo)
    assert "estoque" in traduzir_erro(info.value)

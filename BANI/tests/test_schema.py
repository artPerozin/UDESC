import psycopg2.errors
import pytest

TABELAS = {
    "usuario", "cliente", "organizador", "local", "setor",
    "categoria_evento", "evento", "sessao", "tipo_ingresso",
    "pedido", "ingresso", "pagamento", "cupom",
}


def test_existem_13_tabelas(conn):
    cur = conn.cursor()
    cur.execute(
        "SELECT table_name FROM information_schema.tables "
        "WHERE table_schema = 'public' AND table_type = 'BASE TABLE'"
    )
    assert {r[0] for r in cur.fetchall()} == TABELAS


def test_preco_negativo_rejeitado(conn):
    cur = conn.cursor()
    with pytest.raises(psycopg2.errors.CheckViolation):
        cur.execute(
            "INSERT INTO tipo_ingresso (sessao_id, setor_id, nome, preco, quantidade) "
            "VALUES (1, 1, 'Inteira', -1, 10)"
        )


def test_status_invalido_rejeitado(conn):
    cur = conn.cursor()
    with pytest.raises(psycopg2.errors.CheckViolation):
        cur.execute("INSERT INTO pedido (cliente_id, status) VALUES (1, 'XYZ')")

from decimal import Decimal

from app.consultas import consulta_juncao, consulta_receita_acima_da_media
from app.tabelas import TABELAS


def test_juncao_tem_colunas_e_linhas(conn):
    cols, linhas = consulta_juncao(conn)
    assert cols == ["titulo", "data_hora", "cliente", "codigo", "preco"]
    assert len(linhas) >= 1
    assert all(len(l) == 5 for l in linhas)


def test_receita_acima_da_media_so_rock_fest(conn):
    cols, linhas = consulta_receita_acima_da_media(conn)
    assert cols == ["titulo", "receita"]
    assert linhas == [("Rock Fest 2026", Decimal("1000.00"))]


def test_pedido_cancelado_fora_da_receita(conn):
    # Cancelando o pedido 1 (750 do Rock Fest) as receitas viram 250 / 400 / 100:
    # só o Auto da Compadecida fica acima da média (250).
    conn.cursor().execute("UPDATE pedido SET status = 'CANCELADO' WHERE id = 1")
    _, linhas = consulta_receita_acima_da_media(conn)
    assert linhas == [("O Auto da Compadecida", Decimal("400.00"))]


def test_consultas_com_banco_vazio(conn):
    conn.cursor().execute(f"TRUNCATE {', '.join(TABELAS)} CASCADE")
    assert consulta_juncao(conn)[1] == []
    assert consulta_receita_acima_da_media(conn)[1] == []

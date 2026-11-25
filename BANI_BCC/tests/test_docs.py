from app.tabelas import TABELAS
from docs.gerar_dicionario import gerar_dicionario
from docs.gerar_eer import gerar_eer_svg
from docs.montar_pdf import montar_pdf


def test_dicionario_cobre_13_tabelas_e_marca_fks(conn):
    texto = gerar_dicionario(conn)
    for nome in TABELAS:
        assert f"{nome.upper()}(" in texto, nome
    linha_pedido = next(l for l in texto.splitlines() if l.startswith("PEDIDO("))
    assert "#cliente_id" in linha_pedido and "#cupom_id" in linha_pedido


def test_eer_tem_as_13_entidades():
    svg = gerar_eer_svg()
    assert svg.startswith("<svg")
    for nome in TABELAS:
        assert nome.upper() in svg, nome


def test_pdf_gerado(conn, tmp_path):
    destino = tmp_path / "entrega.pdf"
    montar_pdf(conn, destino)
    dados = destino.read_bytes()
    assert dados.startswith(b"%PDF") and len(dados) > 10_000

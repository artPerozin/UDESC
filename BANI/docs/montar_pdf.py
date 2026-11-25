"""Monta o PDF de entrega: sumário, EER, dicionário de dados e link do repositório."""
import base64
from pathlib import Path

import markdown
from weasyprint import HTML

from docs.gerar_dicionario import gerar_dicionario
from docs.gerar_eer import gerar_eer_svg

AQUI = Path(__file__).parent
REPOSITORIO = "https://github.com/artPerozin/BANI_BCC"
EQUIPE = ["Arthur Perozin", "Gabriel Vinícius"]

CSS = """
@page { size: A4; margin: 2cm; }
@page wide { size: A4 landscape; margin: 1cm; }
body { font-family: Helvetica, Arial, sans-serif; font-size: 11pt; line-height: 1.4; }
h1 { font-size: 18pt; margin-top: 0; } h2 { font-size: 14pt; } h3 { font-size: 12pt; }
.capa { text-align: center; padding-top: 7cm; page-break-after: always; }
.capa h1 { font-size: 26pt; } .secao { page-break-before: always; }
.eer { page: wide; page-break-before: always; text-align: center; }
.eer img { max-width: 100%; max-height: 16.2cm; }
table { border-collapse: collapse; width: 100%; font-size: 9pt; margin-bottom: 0.6cm; }
th, td { border: 1px solid #888; padding: 2px 5px; text-align: left; } th { background: #e6eef8; }
code { font-size: 9pt; }
"""


def _md(texto: str) -> str:
    return markdown.markdown(texto, extensions=["tables"])


def _svg_uri() -> str:
    dados = base64.b64encode(gerar_eer_svg().encode("utf-8")).decode("ascii")
    return f"data:image/svg+xml;base64,{dados}"


def montar_pdf(conn, destino: Path) -> Path:
    sumario = (AQUI / "sumario_executivo.md").read_text(encoding="utf-8")
    html = f"""<html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<div class="capa"><h1>Plataforma de Compra de Ingressos</h1>
<p>Projeto de Banco de Dados Relacional e aplicação com API SQL</p>
<p>UDESC — Disciplina de Banco de Dados</p><p><b>{" e ".join(EQUIPE)}</b></p></div>
<div><h1>1. Sumário executivo</h1>{_md(sumario)}</div>
<div class="eer"><h1>2. Esquema conceitual (EER)</h1><img src="{_svg_uri()}"></div>
<div class="secao"><h1>3. Esquema lógico relacional — dicionário de dados</h1>{_md(gerar_dicionario(conn))}</div>
<div class="secao"><h1>4. Repositório da aplicação</h1>
<p>Código-fonte, scripts SQL e instruções de execução:</p>
<p><a href="{REPOSITORIO}">{REPOSITORIO}</a></p></div>
</body></html>"""
    destino = Path(destino)
    HTML(string=html, base_url=str(AQUI)).write_pdf(destino)
    return destino


if __name__ == "__main__":
    from app.db import conectar

    conn = conectar()
    (AQUI / "eer.svg").write_text(gerar_eer_svg(), encoding="utf-8")
    (AQUI / "dicionario.md").write_text(gerar_dicionario(conn), encoding="utf-8")
    print(montar_pdf(conn, AQUI / "entrega.pdf"))

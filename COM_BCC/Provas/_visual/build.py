#!/usr/bin/env python3
"""Gera os dois HTMLs autocontidos (P1 e P2) a partir de src/.
Uso:  python3 build.py
Edite os arquivos em src/ e rode de novo; os .html em ../P1 e ../P2 são sobrescritos.
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / "src"

TEMPLATE = """<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Compiladores {nome} — Estudo Visual</title>
<style>
{css}
</style>
</head>
<body>
<nav id="nav" aria-label="Seções"></nav>
<main>
{body}
</main>
<script>
{page_js}
initNav({brand!r},'inicio');
</script>
</body>
</html>
"""

def read(name):
    return (SRC / name).read_text(encoding="utf-8")

def build(page: str, nome: str, destino: Path, brand: str, js_files):
    """js_files: arquivos de src/ concatenados, na ordem (o primeiro costuma ser base.js)."""
    html = TEMPLATE.format(
        nome=nome,
        css=read("base.css"),
        body=read(f"{page}.body.html"),
        page_js="\n".join(read(f) for f in js_files),
        brand=brand,
    )
    destino.write_text(html, encoding="utf-8")
    print(f"ok  {destino}  ({len(html)//1024} KB)")

if __name__ == "__main__":
    build("p1", "P1", HERE.parent / "P1" / "estudo_visual.html", "📘 Compiladores · P1",
          ["base.js", "lang.js", "gram.js", "p1.js", "p1.lab.js", "p1.more.js", "p1.jvm.js", "p1.pratica.js"])
    build("p2", "P2", HERE.parent / "P2" / "estudo_visual.html", "📗 Compiladores · P2",
          ["base.js", "lang.js", "p2.js", "p2.more.js", "p2.pratica.js"])

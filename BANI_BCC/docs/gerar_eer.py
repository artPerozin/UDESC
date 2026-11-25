"""Desenha o diagrama EER em SVG (entidades, relacionamentos, generalização, associativa)."""
from xml.sax.saxutils import escape

LARGURA, ALTURA, CAIXA, LINHA = 1700, 1010, 230, 19

# nome: (x, y, fraca, [(atributo, 'pk'|'fk'|''), ...])
ENTIDADES = {
    "USUARIO": (620, 30, False, [("id", "pk"), ("nome", ""), ("email (único)", ""), ("senha_hash", ""), ("data_cadastro", "")]),
    "CLIENTE": (370, 260, False, [("usuario_id", "pkfk"), ("cpf (único)", ""), ("data_nascimento", "")]),
    "ORGANIZADOR": (870, 260, False, [("usuario_id", "pkfk"), ("cnpj (único)", ""), ("razao_social", "")]),
    "CUPOM": (40, 440, False, [("id", "pk"), ("codigo (único)", ""), ("percentual", ""), ("validade", "")]),
    "PEDIDO": (370, 440, False, [("id", "pk"), ("data_pedido", ""), ("status", ""), ("cliente_id", "fk"), ("cupom_id", "fk")]),
    "PAGAMENTO": (40, 660, False, [("id", "pk"), ("forma", ""), ("valor", ""), ("data_pagamento", ""), ("pedido_id", "fk")]),
    "INGRESSO": (370, 660, False, [("id", "pk"), ("codigo (único)", ""), ("pedido_id", "fk"), ("tipo_ingresso_id", "fk")]),
    "SESSAO": (700, 440, False, [("id", "pk"), ("data_hora", ""), ("evento_id", "fk")]),
    "TIPO_INGRESSO": (700, 660, False, [("id", "pk"), ("nome", ""), ("preco", ""), ("quantidade", ""), ("sessao_id", "fk"), ("setor_id", "fk")]),
    "EVENTO": (1030, 440, False, [("id", "pk"), ("titulo", ""), ("descricao", ""), ("classificacao_etaria", ""), ("organizador_id", "fk"), ("categoria_id", "fk"), ("local_id", "fk")]),
    "CATEGORIA_EVENTO": (1420, 270, False, [("id", "pk"), ("nome (único)", "")]),
    "LOCAL": (1420, 440, False, [("id", "pk"), ("nome", ""), ("cidade", ""), ("uf", ""), ("endereco", "")]),
    "SETOR": (1030, 700, True, [("id", "pk"), ("nome", ""), ("capacidade", ""), ("local_id", "fk")]),
}

# (origem, lado, destino, lado, card_origem, card_destino, verbo)
RELACOES = [
    ("CLIENTE", "b", "PEDIDO", "t", "1", "N", "realiza"),
    ("CUPOM", "r", "PEDIDO", "l", "0..1", "N", "desconta"),
    ("PEDIDO", "b", "INGRESSO", "t", "1", "N", "contém"),
    ("PEDIDO", "bl", "PAGAMENTO", "tr", "1", "N", "é quitado por"),
    ("INGRESSO", "r", "TIPO_INGRESSO", "l", "N", "1", "é de"),
    ("SESSAO", "b", "TIPO_INGRESSO", "t", "1", "N", "oferece"),
    ("SETOR", "l", "TIPO_INGRESSO", "r", "1", "N", "recebe"),
    ("EVENTO", "l", "SESSAO", "r", "1", "N", "tem"),
    ("ORGANIZADOR", "br", "EVENTO", "t", "1", "N", "organiza"),
    ("EVENTO", "tr", "CATEGORIA_EVENTO", "bl", "N", "1", "classificado em"),
    ("EVENTO", "r", "LOCAL", "l", "N", "1", "ocorre em"),
    ("LOCAL", "b", "SETOR", "r", "1", "N", "é dividido em"),
]

RIS = [
    "RI1: ingressos vendidos de um TIPO_INGRESSO (pedidos não cancelados) não podem exceder sua quantidade.",
    "RI2: não se vende ingresso de SESSAO cuja data_hora já passou.",
    "RI3: um USUARIO é CLIENTE ou ORGANIZADOR, nunca ambos (generalização total e disjunta).",
    "RI4: total do PEDIDO = soma dos preços dos INGRESSOs menos o percentual do CUPOM (calculado, não armazenado).",
    "RI5: preco >= 0; quantidade > 0; status do PEDIDO em {PENDENTE, PAGO, CANCELADO}.",
]


def _caixa(nome):
    x, y, _, attrs = ENTIDADES[nome]
    return x, y, CAIXA, 30 + LINHA * len(attrs) + 6


def _ponto(nome, lado):
    x, y, w, h = _caixa(nome)
    return {"t": (x + w / 2, y), "b": (x + w / 2, y + h), "l": (x, y + h / 2), "r": (x + w, y + h / 2),
            "bl": (x + 50, y + h), "br": (x + w - 50, y + h),
            "tl": (x + 50, y), "tr": (x + w - 50, y)}[lado]


def _texto(x, y, t, tam=13, peso="normal", anchor="start", extra=""):
    return (f'<text x="{x:.0f}" y="{y:.0f}" font-size="{tam}" font-weight="{peso}" '
            f'text-anchor="{anchor}" {extra}>{escape(t)}</text>')


def _entidade(nome):
    x, y, w, h = _caixa(nome)
    fraca = ENTIDADES[nome][2]
    partes = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#fff" stroke="#222" stroke-width="1.5"/>']
    if fraca:
        partes.append(f'<rect x="{x - 4}" y="{y - 4}" width="{w + 8}" height="{h + 8}" fill="none" stroke="#222"/>')
    partes.append(f'<rect x="{x}" y="{y}" width="{w}" height="26" fill="#e6eef8" stroke="#222" stroke-width="1.5"/>')
    partes.append(_texto(x + w / 2, y + 18, nome + (" (fraca)" if fraca else ""), 13, "bold", "middle"))
    for i, (attr, tipo) in enumerate(ENTIDADES[nome][3]):
        marca = "#" if "fk" in tipo else ""
        base = y + 26 + LINHA * (i + 1) - 4
        partes.append(_texto(x + 10, base, marca + attr, 12))
        if "pk" in tipo:  # sublinhado desenhado à mão (o renderizador ignora text-decoration)
            partes.append(f'<line x1="{x + 10}" y1="{base + 2}" x2="{x + 10 + 6.3 * len(marca + attr):.0f}" '
                          f'y2="{base + 2}" stroke="#222"/>')
    return "\n".join(partes)


def _relacao(a, la, b, lb, ca, cb, verbo):
    x1, y1 = _ponto(a, la)
    x2, y2 = _ponto(b, lb)
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    ox1, oy1 = x1 + (x2 - x1) * 0.16, y1 + (y2 - y1) * 0.16
    ox2, oy2 = x1 + (x2 - x1) * 0.84, y1 + (y2 - y1) * 0.84
    w = 7 * len(verbo) + 14
    return "\n".join([
        f'<line x1="{x1:.0f}" y1="{y1:.0f}" x2="{x2:.0f}" y2="{y2:.0f}" stroke="#222" stroke-width="1.5"/>',
        f'<rect x="{mx - w / 2:.0f}" y="{my - 10:.0f}" width="{w}" height="20" fill="#fff" stroke="#222" rx="10"/>',
        _texto(mx, my + 4, verbo, 11, "normal", "middle", 'font-style="italic"'),
        _texto(ox1 + 4, oy1 - 4, ca, 12, "bold"),
        _texto(ox2 + 4, oy2 - 4, cb, 12, "bold"),
    ])


def _generalizacao():
    ux, uy = _ponto("USUARIO", "b")
    cx, cy = ux, uy + 50
    cl = _ponto("CLIENTE", "t")
    og = _ponto("ORGANIZADOR", "t")
    return "\n".join([
        f'<line x1="{ux - 3}" y1="{uy}" x2="{cx - 3}" y2="{cy - 16}" stroke="#222"/>',
        f'<line x1="{ux + 3}" y1="{uy}" x2="{cx + 3}" y2="{cy - 16}" stroke="#222"/>',
        f'<circle cx="{cx}" cy="{cy}" r="16" fill="#fff" stroke="#222" stroke-width="1.5"/>',
        _texto(cx, cy + 5, "d", 14, "bold", "middle"),
        f'<line x1="{cx}" y1="{cy + 16}" x2="{cl[0]:.0f}" y2="{cl[1]:.0f}" stroke="#222" stroke-width="1.5"/>',
        f'<line x1="{cx}" y1="{cy + 16}" x2="{og[0]:.0f}" y2="{og[1]:.0f}" stroke="#222" stroke-width="1.5"/>',
        _texto(cx + 24, cy + 4, "total, disjunta", 11, "normal", "start", 'font-style="italic"'),
    ])


def _associativa():
    x, y, w, h = _caixa("TIPO_INGRESSO")
    return "\n".join([
        f'<rect x="{x - 8}" y="{y - 8}" width="{w + 16}" height="{h + 16}" fill="none" stroke="#222" stroke-dasharray="6 4" rx="6"/>',
        _texto(x + w / 2, y + h + 26, "entidade associativa SESSAO × SETOR", 11, "normal", "middle", 'font-style="italic"'),
    ])


def gerar_eer_svg() -> str:
    corpo = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{LARGURA}" height="{ALTURA}" '
        f'viewBox="0 0 {LARGURA} {ALTURA}" font-family="Helvetica, Arial, sans-serif">',
        f'<rect width="{LARGURA}" height="{ALTURA}" fill="#fff"/>',
        _generalizacao(),
        _associativa(),
    ]
    corpo += [_relacao(*r) for r in RELACOES]
    corpo += [_entidade(n) for n in ENTIDADES]
    corpo.append(_texto(40, 40, "Esquema EER — Plataforma de ingressos", 18, "bold"))
    corpo.append(_texto(40, 62, "Sublinhado = chave primária · # = chave estrangeira · cardinalidades junto às entidades", 12))
    corpo.append(_texto(40, 850, "Regras de integridade (observações)", 14, "bold"))
    corpo += [_texto(40, 874 + 22 * i, ri, 12) for i, ri in enumerate(RIS)]
    corpo.append("</svg>")
    return "\n".join(corpo)


if __name__ == "__main__":
    print(gerar_eer_svg())

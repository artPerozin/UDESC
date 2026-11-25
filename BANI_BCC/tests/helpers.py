"""Criadores de dados mínimos para os testes (sempre dentro da transação do teste)."""
import uuid


def _digitos(n):
    return str(uuid.uuid4().int)[:n].zfill(n)


def novo_usuario(cur):
    cur.execute(
        "INSERT INTO usuario (nome, email, senha_hash) VALUES (%s, %s, 'x') RETURNING id",
        ("Teste", f"{uuid.uuid4()}@teste.com"),
    )
    return cur.fetchone()[0]


def novo_cliente(cur):
    uid = novo_usuario(cur)
    cur.execute(
        "INSERT INTO cliente (usuario_id, cpf, data_nascimento) VALUES (%s, %s, '2000-01-01')",
        (uid, _digitos(11)),
    )
    return uid


def novo_organizador(cur):
    uid = novo_usuario(cur)
    cur.execute(
        "INSERT INTO organizador (usuario_id, cnpj, razao_social) VALUES (%s, %s, 'Org Teste')",
        (uid, _digitos(14)),
    )
    return uid


def novo_tipo(cur, quantidade=10, preco=100, futuro=True):
    org = novo_organizador(cur)
    cur.execute("INSERT INTO categoria_evento (nome) VALUES (%s) RETURNING id", (str(uuid.uuid4()),))
    cat = cur.fetchone()[0]
    cur.execute(
        "INSERT INTO local (nome, cidade, uf, endereco) VALUES ('L', 'Joinville', 'SC', 'Rua A') RETURNING id"
    )
    loc = cur.fetchone()[0]
    cur.execute(
        "INSERT INTO setor (local_id, nome, capacidade) VALUES (%s, 'Pista', 1000) RETURNING id", (loc,)
    )
    setor = cur.fetchone()[0]
    cur.execute(
        "INSERT INTO evento (organizador_id, categoria_id, local_id, titulo) "
        "VALUES (%s, %s, %s, 'Show') RETURNING id",
        (org, cat, loc),
    )
    evento = cur.fetchone()[0]
    delta = "10 days" if futuro else "-1 day"
    cur.execute(
        f"INSERT INTO sessao (evento_id, data_hora) VALUES (%s, now() + interval '{delta}') RETURNING id",
        (evento,),
    )
    sessao = cur.fetchone()[0]
    cur.execute(
        "INSERT INTO tipo_ingresso (sessao_id, setor_id, nome, preco, quantidade) "
        "VALUES (%s, %s, 'Inteira', %s, %s) RETURNING id",
        (sessao, setor, preco, quantidade),
    )
    return cur.fetchone()[0]


def novo_pedido(cur, cliente_id, status="PENDENTE"):
    cur.execute(
        "INSERT INTO pedido (cliente_id, status) VALUES (%s, %s) RETURNING id", (cliente_id, status)
    )
    return cur.fetchone()[0]


def vender(cur, pedido_id, tipo_id):
    cur.execute(
        "INSERT INTO ingresso (pedido_id, tipo_ingresso_id, codigo) VALUES (%s, %s, %s)",
        (pedido_id, tipo_id, str(uuid.uuid4())),
    )

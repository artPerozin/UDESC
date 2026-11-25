import psycopg2
import pytest

from tests.helpers import (novo_cliente, novo_organizador, novo_pedido,
                           novo_tipo, novo_usuario, vender)


def test_ultimo_ingresso_passa_e_seguinte_falha(conn):
    cur = conn.cursor()
    tipo = novo_tipo(cur, quantidade=2)
    pedido = novo_pedido(cur, novo_cliente(cur))
    vender(cur, pedido, tipo)
    vender(cur, pedido, tipo)
    with pytest.raises(psycopg2.Error, match="estoque esgotado"):
        vender(cur, pedido, tipo)


def test_pedido_cancelado_libera_estoque(conn):
    cur = conn.cursor()
    tipo = novo_tipo(cur, quantidade=1)
    cliente = novo_cliente(cur)
    p1 = novo_pedido(cur, cliente)
    vender(cur, p1, tipo)
    cur.execute("UPDATE pedido SET status = 'CANCELADO' WHERE id = %s", (p1,))
    vender(cur, novo_pedido(cur, cliente), tipo)


def test_sessao_passada_rejeitada(conn):
    cur = conn.cursor()
    tipo = novo_tipo(cur, futuro=False)
    pedido = novo_pedido(cur, novo_cliente(cur))
    with pytest.raises(psycopg2.Error, match="sessão já ocorreu"):
        vender(cur, pedido, tipo)


def test_cliente_nao_pode_ser_organizador(conn):
    cur = conn.cursor()
    uid = novo_cliente(cur)
    with pytest.raises(psycopg2.Error, match="usuário já é"):
        cur.execute(
            "INSERT INTO organizador (usuario_id, cnpj, razao_social) VALUES (%s, '99999999999999', 'X')",
            (uid,),
        )


def test_organizador_nao_pode_ser_cliente(conn):
    cur = conn.cursor()
    uid = novo_organizador(cur)
    with pytest.raises(psycopg2.Error, match="usuário já é"):
        cur.execute(
            "INSERT INTO cliente (usuario_id, cpf, data_nascimento) VALUES (%s, '99999999999', '2000-01-01')",
            (uid,),
        )


def test_sessao_daqui_a_uma_hora_no_horario_local_pode_vender(conn):
    cur = conn.cursor()
    tipo = novo_tipo(cur)
    cur.execute(
        "UPDATE sessao SET data_hora = (now() AT TIME ZONE 'America/Sao_Paulo') + interval '1 hour' "
        "WHERE id = (SELECT sessao_id FROM tipo_ingresso WHERE id = %s)",
        (tipo,),
    )
    vender(cur, novo_pedido(cur, novo_cliente(cur)), tipo)

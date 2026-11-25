"""As duas consultas obrigatórias do trabalho."""

JUNCAO = """
SELECT e.titulo, s.data_hora, u.nome AS cliente, i.codigo, ti.preco
FROM ingresso i
JOIN pedido p         ON p.id = i.pedido_id
JOIN usuario u        ON u.id = p.cliente_id
JOIN tipo_ingresso ti ON ti.id = i.tipo_ingresso_id
JOIN sessao s         ON s.id = ti.sessao_id
JOIN evento e         ON e.id = s.evento_id
ORDER BY s.data_hora, i.codigo
"""

# Receita por evento (só pedidos PAGO) acima da média da receita por evento.
RECEITA_ACIMA_DA_MEDIA = """
SELECT e.titulo, SUM(ti.preco) AS receita
FROM evento e
JOIN sessao s         ON s.evento_id = e.id
JOIN tipo_ingresso ti ON ti.sessao_id = s.id
JOIN ingresso i       ON i.tipo_ingresso_id = ti.id
JOIN pedido p         ON p.id = i.pedido_id AND p.status = 'PAGO'
GROUP BY e.id, e.titulo
HAVING SUM(ti.preco) > (
    SELECT AVG(receita_evento) FROM (
        SELECT SUM(ti2.preco) AS receita_evento
        FROM sessao s2
        JOIN tipo_ingresso ti2 ON ti2.sessao_id = s2.id
        JOIN ingresso i2       ON i2.tipo_ingresso_id = ti2.id
        JOIN pedido p2         ON p2.id = i2.pedido_id AND p2.status = 'PAGO'
        GROUP BY s2.evento_id
    ) t
)
ORDER BY receita DESC
"""


def _executar(conn, consulta):
    try:
        with conn.cursor() as cur:
            cur.execute(consulta)
            return [d[0] for d in cur.description], cur.fetchall()
    except Exception:
        conn.rollback()
        raise


def consulta_juncao(conn):
    return _executar(conn, JUNCAO)


def consulta_receita_acima_da_media(conn):
    return _executar(conn, RECEITA_ACIMA_DA_MEDIA)

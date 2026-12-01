const { COLUNAS_USUARIO } = require('./usuarios.repository');

const SELECT_CADASTRO = `SELECT c.id AS "comprovanteId", c.tipo, c.url, c.data_envio AS "dataEnvio", c.status,
    c.usuario_id AS "usuarioId",
    (SELECT row_to_json(u) FROM (SELECT ${COLUNAS_USUARIO} FROM usuarios WHERE id = c.usuario_id) u) AS usuario
  FROM comprovantes c JOIN usuarios us ON us.id = c.usuario_id`;

async function inserir(db, { usuarioId, tipo, url }) {
  await db.query('INSERT INTO comprovantes (usuario_id, tipo, url) VALUES ($1, $2, $3)', [usuarioId, tipo, url]);
}

// status opcional; exclui usuários removidos.
async function listar(db, status) {
  const { rows } = await db.query(
    `${SELECT_CADASTRO} WHERE NOT us.removido AND ($1::text IS NULL OR c.status = $1) ORDER BY c.data_envio, c.id`, [status ?? null]);
  return rows;
}

async function buscarPorId(db, id) {
  const { rows } = await db.query(`${SELECT_CADASTRO} WHERE c.id = $1 FOR UPDATE OF c`, [id]);
  return rows[0] || null;
}

async function decidir(db, id, status, adminId) {
  await db.query('UPDATE comprovantes SET status = $2, analisado_por = $3, analisado_em = now() WHERE id = $1', [id, status, adminId]);
}

module.exports = { inserir, listar, buscarPorId, decidir };

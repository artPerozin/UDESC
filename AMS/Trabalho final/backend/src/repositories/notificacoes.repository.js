async function inserirParaUsuarios(db, usuarioIds, { tipo, mensagem, sinalId = null, requisicaoId = null }) {
  await db.query(
    `INSERT INTO notificacoes (usuario_id, tipo, mensagem, sinal_id, requisicao_id)
     SELECT unnest($1::int[]), $2, $3, $4, $5`,
    [usuarioIds, tipo, mensagem, sinalId, requisicaoId],
  );
}

// admin = true: todos os ADMIN ativos; admin = false: todos os ativos que não são ADMIN.
async function inserirParaPapel(db, admin, { tipo, mensagem, sinalId = null, requisicaoId = null }) {
  await db.query(
    `INSERT INTO notificacoes (usuario_id, tipo, mensagem, sinal_id, requisicao_id)
     SELECT id, $2, $3, $4, $5 FROM usuarios WHERE NOT removido AND (papel = 'ADMIN') = $1`,
    [admin, tipo, mensagem, sinalId, requisicaoId],
  );
}


const CAMPOS = `id, tipo, mensagem, sinal_id AS "sinalId", requisicao_id AS "requisicaoId", lida, data`;

async function listarDoUsuario(db, usuarioId) {
  const { rows } = await db.query(
    `SELECT ${CAMPOS} FROM notificacoes WHERE usuario_id = $1 ORDER BY data DESC, id DESC`,
    [usuarioId],
  );
  return rows;
}

async function marcarLida(db, id, usuarioId) {
  const { rows } = await db.query(
    `UPDATE notificacoes SET lida = true WHERE id = $1 AND usuario_id = $2 RETURNING ${CAMPOS}`,
    [id, usuarioId],
  );
  return rows[0];
}

async function marcarTodasLidas(db, usuarioId) {
  await db.query('UPDATE notificacoes SET lida = true WHERE usuario_id = $1', [usuarioId]);
}

module.exports = { inserirParaUsuarios, inserirParaPapel, listarDoUsuario, marcarLida, marcarTodasLidas };

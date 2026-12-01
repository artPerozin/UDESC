// D8: fecha as requisições ABERTA cuja expressão é igual à palavra (sem diferenciar maiúsculas).
// Devolve [{ id, usuarioId }] das requisições concluídas, para notificar os solicitantes.
async function concluirAbertasPorExpressao(db, palavra, sinalId) {
  const { rows } = await db.query(
    `UPDATE requisicoes SET status = 'CONCLUIDA', sinal_id = $2, data_conclusao = now()
     WHERE status = 'ABERTA' AND lower(trim(expressao)) = lower(trim($1))
     RETURNING id, usuario_id AS "usuarioId"`,
    [palavra, sinalId],
  );
  return rows;
}


const SELECT = `SELECT r.id, r.expressao, r.descricao, r.status, r.data_requisicao AS "dataRequisicao",
  r.data_conclusao AS "dataConclusao", r.sinal_id AS "sinalId", r.resposta,
  json_build_object('id', u.id, 'nome', u.nome) AS usuario
  FROM requisicoes r JOIN usuarios u ON u.id = r.usuario_id`;
const ORDEM = 'ORDER BY r.data_requisicao DESC, r.id DESC';

async function buscar(db, id) {
  const { rows } = await db.query(`${SELECT} WHERE r.id = $1`, [id]);
  return rows[0];
}

async function criar(db, usuarioId, expressao, descricao) {
  const { rows } = await db.query(
    'INSERT INTO requisicoes (usuario_id, expressao, descricao) VALUES ($1, $2, $3) RETURNING id',
    [usuarioId, expressao, descricao],
  );
  return buscar(db, rows[0].id);
}

async function listarDoUsuario(db, usuarioId) {
  return (await db.query(`${SELECT} WHERE r.usuario_id = $1 ${ORDEM}`, [usuarioId])).rows;
}

// status null = todas.
async function listar(db, status) {
  return (await db.query(`${SELECT} WHERE ($1::text IS NULL OR r.status = $1) ${ORDEM}`, [status])).rows;
}

// Trava a linha para a decisão; devolve { status } ou undefined.
async function travar(db, id) {
  const { rows } = await db.query('SELECT status FROM requisicoes WHERE id = $1 FOR UPDATE', [id]);
  return rows[0];
}

async function decidir(db, id, status, sinalId, resposta) {
  await db.query(
    'UPDATE requisicoes SET status = $2, sinal_id = $3, resposta = $4, data_conclusao = now() WHERE id = $1',
    [id, status, sinalId, resposta],
  );
  return buscar(db, id);
}

async function sinalAtivoExiste(db, id) {
  const { rowCount } = await db.query("SELECT 1 FROM sinais WHERE id = $1 AND status <> 'REMOVIDO'", [id]);
  return rowCount > 0;
}

module.exports = { concluirAbertasPorExpressao, buscar, criar, listarDoUsuario, listar, travar, decidir, sinalAtivoExiste };

// Colunas no formato do objeto Usuario da API (camelCase).
const COLUNAS_USUARIO = `id, nome, email, data_nascimento AS "dataNascimento", papel,
  papel_solicitado AS "papelSolicitado", status_verificacao AS "statusVerificacao"`;

async function buscarAtivoPorId(db, id) {
  const { rows } = await db.query(`SELECT ${COLUNAS_USUARIO} FROM usuarios WHERE id = $1 AND NOT removido`, [id]);
  return rows[0] || null;
}

// Só para login: traz o hash (nunca devolver ao cliente).
async function buscarCredencialPorEmail(db, email) {
  const { rows } = await db.query('SELECT id, senha_hash AS "senhaHash" FROM usuarios WHERE email = $1 AND NOT removido', [email]);
  return rows[0] || null;
}

async function inserir(db, { nome, email, senhaHash, dataNascimento, papelSolicitado, statusVerificacao }) {
  const { rows } = await db.query(
    `INSERT INTO usuarios (nome, email, senha_hash, data_nascimento, papel_solicitado, status_verificacao)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COLUNAS_USUARIO}`,
    [nome, email, senhaHash, dataNascimento, papelSolicitado, statusVerificacao]);
  return rows[0];
}

// Atualiza só os campos informados (nome, email, senhaHash).
async function atualizar(db, id, { nome, email, senhaHash }) {
  const { rows } = await db.query(
    `UPDATE usuarios SET nome = COALESCE($2, nome), email = COALESCE($3, email), senha_hash = COALESCE($4, senha_hash)
     WHERE id = $1 RETURNING ${COLUNAS_USUARIO}`,
    [id, nome ?? null, email ?? null, senhaHash ?? null]);
  return rows[0];
}

async function remover(db, id) {
  await db.query('UPDATE usuarios SET removido = TRUE WHERE id = $1', [id]);
}

async function definirVerificacao(db, id, { papel, papelSolicitado, statusVerificacao }) {
  const { rows } = await db.query(
    `UPDATE usuarios SET papel = COALESCE($2, papel), papel_solicitado = COALESCE($3, papel_solicitado),
       status_verificacao = $4 WHERE id = $1 RETURNING ${COLUNAS_USUARIO}`,
    [id, papel ?? null, papelSolicitado ?? null, statusVerificacao]);
  return rows[0];
}

// Trava a linha do usuário até o fim da transação e devolve o status_verificacao.
async function travarStatusVerificacao(db, id) {
  const { rows } = await db.query('SELECT status_verificacao FROM usuarios WHERE id = $1 FOR UPDATE', [id]);
  return rows[0]?.status_verificacao;
}

module.exports = {
  COLUNAS_USUARIO, buscarAtivoPorId, buscarCredencialPorEmail, inserir, atualizar, remover, definirVerificacao,
  travarStatusVerificacao,
};

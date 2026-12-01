async function inserir(db, sinalId, validadorId, v) {
  await db.query(
    `INSERT INTO validacoes (sinal_id, validador_id, formato_video_ok, config_mao_ok, clareza_ok, aprovado, comentario)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [sinalId, validadorId, v.formatoVideoOk, v.configMaoOk, v.clarezaOk, v.aprovado, v.comentario]);
}

const definirStatus = (db, sinalId, status) =>
  db.query('UPDATE sinais SET status = $2, atualizado_em = now() WHERE id = $1', [sinalId, status]);

module.exports = { inserir, definirStatus };

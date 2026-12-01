async function resumo(db, sinalId, usuarioId) {
  const { rows } = await db.query(
    `SELECT count(*) FILTER (WHERE voto = 'APROVO')::int AS aprovacoes,
            count(*) FILTER (WHERE voto = 'DESAPROVO')::int AS desaprovacoes,
            max(voto) FILTER (WHERE usuario_id = $2) AS "meuVoto"
     FROM avaliacoes WHERE sinal_id = $1`, [sinalId, usuarioId]);
  return rows[0];
}

const salvar = (db, sinalId, usuarioId, voto) => db.query(
  `INSERT INTO avaliacoes (sinal_id, usuario_id, voto) VALUES ($1, $2, $3)
   ON CONFLICT (sinal_id, usuario_id) DO UPDATE SET voto = EXCLUDED.voto, atualizado_em = now()`,
  [sinalId, usuarioId, voto]);

const apagar = (db, sinalId, usuarioId) =>
  db.query('DELETE FROM avaliacoes WHERE sinal_id = $1 AND usuario_id = $2', [sinalId, usuarioId]);

module.exports = { resumo, salvar, apagar };

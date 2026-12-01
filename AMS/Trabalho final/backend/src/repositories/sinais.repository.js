const RESUMO = `s.id, s.palavra, s.sentido, s.traducao_ingles AS "traducaoIngles", s.tipo, s.descricao, s.status,
  s.possui_movimentacao AS "possuiMovimentacao", s.localizacao_corporal AS "localizacaoCorporal",
  COALESCE((SELECT array_agg(r ORDER BY r) FROM (SELECT DISTINCT v.regiao_origem::text r FROM variantes v
    WHERE v.sinal_id = s.id AND NOT v.removido) x), '{}'::text[]) AS regioes,
  (SELECT count(*)::int FROM avaliacoes a WHERE a.sinal_id = s.id AND a.voto = 'APROVO') AS aprovacoes,
  (SELECT count(*)::int FROM avaliacoes a WHERE a.sinal_id = s.id AND a.voto = 'DESAPROVO') AS desaprovacoes,
  (SELECT url FROM midias WHERE sinal_id = s.id AND tipo = 'IMAGEM' ORDER BY id LIMIT 1) AS "imagemUrl",
  (SELECT url FROM midias WHERE sinal_id = s.id AND tipo = 'VIDEO' AND papel = 'SINAL' ORDER BY id LIMIT 1) AS "videoUrl"`;

const MIDIA_JSON = `json_build_object('id', m.id, 'tipo', m.tipo, 'papel', m.papel, 'url', m.url, 'tamanhoBytes', m.tamanho_bytes)`;
const midiasDe = (coluna, ref) =>
  `COALESCE((SELECT json_agg(${MIDIA_JSON} ORDER BY m.id) FROM midias m WHERE m.${coluna} = ${ref}), '[]'::json)`;

// Filtros (todos opcionais): q, tipo, regiao, status, excluirRemovido, naoCriadoPor, ordemCriacao.
async function listar(db, f) {
  const p = [];
  const onde = [];
  const param = (v) => `$${p.push(v)}`;
  if (f.q) {
    const n = param(f.q);
    onde.push(`(unaccent(s.palavra) ILIKE unaccent('%' || ${n} || '%') OR unaccent(s.descricao) ILIKE unaccent('%' || ${n} || '%'))`);
  }
  if (f.tipo) onde.push(`s.tipo = ${param(f.tipo)}`);
  if (f.regiao) {
    onde.push(`EXISTS (SELECT 1 FROM variantes v WHERE v.sinal_id = s.id AND NOT v.removido AND lower(v.regiao_origem) = lower(${param(f.regiao)}))`);
  }
  if (f.status) onde.push(`s.status = ${param(f.status)}`);
  if (f.excluirRemovido) onde.push(`s.status <> 'REMOVIDO'`);
  if (f.naoCriadoPor) onde.push(`s.criado_por <> ${param(f.naoCriadoPor)}`);
  const { rows } = await db.query(
    `SELECT ${RESUMO} FROM sinais s ${onde.length ? 'WHERE ' + onde.join(' AND ') : ''}
     ORDER BY ${f.ordemCriacao ? 's.criado_em, s.id' : 'unaccent(lower(s.palavra)), unaccent(lower(s.sentido)), s.id'}`, p);
  return rows;
}

async function obter(db, id) {
  const { rows } = await db.query(
    `SELECT ${RESUMO}, s.criado_em AS "criadoEm", s.atualizado_em AS "atualizadoEm",
      (SELECT json_build_object('id', u.id, 'nome', u.nome) FROM usuarios u WHERE u.id = s.criado_por) AS "criadoPor",
      ${midiasDe('sinal_id', 's.id')} AS midias,
      COALESCE((SELECT json_agg(json_build_object('id', v.id, 'descricao', v.descricao, 'regiaoOrigem', v.regiao_origem,
        'localizacaoCorporal', v.localizacao_corporal, 'possuiMovimentacao', v.possui_movimentacao,
        'midias', ${midiasDe('variante_id', 'v.id')}) ORDER BY v.id)
        FROM variantes v WHERE v.sinal_id = s.id AND NOT v.removido), '[]'::json) AS variantes,
      COALESCE((SELECT json_agg(json_build_object('id', e.id, 'frase', e.frase, 'midias', ${midiasDe('exemplo_id', 'e.id')}) ORDER BY e.id)
        FROM exemplos e WHERE e.sinal_id = s.id), '[]'::json) AS exemplos,
      COALESCE((SELECT json_agg(json_build_object('id', va.id,
          'validador', json_build_object('id', u.id, 'nome', u.nome, 'papel', u.papel),
          'formatoVideoOk', va.formato_video_ok, 'configMaoOk', va.config_mao_ok, 'clarezaOk', va.clareza_ok,
          'aprovado', va.aprovado, 'comentario', va.comentario, 'data', va.data) ORDER BY va.data, va.id)
        FROM validacoes va JOIN usuarios u ON u.id = va.validador_id WHERE va.sinal_id = s.id), '[]'::json) AS validacoes
     FROM sinais s WHERE s.id = $1`, [id]);
  return rows[0];
}

// Dados crus do sinal não removido, para checagens (status, criador, palavra).
// FOR UPDATE: dentro da transação, impede duas validações/edições simultâneas do mesmo sinal (D5).
async function buscarBasico(db, id) {
  const { rows } = await db.query(
    `SELECT id, palavra, status, criado_por AS "criadoPor" FROM sinais WHERE id = $1 AND status <> 'REMOVIDO' FOR UPDATE`, [id]);
  return rows[0];
}

async function inserirSinal(db, d, criadoPor) {
  const { rows } = await db.query(
    `INSERT INTO sinais (palavra, sentido, traducao_ingles, tipo, descricao, localizacao_corporal, possui_movimentacao, criado_por)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [d.palavra, d.sentido ?? null, d.traducaoIngles, d.tipo, d.descricao, d.localizacaoCorporal ?? null, d.possuiMovimentacao, criadoPor]);
  return rows[0].id;
}

const COLUNAS = { palavra: 'palavra', sentido: 'sentido', traducaoIngles: 'traducao_ingles', tipo: 'tipo', descricao: 'descricao',
  localizacaoCorporal: 'localizacao_corporal', possuiMovimentacao: 'possui_movimentacao' };

// Atualiza só os campos presentes em d (chaves de COLUNAS) e, se informado, o status.
async function atualizarSinal(db, id, d, status) {
  const sets = ['atualizado_em = now()'];
  const valores = [id];
  for (const k of Object.keys(COLUNAS)) {
    if (d[k] !== undefined) sets.push(`${COLUNAS[k]} = $${valores.push(d[k])}`);
  }
  if (status) sets.push(`status = $${valores.push(status)}`);
  await db.query(`UPDATE sinais SET ${sets.join(', ')} WHERE id = $1`, valores);
}

const DONOS = ['sinal_id', 'variante_id', 'exemplo_id'];
async function inserirMidias(db, midias, coluna, donoId) {
  if (!DONOS.includes(coluna)) throw new Error('coluna inválida');
  for (const m of midias) {
    await db.query(`INSERT INTO midias (tipo, papel, url, tamanho_bytes, ${coluna}) VALUES ($1, $2, $3, $4, $5)`,
      [m.tipo, m.papel, m.url, m.tamanhoBytes, donoId]);
  }
}

const apagarMidiasDoSinal = (db, id) => db.query('DELETE FROM midias WHERE sinal_id = $1', [id]);
// Mídias dos exemplos saem por ON DELETE CASCADE.
const apagarExemplos = (db, id) => db.query('DELETE FROM exemplos WHERE sinal_id = $1', [id]);

async function inserirExemplo(db, sinalId, frase) {
  const { rows } = await db.query('INSERT INTO exemplos (sinal_id, frase) VALUES ($1, $2) RETURNING id', [sinalId, frase]);
  return rows[0].id;
}

async function inserirVariante(db, sinalId, v) {
  const { rows } = await db.query(
    `INSERT INTO variantes (sinal_id, descricao, regiao_origem, localizacao_corporal, possui_movimentacao)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [sinalId, v.descricao, v.regiaoOrigem, v.localizacaoCorporal ?? null, v.possuiMovimentacao]);
  return rows[0].id;
}

module.exports = { listar, obter, buscarBasico, inserirSinal, atualizarSinal, inserirMidias, apagarMidiasDoSinal,
  apagarExemplos, inserirExemplo, inserirVariante };

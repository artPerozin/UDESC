const { api, prepararBanco, tokenDe, consulta, fechar } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const novo = (extra = {}) => ({
  palavra: 'Livro', traducaoIngles: 'Book', tipo: 'SUBSTANTIVO', descricao: 'Objeto de leitura.', possuiMovimentacao: false,
  midias: [{ tipo: 'VIDEO', papel: 'SINAL', url: '/uploads/x.mp4', tamanhoBytes: 10 }], ...extra,
});

describe('sinais', () => {
  let ids, t;
  const como = (email) => ({ Authorization: `Bearer ${t[email]}` });
  before(async () => {
    ids = await prepararBanco();
    t = {};
    for (const e of ['admin', 'admin2', 'prof', 'surda', 'aluno']) t[e] = await tokenDe(`${e}@libras.dev`);
  });
  after(fechar);

  const get = (url, quem) => api().get(url).set(como(quem));
  const send = (m, url, quem, body) => api()[m](url).set(como(quem)).send(body);

  it('RBAC', async () => {
    assert.equal((await api().get('/api/sinais')).status, 401);
    assert.equal((await api().post('/api/sinais').send(novo())).status, 401);
    for (const q of ['aluno', 'surda']) {
      assert.equal((await send('post', '/api/sinais', q, novo())).status, 403);
      assert.equal((await send('put', `/api/sinais/${ids.sinais.banco}`, q, {})).status, 403);
      assert.equal((await send('delete', `/api/sinais/${ids.sinais.banco}`, q)).status, 403);
      assert.equal((await send('post', `/api/sinais/${ids.sinais.banco}/variantes`, q, {})).status, 403);
      assert.equal((await send('post', `/api/sinais/${ids.sinais.banco}/exemplos`, q, {})).status, 403);
    }
  });

  it('D4: AO/PS só veem APROVADO; ADMIN vê 21 e filtra', async () => {
    for (const q of ['aluno', 'surda']) {
      const res = await get('/api/sinais?status=EM_VALIDACAO', q);
      assert.equal(res.status, 200);
      assert.equal(res.body.length, 18);
      assert.ok(res.body.every((s) => s.status === 'APROVADO'));
      assert.ok(!res.body.some((s) => ['Vacina', 'Esquina', 'Barulho'].includes(s.palavra)));
    }
    assert.equal((await get('/api/sinais', 'admin')).body.length, 21);
    const ev = await get('/api/sinais?status=EM_VALIDACAO', 'admin');
    assert.deepEqual(ev.body.map((s) => s.palavra), ['Esquina', 'Vacina']);
    assert.equal((await get('/api/sinais?status=XYZ', 'admin')).status, 400);
    assert.equal((await get('/api/sinais?tipo=XYZ', 'admin')).status, 400);
  });

  it('busca e filtros', async () => {
    // Sem acento: "maca" acha "Maçã" (e também "Conhecer", cuja descrição tem "informação").
    assert.ok((await get('/api/sinais?q=maca', 'admin')).body.map((s) => s.palavra).includes('Maçã'));
    assert.deepEqual((await get('/api/sinais?q=AMERICA', 'aluno')).body.map((s) => s.palavra), ['América']);
    assert.equal((await get('/api/sinais?q=', 'admin')).body.length, 21);
    assert.deepEqual((await get('/api/sinais?tipo=VERBO', 'aluno')).body.map((s) => s.palavra), ['Acontecer', 'Aproveitar', 'Conhecer']);
    // D20: variantes de demonstração do seed.
    const sul = (await get('/api/sinais?regiao=sul', 'aluno')).body;
    assert.deepEqual(sul.map((s) => s.palavra), ['Amarelo']);
    assert.deepEqual(sul[0].regioes, ['Sul']);
    assert.deepEqual((await get('/api/sinais?regiao=Nordeste', 'aluno')).body.map((s) => s.palavra), ['Banheiro']);
    assert.deepEqual((await get('/api/sinais?regiao=Sudeste', 'aluno')).body.map((s) => s.palavra), ['Sapo']);
    // D21 / RNF-16: cada sentido da mesma palavra é um sinal.
    const bancos = (await get('/api/sinais?q=banco', 'aluno')).body;
    assert.deepEqual(bancos.map((s) => `${s.palavra} (${s.sentido})`), ['Banco (assento)', 'Banco (instituição financeira)']);
  });

  it('E6: videoUrl é o vídeo SINAL do próprio sinal, ou null', async () => {
    const lista = (await get('/api/sinais', 'aluno')).body;
    assert.equal(lista.find((s) => s.id === ids.sinais.banco).videoUrl, '/uploads/seed/banco.mp4');
    assert.ok(lista.every((s) => /^\/uploads\/seed\/[a-z-]+\.mp4$/.test(s.videoUrl)));
    const c = await send('post', '/api/sinais', 'admin', novo({ palavra: 'Copo', midias: [
      { tipo: 'IMAGEM', papel: 'OBJETO', url: '/uploads/copo.png', tamanhoBytes: 1 },
      { tipo: 'VIDEO', papel: 'DESCRICAO', url: '/uploads/copo-descricao.mp4', tamanhoBytes: 1 },
      { tipo: 'VIDEO', papel: 'SINAL', url: '/uploads/copo.mp4', tamanhoBytes: 1 }] }));
    assert.equal(c.body.videoUrl, '/uploads/copo.mp4');
    const v = await send('post', `/api/sinais/${c.body.id}/variantes`, 'admin', { descricao: 'v', regiaoOrigem: 'Norte', possuiMovimentacao: true,
      midias: [{ tipo: 'VIDEO', papel: 'SINAL', url: '/uploads/copo-norte.mp4', tamanhoBytes: 1 }] });
    assert.equal(v.body.videoUrl, '/uploads/copo.mp4');
    const pendente = (await get('/api/validacoes/pendentes', 'prof')).body.find((s) => s.id === c.body.id);
    assert.equal(pendente.videoUrl, '/uploads/copo.mp4');
    const [{ id }] = await consulta(`INSERT INTO sinais (palavra, traducao_ingles, tipo, descricao, possui_movimentacao, criado_por)
      VALUES ('Sem vídeo', 'No video', 'OUTRO', 'x', false, $1) RETURNING id`, [ids.usuarios.admin]);
    assert.equal((await get(`/api/sinais/${id}`, 'admin')).body.videoUrl, null);
  });

  it('GET /sinais/:id: visibilidade e formato', async () => {
    assert.equal((await get(`/api/sinais/${ids.sinais.vacina}`, 'aluno')).status, 404);
    assert.equal((await get(`/api/sinais/${ids.sinais.vacina}`, 'surda')).status, 200);
    assert.equal((await get(`/api/sinais/${ids.sinais.barulho}`, 'surda')).status, 404);
    assert.equal((await get(`/api/sinais/${ids.sinais.barulho}`, 'admin')).status, 200);
    assert.equal((await get('/api/sinais/999999', 'admin')).status, 404);
    const s = (await get(`/api/sinais/${ids.sinais.banco}`, 'aluno')).body;
    assert.equal(s.palavra, 'Banco');
    assert.deepEqual(Object.keys(s.criadoPor).sort(), ['id', 'nome']);
    assert.deepEqual(Object.keys(s.midias[0]).sort(), ['id', 'papel', 'tamanhoBytes', 'tipo', 'url']);
    assert.ok(Array.isArray(s.variantes));
    assert.ok(Array.isArray(s.exemplos));
    assert.ok(s.validacoes[0].validador.papel);
    assert.ok(s.criadoEm && s.atualizadoEm);
  });

  it('criação: validações e sucesso', async () => {
    assert.equal((await send('post', '/api/sinais', 'admin', novo({ midias: [] }))).status, 400);
    assert.equal((await send('post', '/api/sinais', 'admin', novo({ midias: [{ tipo: 'IMAGEM', papel: 'SINAL', url: '/uploads/x.png', tamanhoBytes: 1 }] }))).status, 400);
    assert.equal((await send('post', '/api/sinais', 'admin', novo({ tipo: 'X' }))).status, 400);
    assert.equal((await send('post', '/api/sinais', 'admin', novo({ palavra: '' }))).status, 400);
    assert.equal((await send('post', '/api/sinais', 'admin', novo({ possuiMovimentacao: 'sim' }))).status, 400);
    assert.equal((await send('post', '/api/sinais', 'admin', novo({ midias: [{ tipo: 'VIDEO', papel: 'SINAL', url: 'http://x', tamanhoBytes: 1 }] }))).status, 400);
    const res = await send('post', '/api/sinais', 'admin', novo({ exemplos: [{ frase: 'Leio um livro.', midias: [{ tipo: 'VIDEO', papel: 'EXEMPLO', url: '/uploads/e.mp4', tamanhoBytes: 5 }] }] }));
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'EM_VALIDACAO');
    assert.equal(res.body.criadoPor.nome.length > 0, true);
    assert.equal(res.body.exemplos[0].midias.length, 1);
    assert.equal(res.body.midias.length, 1);
  });

  it('variante e exemplo', async () => {
    const id = ids.sinais.sapo;
    assert.equal((await send('post', `/api/sinais/${id}/variantes`, 'admin', { descricao: 'x' })).status, 400);
    const v = await send('post', `/api/sinais/${id}/variantes`, 'admin', {
      descricao: 'Outra forma', regiaoOrigem: 'Norte', possuiMovimentacao: true,
      midias: [{ tipo: 'IMAGEM', papel: 'OBJETO', url: '/uploads/v.png', tamanhoBytes: 3 }] });
    assert.equal(v.status, 201);
    assert.equal(v.body.variantes.at(-1).regiaoOrigem, 'Norte');
    assert.equal(v.body.variantes.at(-1).midias.length, 1);
    assert.ok(v.body.regioes.includes('Norte'));
    assert.equal((await send('post', `/api/sinais/${id}/exemplos`, 'admin', {})).status, 400);
    const e = await send('post', `/api/sinais/${id}/exemplos`, 'admin', { frase: 'Que bonito!' });
    assert.equal(e.status, 201);
    assert.equal(e.body.exemplos.at(-1).frase, 'Que bonito!');
    assert.equal((await send('post', '/api/sinais/999999/exemplos', 'admin', { frase: 'a' })).status, 404);
  });

  it('D7: PUT em REJEITADO volta para EM_VALIDACAO', async () => {
    const res = await send('put', `/api/sinais/${ids.sinais.barulho}`, 'admin', { descricao: 'Corrigida.' });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'EM_VALIDACAO');
    assert.equal(res.body.descricao, 'Corrigida.');
    assert.equal((await send('put', `/api/sinais/${ids.sinais.barulho}`, 'admin', { tipo: 'X' })).status, 400);
    assert.equal((await send('put', `/api/sinais/${ids.sinais.barulho}`, 'admin', { midias: [] })).status, 400);
  });

  it('D13: PUT e DELETE de APROVADO notificam não-admins', async () => {
    const naoAdmins = Number((await consulta(`SELECT count(*) FROM usuarios WHERE papel <> 'ADMIN' AND NOT removido`))[0].count);
    const antes = async (tipo) => Number((await consulta(`SELECT count(*) FROM notificacoes WHERE tipo = $1`, [tipo]))[0].count);
    const a0 = await antes('SINAL_ATUALIZADO');
    const res = await send('put', `/api/sinais/${ids.sinais.medo}`, 'admin', {
      sentido: 'sentimento', exemplos: [{ frase: 'Tenho medo de altura.' }] });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'APROVADO');
    assert.equal(res.body.exemplos.length, 1);
    assert.equal(await antes('SINAL_ATUALIZADO') - a0, naoAdmins);
    assert.equal((await consulta(`SELECT count(*) FROM notificacoes n JOIN usuarios u ON u.id = n.usuario_id
      WHERE n.tipo = 'SINAL_ATUALIZADO' AND u.papel = 'ADMIN'`))[0].count, '0');

    const e0 = await antes('SINAL_EXCLUIDO');
    assert.equal((await send('delete', `/api/sinais/${ids.sinais.espelho}`, 'admin')).status, 204);
    assert.equal((await consulta('SELECT status FROM sinais WHERE id = $1', [ids.sinais.espelho]))[0].status, 'REMOVIDO');
    assert.equal(await antes('SINAL_EXCLUIDO') - e0, naoAdmins);
    assert.ok(!(await get('/api/sinais?q=espelho', 'admin')).body.some((s) => s.id === ids.sinais.espelho));
    assert.equal((await send('delete', `/api/sinais/${ids.sinais.espelho}`, 'admin')).status, 404);
    assert.equal((await send('put', `/api/sinais/${ids.sinais.espelho}`, 'admin', {})).status, 404);
  });
});

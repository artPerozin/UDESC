const { api, prepararBanco, tokenDe, consulta, fechar } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const ok = { formatoVideoOk: true, configMaoOk: true, clarezaOk: true };

describe('validacoes', () => {
  let ids, t;
  const como = (e) => ({ Authorization: `Bearer ${t[e]}` });
  const validar = (id, quem, body) => api().post(`/api/sinais/${id}/validacoes`).set(como(quem)).send(body);
  before(async () => {
    ids = await prepararBanco();
    t = {};
    for (const e of ['admin', 'admin2', 'prof', 'surda', 'aluno']) t[e] = await tokenDe(`${e}@libras.dev`);
  });
  after(fechar);

  it('RBAC', async () => {
    assert.equal((await api().get('/api/validacoes/pendentes')).status, 401);
    assert.equal((await api().get('/api/validacoes/pendentes').set(como('aluno'))).status, 403);
    assert.equal((await validar(ids.sinais.vacina, 'aluno', ok)).status, 403);
    assert.equal((await api().post(`/api/sinais/${ids.sinais.vacina}/validacoes`).send(ok)).status, 401);
  });

  it('pendentes não traz os criados por quem pede', async () => {
    const nomes = async (e) => (await api().get('/api/validacoes/pendentes').set(como(e))).body.map((s) => s.palavra);
    assert.deepEqual(await nomes('admin'), ['Esquina']);
    assert.deepEqual(await nomes('admin2'), ['Vacina']);
    assert.deepEqual((await nomes('prof')).sort(), ['Esquina', 'Vacina']);
  });

  it('checagens e ordem', async () => {
    assert.equal((await validar(ids.sinais.vacina, 'admin2', { formatoVideoOk: true })).status, 400);
    assert.equal((await validar(999999, 'admin2', ok)).status, 404);
    const r = await validar(ids.sinais.vacina, 'admin', ok);
    assert.equal(r.status, 403);
    assert.equal(r.body.erro, 'Você não pode validar um sinal que criou.');
    assert.equal((await validar(ids.sinais.banco, 'admin2', ok)).status, 409);
  });

  it('aprovar: requisição concluída, solicitante notificado, 409 ao repetir', async () => {
    const res = await validar(ids.sinais.vacina, 'admin2', { ...ok, comentario: 'Bom.' });
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'APROVADO');
    assert.equal(res.body.validacoes.at(-1).validador.papel, 'ADMIN');
    const [req] = await consulta(`SELECT status, sinal_id FROM requisicoes WHERE lower(expressao) = 'vacina'`);
    assert.equal(req.status, 'CONCLUIDA');
    assert.equal(req.sinal_id, ids.sinais.vacina);
    const n = await consulta(`SELECT 1 FROM notificacoes WHERE tipo = 'SINAL_CRIADO' AND sinal_id = $1 AND usuario_id = $2`,
      [ids.sinais.vacina, ids.usuarios.aluno]);
    assert.equal(n.length, 1);
    assert.equal((await validar(ids.sinais.vacina, 'admin2', ok)).status, 409);
  });

  it('reprovar: exige comentário; REJEITADO e admins notificados', async () => {
    const id = ids.sinais.esquina;
    assert.equal((await validar(id, 'admin', { ...ok, clarezaOk: false })).status, 400);
    assert.equal((await consulta('SELECT status FROM sinais WHERE id = $1', [id]))[0].status, 'EM_VALIDACAO');
    const res = await validar(id, 'prof', { ...ok, clarezaOk: false, comentario: 'Pouco claro.' });
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'REJEITADO');
    assert.equal(res.body.validacoes.at(-1).aprovado, false);
    const n = await consulta(`SELECT usuario_id, mensagem FROM notificacoes WHERE tipo = 'SINAL_REPROVADO' AND sinal_id = $1`, [id]);
    assert.deepEqual(n.map((x) => x.usuario_id).sort(), [ids.usuarios.admin, ids.usuarios.admin2].sort());
    assert.match(n[0].mensagem, /Pouco claro\./);
  });

  it('PS e PROF podem validar', async () => {
    for (const [quem, palavra] of [['surda', 'Mesa'], ['prof', 'Cama']]) {
      const c = await api().post('/api/sinais').set(como('admin')).send({
        palavra, traducaoIngles: palavra, tipo: 'SUBSTANTIVO', descricao: 'd', possuiMovimentacao: false,
        midias: [{ tipo: 'VIDEO', papel: 'SINAL', url: '/uploads/x.mp4', tamanhoBytes: 1 }] });
      assert.equal(c.status, 201);
      assert.equal((await validar(c.body.id, quem, ok)).status, 201);
    }
  });
});

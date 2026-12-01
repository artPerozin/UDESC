const { api, prepararBanco, tokenDe, consulta, fechar } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

describe('avaliacoes', () => {
  let ids, t;
  const como = (e) => ({ Authorization: `Bearer ${t[e]}` });
  const votar = (id, quem, voto) => api().put(`/api/sinais/${id}/avaliacao`).set(como(quem)).send({ voto });
  const detalhe = async (id, quem) => (await api().get(`/api/sinais/${id}`).set(como(quem))).body.avaliacao;
  before(async () => {
    ids = await prepararBanco();
    t = {};
    for (const e of ['admin', 'prof', 'surda', 'aluno']) t[e] = await tokenDe(`${e}@libras.dev`);
  });
  after(fechar);

  it('votar, trocar e retirar; um voto por usuário', async () => {
    const id = ids.sinais.sapo;
    assert.deepEqual(await detalhe(id, 'aluno'), { aprovacoes: 0, desaprovacoes: 0, meuVoto: null });
    let r = await votar(id, 'aluno', 'APROVO');
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { aprovacoes: 1, desaprovacoes: 0, meuVoto: 'APROVO' });
    await votar(id, 'aluno', 'APROVO');
    r = await votar(id, 'admin', 'DESAPROVO'); // ADMIN também vota
    assert.deepEqual(r.body, { aprovacoes: 1, desaprovacoes: 1, meuVoto: 'DESAPROVO' });
    r = await votar(id, 'aluno', 'DESAPROVO'); // trocar
    assert.deepEqual(r.body, { aprovacoes: 0, desaprovacoes: 2, meuVoto: 'DESAPROVO' });
    assert.equal((await consulta('SELECT 1 FROM avaliacoes WHERE sinal_id = $1', [id])).length, 2);
    assert.deepEqual(await detalhe(id, 'prof'), { aprovacoes: 0, desaprovacoes: 2, meuVoto: null });
    const item = (await api().get('/api/sinais?q=sapo').set(como('aluno'))).body.find((s) => s.id === id);
    assert.equal(item.desaprovacoes, 2);
    r = await api().delete(`/api/sinais/${id}/avaliacao`).set(como('aluno'));
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { aprovacoes: 0, desaprovacoes: 1, meuVoto: null });
  });

  it('erros: 400, 401, 404, 409', async () => {
    const id = ids.sinais.sapo;
    assert.equal((await votar(id, 'aluno', 'TALVEZ')).status, 400);
    assert.equal((await api().put(`/api/sinais/${id}/avaliacao`).set(como('aluno')).send({})).status, 400);
    assert.equal((await api().put(`/api/sinais/${id}/avaliacao`).send({ voto: 'APROVO' })).status, 401);
    assert.equal((await api().delete(`/api/sinais/${id}/avaliacao`)).status, 401);
    assert.equal((await votar(999999, 'aluno', 'APROVO')).status, 404);
    assert.equal((await votar(ids.sinais.vacina, 'aluno', 'APROVO')).status, 404); // AO não vê EM_VALIDACAO
    assert.equal((await votar(ids.sinais.vacina, 'prof', 'APROVO')).status, 409);
  });
});

const { api, prepararBanco, tokenDe, consulta, fechar } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/db');
const { notificar } = require('../src/services/notificacoes.service');

const call = async (metodo, email, url) => api()[metodo](url).set('Authorization', `Bearer ${await tokenDe(email)}`);
const dados = { tipo: 'SINAL_CRIADO', mensagem: 'teste-notificar' };
const alvos = async () => (await consulta('SELECT usuario_id FROM notificacoes WHERE mensagem = $1 ORDER BY usuario_id', [dados.mensagem])).map((r) => r.usuario_id);
const limpar = () => consulta('DELETE FROM notificacoes WHERE mensagem = $1', [dados.mensagem]);

describe('notificacoes', () => {
  let ids;
  before(async () => { ids = await prepararBanco(); });
  after(fechar);

  it('exige login', async () => {
    assert.equal((await api().get('/api/notificacoes')).status, 401);
    assert.equal((await api().post('/api/notificacoes/lidas')).status, 401);
  });

  it('lista só as próprias, mais recentes primeiro', async () => {
    const res = await call('get', 'aluno@libras.dev', '/api/notificacoes');
    assert.equal(res.status, 200);
    const reais = await consulta('SELECT id FROM notificacoes WHERE usuario_id = $1 ORDER BY data DESC, id DESC', [ids.usuarios.aluno]);
    assert.deepEqual(res.body.map((n) => n.id), reais.map((r) => r.id));
    assert.ok(res.body.length > 0);
    assert.deepEqual(Object.keys(res.body[0]).sort(), ['data', 'id', 'lida', 'mensagem', 'requisicaoId', 'sinalId', 'tipo']);
  });

  it('marca a própria como lida e rejeita a de outro', async () => {
    const [{ id }] = await consulta('SELECT id FROM notificacoes WHERE usuario_id = $1 AND NOT lida LIMIT 1', [ids.usuarios.aluno]).then((r) => (r.length ? r : [{ id: null }]));
    const alvo = id ?? (await consulta("INSERT INTO notificacoes (usuario_id, tipo, mensagem) VALUES ($1, 'SINAL_CRIADO', 'x') RETURNING id", [ids.usuarios.aluno]))[0].id;
    const res = await call('post', 'aluno@libras.dev', `/api/notificacoes/${alvo}/lida`);
    assert.equal(res.status, 200);
    assert.equal(res.body.id, alvo);
    assert.equal(res.body.lida, true);
    assert.equal((await call('post', 'surda@libras.dev', `/api/notificacoes/${alvo}/lida`)).status, 404);
    assert.equal((await call('post', 'aluno@libras.dev', '/api/notificacoes/999999/lida')).status, 404);
  });

  it('marca todas como lidas (204) sem tocar nas de outros', async () => {
    await consulta("INSERT INTO notificacoes (usuario_id, tipo, mensagem) VALUES ($1, 'SINAL_CRIADO', 'y'), ($2, 'SINAL_CRIADO', 'y')", [ids.usuarios.aluno, ids.usuarios.surda]);
    const res = await call('post', 'aluno@libras.dev', '/api/notificacoes/lidas');
    assert.equal(res.status, 204);
    const [{ n }] = await consulta('SELECT count(*)::int AS n FROM notificacoes WHERE usuario_id = $1 AND NOT lida', [ids.usuarios.aluno]);
    assert.equal(n, 0);
    const [{ m }] = await consulta("SELECT count(*)::int AS m FROM notificacoes WHERE usuario_id = $1 AND mensagem = 'y' AND NOT lida", [ids.usuarios.surda]);
    assert.equal(m, 1);
  });

  it('notificar: NAO_ADMINS, ADMINS, ids e array vazio', async () => {
    await consulta('UPDATE usuarios SET removido = true WHERE id = $1', [ids.usuarios.pendente]);
    const { aluno, surda, prof, admin, admin2 } = ids.usuarios;
    const ordenar = (a) => [...a].sort((x, y) => x - y);

    await notificar(pool, 'NAO_ADMINS', dados);
    assert.deepEqual(await alvos(), ordenar([aluno, surda, prof]));
    await limpar();

    await notificar(pool, 'ADMINS', dados);
    assert.deepEqual(await alvos(), ordenar([admin, admin2]));
    await limpar();

    await notificar(pool, [aluno, admin], dados);
    assert.deepEqual(await alvos(), ordenar([aluno, admin]));
    await limpar();

    await notificar(pool, [], dados);
    assert.deepEqual(await alvos(), []);
  });
});

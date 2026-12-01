const { api, prepararBanco, tokenDe, consulta, fechar } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const get = async (email, url) => api().get(url).set('Authorization', `Bearer ${await tokenDe(email)}`);
const post = async (email, url, corpo) => api().post(url).set('Authorization', `Bearer ${await tokenDe(email)}`).send(corpo);
const idDe = async (expressao) => (await consulta('SELECT id FROM requisicoes WHERE expressao = $1', [expressao]))[0].id;

describe('requisicoes', () => {
  let ids;
  before(async () => { ids = await prepararBanco(); });
  after(fechar);

  it('RBAC', async () => {
    assert.equal((await api().get('/api/requisicoes/minhas')).status, 401);
    assert.equal((await api().post('/api/requisicoes').send({})).status, 401);
    assert.equal((await post('admin@libras.dev', '/api/requisicoes', { expressao: 'a', descricao: 'b' })).status, 403);
    assert.equal((await get('admin@libras.dev', '/api/requisicoes/minhas')).status, 403);
    for (const e of ['aluno@libras.dev', 'surda@libras.dev', 'prof@libras.dev']) {
      assert.equal((await get(e, '/api/requisicoes')).status, 403);
      assert.equal((await post(e, '/api/requisicoes/1/decisao', { status: 'REJEITADA' })).status, 403);
    }
  });

  it('cria requisição ABERTA', async () => {
    const res = await post('aluno@libras.dev', '/api/requisicoes', { expressao: '  Janela ', descricao: ' abrir ' });
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'ABERTA');
    assert.equal(res.body.expressao, 'Janela');
    assert.equal(res.body.dataConclusao, null);
    assert.deepEqual(res.body.usuario, { id: ids.usuarios.aluno, nome: res.body.usuario.nome });
    assert.ok(res.body.usuario.nome);
  });

  it('valida entrada', async () => {
    for (const corpo of [
      { expressao: '', descricao: 'x' },
      { expressao: '   ', descricao: 'x' },
      { expressao: 'a'.repeat(129), descricao: 'x' },
      { expressao: 'a', descricao: 'b'.repeat(257) },
      { expressao: 'a', descricao: '  ' },
      { expressao: 1, descricao: 'x' },
      {},
    ]) {
      assert.equal((await post('aluno@libras.dev', '/api/requisicoes', corpo)).status, 400);
    }
    const ok = await post('aluno@libras.dev', '/api/requisicoes', { expressao: 'a'.repeat(128), descricao: 'b'.repeat(256) });
    assert.equal(ok.status, 201);
  });

  it('/minhas só traz as do usuário, mais recentes primeiro', async () => {
    const res = await get('aluno@libras.dev', '/api/requisicoes/minhas');
    assert.equal(res.status, 200);
    const nomes = res.body.map((r) => r.expressao);
    assert.ok(nomes.includes('Vacina') && nomes.includes('Amarelo'));
    assert.ok(!nomes.includes('Esquina'));
    assert.ok(res.body.every((r) => r.usuario.id === ids.usuarios.aluno));
    const ordem = res.body.map((r) => [r.dataRequisicao, r.id]);
    assert.deepEqual(ordem, [...ordem].sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : b[1] - a[1])));
  });

  it('admin lista com e sem filtro', async () => {
    const todas = await get('admin@libras.dev', '/api/requisicoes');
    assert.equal(todas.status, 200);
    assert.ok(todas.body.length >= 4);
    const abertas = await get('admin@libras.dev', '/api/requisicoes?status=ABERTA');
    assert.ok(abertas.body.length > 0 && abertas.body.every((r) => r.status === 'ABERTA'));
    assert.ok(abertas.body.length < todas.body.length);
    assert.equal((await get('admin@libras.dev', '/api/requisicoes?status=')).body.length, todas.body.length);
    assert.equal((await get('admin@libras.dev', '/api/requisicoes?status=XPTO')).status, 400);
  });

  it('decisão CONCLUIDA com sinalId notifica o solicitante', async () => {
    const id = await idDe('Esquina');
    const res = await post('admin@libras.dev', `/api/requisicoes/${id}/decisao`, { status: 'CONCLUIDA', sinalId: ids.sinais.esquina });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'CONCLUIDA');
    assert.equal(res.body.sinalId, ids.sinais.esquina);
    assert.ok(res.body.dataConclusao);
    const [n] = await consulta('SELECT * FROM notificacoes WHERE requisicao_id = $1', [id]);
    assert.equal(n.usuario_id, ids.usuarios.surda);
    assert.equal(n.tipo, 'REQUISICAO_CONCLUIDA');
    assert.equal(n.sinal_id, ids.sinais.esquina);
    assert.equal(n.mensagem, 'Sua requisição "Esquina" foi concluída.');
    assert.equal((await post('admin@libras.dev', `/api/requisicoes/${id}/decisao`, { status: 'REJEITADA' })).status, 409);
  });

  it('decisão REJEITADA com resposta', async () => {
    const id = await idDe('Vacina');
    const res = await post('admin@libras.dev', `/api/requisicoes/${id}/decisao`, { status: 'REJEITADA', resposta: 'Já em validação' });
    assert.equal(res.status, 200);
    assert.equal(res.body.resposta, 'Já em validação');
    const [n] = await consulta('SELECT * FROM notificacoes WHERE requisicao_id = $1', [id]);
    assert.equal(n.tipo, 'REQUISICAO_REJEITADA');
    assert.equal(n.usuario_id, ids.usuarios.aluno);
    assert.match(n.mensagem, /foi rejeitada: Já em validação$/);
  });

  it('erros da decisão', async () => {
    const aberta = (await post('aluno@libras.dev', '/api/requisicoes', { expressao: 'Mesa', descricao: 'x' })).body.id;
    const url = `/api/requisicoes/${aberta}/decisao`;
    assert.equal((await post('admin@libras.dev', '/api/requisicoes/999999/decisao', { status: 'REJEITADA' })).status, 404);
    assert.equal((await post('admin@libras.dev', url, { status: 'ABERTA' })).status, 400);
    assert.equal((await post('admin@libras.dev', url, { status: 'CONCLUIDA', sinalId: 999999 })).status, 400);
    assert.equal((await post('admin@libras.dev', url, { status: 'CONCLUIDA', sinalId: 'x' })).status, 400);
    assert.equal((await post('admin@libras.dev', url, { status: 'CONCLUIDA', resposta: 5 })).status, 400);
    await consulta("UPDATE sinais SET status = 'REMOVIDO' WHERE id = $1", [ids.sinais.sapo]);
    const removido = await post('admin@libras.dev', url, { status: 'CONCLUIDA', sinalId: ids.sinais.sapo });
    assert.equal(removido.status, 400);
    assert.equal(removido.body.erro, 'Sinal informado não existe.');
    assert.equal((await get('admin@libras.dev', `/api/requisicoes?status=ABERTA`)).body.some((r) => r.id === aberta), true);
  });
});

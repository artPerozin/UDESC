const { api, prepararBanco, tokenDe, consulta, fechar } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const auth = async (email) => ({ Authorization: 'Bearer ' + await tokenDe(email) });
const pdf = Buffer.from('%PDF-1.4 teste');

describe('admin/cadastros', () => {
  before(prepararBanco);
  after(fechar);

  it('RBAC', async () => {
    assert.equal((await api().get('/api/admin/cadastros')).status, 401);
    assert.equal((await api().post('/api/admin/cadastros/1/decisao').send({ aprovado: true })).status, 401);
    for (const e of ['aluno@libras.dev', 'surda@libras.dev', 'prof@libras.dev']) {
      assert.equal((await api().get('/api/admin/cadastros').set(await auth(e))).status, 403);
      assert.equal((await api().post('/api/admin/cadastros/1/decisao').set(await auth(e)).send({ aprovado: true })).status, 403);
    }
    assert.equal((await api().get('/api/admin/cadastros').set(await auth('admin@libras.dev'))).status, 200);
  });

  it('filtro de status e formato', async () => {
    const h = await auth('admin@libras.dev');
    assert.equal((await api().get('/api/admin/cadastros?status=XYZ').set(h)).status, 400);
    const res = await api().get('/api/admin/cadastros?status=PENDENTE').set(h);
    assert.equal(res.body.length, 1);
    const c = res.body[0];
    assert.equal(c.usuario.email, 'pendente@libras.dev');
    assert.equal(c.status, 'PENDENTE');
    assert.ok(c.comprovanteId && c.tipo && c.url && c.dataEnvio);
    assert.equal(JSON.stringify(c).includes('senha'), false);
    assert.ok((await api().get('/api/admin/cadastros?status=APROVADO').set(h)).body.every((x) => x.status === 'APROVADO'));
  });

  it('fluxo: cadastro PROF, aprova, notifica; rejeita pendente; decidir de novo 409; reenvio', async () => {
    const h = await auth('admin@libras.dev');
    const cad = await api().post('/api/auth/cadastro').field('nome', 'Paula').field('email', 'paula@t.com')
      .field('senha', 'abcdef').field('dataNascimento', '1990-05-05').field('papel', 'PROF')
      .attach('comprovante', pdf, 'd.pdf');
    assert.equal(cad.status, 201);
    const uid = cad.body.usuario.id;

    const lista = await api().get('/api/admin/cadastros?status=PENDENTE').set(h);
    assert.equal(lista.body.length, 2);
    assert.ok(lista.body[0].dataEnvio <= lista.body[1].dataEnvio, 'ordem crescente');
    const mine = lista.body.find((c) => c.usuario.id === uid);

    assert.equal((await api().post(`/api/admin/cadastros/${mine.comprovanteId}/decisao`).set(h).send({ aprovado: 'sim' })).status, 400);
    assert.equal((await api().post('/api/admin/cadastros/999999/decisao').set(h).send({ aprovado: true })).status, 404);
    const ap = await api().post(`/api/admin/cadastros/${mine.comprovanteId}/decisao`).set(h).send({ aprovado: true });
    assert.equal(ap.status, 200);
    assert.equal(ap.body.status, 'APROVADO');
    assert.equal(ap.body.usuario.papel, 'PROF');
    assert.equal(ap.body.usuario.statusVerificacao, 'APROVADO');
    const [u] = await consulta('SELECT papel FROM usuarios WHERE id = $1', [uid]);
    assert.equal(u.papel, 'PROF');
    const [cp] = await consulta('SELECT analisado_por, analisado_em FROM comprovantes WHERE id = $1', [mine.comprovanteId]);
    assert.ok(cp.analisado_por && cp.analisado_em);
    assert.equal((await consulta("SELECT 1 FROM notificacoes WHERE usuario_id = $1 AND tipo = 'CADASTRO_APROVADO'", [uid])).length, 1);
    assert.equal((await api().post(`/api/admin/cadastros/${mine.comprovanteId}/decisao`).set(h).send({ aprovado: true })).status, 409);

    const pend = (await api().get('/api/admin/cadastros?status=PENDENTE').set(h)).body[0];
    assert.equal(pend.usuario.email, 'pendente@libras.dev');
    const rej = await api().post(`/api/admin/cadastros/${pend.comprovanteId}/decisao`).set(h).send({ aprovado: false });
    assert.equal(rej.status, 200);
    assert.equal(rej.body.usuario.papel, 'AO');
    assert.equal(rej.body.usuario.statusVerificacao, 'REJEITADO');
    assert.equal((await consulta("SELECT 1 FROM notificacoes WHERE usuario_id = $1 AND tipo = 'CADASTRO_REJEITADO'", [pend.usuario.id])).length, 1);
    assert.equal((await api().post(`/api/admin/cadastros/${pend.comprovanteId}/decisao`).set(h).send({ aprovado: false })).status, 409);

    // reenvio após rejeição volta a PENDENTE
    const re = await api().post('/api/usuarios/eu/comprovante').set(await auth('pendente@libras.dev'))
      .field('papel', 'PROF').attach('comprovante', pdf, 'novo.pdf');
    assert.equal(re.status, 200);
    assert.equal(re.body.statusVerificacao, 'PENDENTE');
    assert.equal((await api().get('/api/admin/cadastros?status=PENDENTE').set(h)).body.length, 1);
  });

  it('usuário removido some da lista', async () => {
    const h = await auth('admin@libras.dev');
    await api().delete('/api/usuarios/eu').set(await auth('pendente@libras.dev'));
    assert.equal((await api().get('/api/admin/cadastros?status=PENDENTE').set(h)).body.length, 0);
  });
});

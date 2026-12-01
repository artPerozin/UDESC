const { api, prepararBanco, tokenDe, consulta, fechar } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const pdf = Buffer.from('%PDF-1.4 teste');
const base = { nome: 'Maria', email: 'Maria@Teste.com ', senha: 'abcdef', dataNascimento: '2000-01-31' };
const cadastro = (campos, arquivo) => {
  let r = api().post('/api/auth/cadastro');
  for (const [k, v] of Object.entries({ ...base, ...campos })) if (v !== undefined) r = r.field(k, v);
  return arquivo ? r.attach('comprovante', ...arquivo) : r;
};

describe('auth', () => {
  before(prepararBanco);
  after(fechar);

  it('cadastro AO: 201, NAO_APLICAVEL, e-mail normalizado, sem senhaHash', async () => {
    const res = await cadastro({ papel: 'AO' });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.usuario.email, 'maria@teste.com');
    assert.equal(res.body.usuario.statusVerificacao, 'NAO_APLICAVEL');
    assert.equal(res.body.usuario.papelSolicitado, null);
    assert.equal(JSON.stringify(res.body).includes('senha'), false);
  });

  it('AO ignora arquivo enviado', async () => {
    const res = await cadastro({ papel: 'AO', email: 'ao2@teste.com' }, [pdf, 'x.pdf']);
    assert.equal(res.status, 201);
    const c = await consulta('SELECT 1 FROM comprovantes WHERE usuario_id = $1', [res.body.usuario.id]);
    assert.equal(c.length, 0);
  });

  it('cadastro PROF com PDF: AO, PENDENTE, comprovante gravado', async () => {
    const res = await cadastro({ papel: 'PROF', email: 'prof2@teste.com' }, [pdf, 'diploma.pdf']);
    assert.equal(res.status, 201);
    assert.equal(res.body.usuario.papel, 'AO');
    assert.equal(res.body.usuario.papelSolicitado, 'PROF');
    assert.equal(res.body.usuario.statusVerificacao, 'PENDENTE');
    const c = await consulta('SELECT tipo, status, url FROM comprovantes WHERE usuario_id = $1', [res.body.usuario.id]);
    assert.equal(c.length, 1);
    assert.equal(c[0].tipo, 'DIPLOMA_OU_CERTIFICADO');
    assert.equal(c[0].status, 'PENDENTE');
    assert.match(c[0].url, /^\/uploads\/.+\.pdf$/);
  });

  it('PS vira LAUDO_MEDICO', async () => {
    const res = await cadastro({ papel: 'PS', email: 'ps2@teste.com' }, [pdf, 'laudo.pdf']);
    assert.equal(res.status, 201);
    const c = await consulta('SELECT tipo FROM comprovantes WHERE usuario_id = $1', [res.body.usuario.id]);
    assert.equal(c[0].tipo, 'LAUDO_MEDICO');
  });

  it('validações de cadastro: 400', async () => {
    assert.equal((await cadastro({ papel: 'PS', email: 'a@b.c' })).status, 400, 'PS sem arquivo');
    assert.equal((await cadastro({ papel: 'PS', email: 'a@b.c' }, [Buffer.from('oi'), 'x.txt'])).status, 400, 'txt');
    assert.equal((await cadastro({ papel: 'PS', email: 'a@b.c' }, [Buffer.alloc(5 * 1024 * 1024 + 1), 'x.pdf'])).status, 400, '> 5 MB');
    assert.equal((await cadastro({ papel: 'ADMIN', email: 'a@b.c' })).status, 400, 'ADMIN');
    assert.equal((await cadastro({ papel: 'AO', email: 'a@b.c', senha: '123' })).status, 400, 'senha curta');
    assert.equal((await cadastro({ papel: 'AO', email: 'semarroba' })).status, 400, 'email');
    assert.equal((await cadastro({ papel: 'AO', email: 'a@b.c', nome: ' ' })).status, 400, 'nome');
    assert.equal((await cadastro({ papel: 'AO', email: 'a@b.c', dataNascimento: '2999-01-01' })).status, 400, 'futura');
    assert.equal((await cadastro({ papel: 'AO', email: 'a@b.c', dataNascimento: '2001-02-30' })).status, 400, 'data falsa');
  });

  it('e-mail duplicado (case-insensitive): 409', async () => {
    const res = await cadastro({ papel: 'AO', email: 'ALUNO@libras.dev' });
    assert.equal(res.status, 409);
    assert.equal(res.body.erro, 'E-mail já cadastrado.');
  });

  it('login ok e errado', async () => {
    const ok = await api().post('/api/auth/login').send({ email: ' Aluno@Libras.dev', senha: 'senha123' });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.usuario.papel, 'AO');
    assert.equal(JSON.stringify(ok.body).includes('senha'), false);
    const ruim = await api().post('/api/auth/login').send({ email: 'aluno@libras.dev', senha: 'errada' });
    assert.equal(ruim.status, 401);
    assert.equal(ruim.body.erro, 'E-mail ou senha inválidos.');
    assert.equal((await api().post('/api/auth/login').send({ email: 'x@y.z', senha: 'senha123' })).status, 401);
    assert.equal((await api().post('/api/auth/login').send({ email: 'aluno@libras.dev' })).status, 400);
    assert.equal((await api().post('/api/auth/login')).status, 400);
  });

  it('GET /auth/eu', async () => {
    assert.equal((await api().get('/api/auth/eu')).status, 401);
    const res = await api().get('/api/auth/eu').set('Authorization', 'Bearer ' + await tokenDe('prof@libras.dev'));
    assert.equal(res.status, 200);
    assert.equal(res.body.email, 'prof@libras.dev');
    assert.equal(res.body.papel, 'PROF');
  });
});

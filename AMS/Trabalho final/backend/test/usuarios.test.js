const { api, prepararBanco, tokenDe, consulta, fechar } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const auth = async (email) => ({ Authorization: 'Bearer ' + await tokenDe(email) });
const pdf = Buffer.from('%PDF-1.4 teste');

describe('usuarios', () => {
  before(prepararBanco);
  after(fechar);

  it('2FA: PUT sem código, errado, certo, reuso', async () => {
    const h = await auth('admin2@libras.dev');
    const put = (corpo) => api().put('/api/usuarios/eu').set(h).send(corpo);
    assert.equal((await put({ nome: 'Novo' })).status, 400);
    assert.equal((await put({ codigo2fa: '123456' })).status, 400, 'sem campos');
    const { body } = await api().post('/api/usuarios/eu/2fa').set(h);
    assert.match(body.codigoDemo, /^\d{6}$/);
    const errado = await put({ nome: 'Novo', codigo2fa: body.codigoDemo === '000000' ? '000001' : '000000' });
    assert.equal(errado.status, 400);
    assert.equal(errado.body.erro, 'Código 2FA inválido ou expirado.');
    assert.equal((await put({ nome: ' ', codigo2fa: body.codigoDemo })).status, 400, 'nome inválido');
    assert.equal((await put({ email: 'admin@libras.dev', codigo2fa: body.codigoDemo })).status, 409);
    const ok = await put({ nome: 'Novo Nome', email: 'NOVO@libras.dev', senha: 'nova123', codigo2fa: body.codigoDemo });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.nome, 'Novo Nome');
    assert.equal(ok.body.email, 'novo@libras.dev');
    assert.equal((await consulta("SELECT nome FROM usuarios WHERE email = 'novo@libras.dev'")).length, 1);
    assert.equal((await put({ nome: 'Outro', codigo2fa: body.codigoDemo })).status, 400, 'uso único');
    const login = await api().post('/api/auth/login').send({ email: 'novo@libras.dev', senha: 'nova123' });
    assert.equal(login.status, 200);
  });

  it('exclusão lógica', async () => {
    const h = await auth('surda@libras.dev');
    assert.equal((await api().delete('/api/usuarios/eu').set(h)).status, 204);
    const [u] = await consulta("SELECT removido FROM usuarios WHERE email = 'surda@libras.dev'");
    assert.equal(u.removido, true);
    assert.equal((await api().get('/api/auth/eu').set(h)).status, 401);
    assert.equal((await api().post('/api/auth/login').send({ email: 'surda@libras.dev', senha: 'senha123' })).status, 401);
    const dup = await api().post('/api/auth/cadastro').field('nome', 'X').field('email', 'surda@libras.dev')
      .field('senha', 'abcdef').field('dataNascimento', '2000-01-01').field('papel', 'AO');
    assert.equal(dup.status, 409);
  });

  it('comprovante: só AO; papel e arquivo obrigatórios; PENDENTE → 409', async () => {
    const enviar = (h, papel) => {
      let r = api().post('/api/usuarios/eu/comprovante').set(h);
      if (papel) r = r.field('papel', papel);
      return r;
    };
    assert.equal((await enviar(await auth('prof@libras.dev'), 'PROF').attach('comprovante', pdf, 'a.pdf')).status, 403);
    assert.equal((await enviar(await auth('admin@libras.dev'), 'PROF').attach('comprovante', pdf, 'a.pdf')).status, 403);
    const h = await auth('aluno@libras.dev');
    assert.equal((await enviar(h, 'ADMIN').attach('comprovante', pdf, 'a.pdf')).status, 400);
    assert.equal((await enviar(h, 'PS')).status, 400, 'sem arquivo');
    const ok = await enviar(h, 'PS').attach('comprovante', pdf, 'laudo.pdf');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.statusVerificacao, 'PENDENTE');
    assert.equal(ok.body.papelSolicitado, 'PS');
    const [c] = await consulta("SELECT tipo, status FROM comprovantes c JOIN usuarios u ON u.id = c.usuario_id WHERE u.email = 'aluno@libras.dev'");
    assert.deepEqual(c, { tipo: 'LAUDO_MEDICO', status: 'PENDENTE' });
    const dup = await enviar(h, 'PS').attach('comprovante', pdf, 'laudo.pdf');
    assert.equal(dup.status, 409);
    assert.equal(dup.body.erro, 'Já existe um comprovante em análise.');
  });
});

const { api, prepararBanco, tokenDe, fechar } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

describe('midias', () => {
  let admin;
  before(async () => {
    await prepararBanco();
    admin = { Authorization: `Bearer ${await tokenDe('admin@libras.dev')}` };
  });
  after(fechar);

  const enviar = (buf, nome) => api().post('/api/midias').set(admin).attach('arquivo', buf, nome);

  it('RBAC', async () => {
    assert.equal((await api().post('/api/midias').attach('arquivo', Buffer.from('a'), 'a.mp4')).status, 401);
    for (const e of ['aluno', 'surda']) {
      const h = { Authorization: `Bearer ${await tokenDe(`${e}@libras.dev`)}` };
      assert.equal((await api().post('/api/midias').set(h).attach('arquivo', Buffer.from('a'), 'a.mp4')).status, 403);
    }
  });

  it('mp4 e png', async () => {
    const v = await enviar(Buffer.alloc(100), 'v.mp4');
    assert.equal(v.status, 201);
    assert.equal(v.body.tipo, 'VIDEO');
    assert.equal(v.body.tamanhoBytes, 100);
    assert.match(v.body.url, /^\/uploads\/.+\.mp4$/);
    assert.equal((await enviar(Buffer.alloc(10), 'i.png')).body.tipo, 'IMAGEM');
  });

  it('rejeita formato, tamanho e ausência de arquivo', async () => {
    assert.equal((await enviar(Buffer.alloc(10), 'a.exe')).status, 400);
    assert.equal((await enviar(Buffer.alloc(10), 'a.txt')).status, 400);
    assert.equal((await enviar(Buffer.alloc(10 * 1024 * 1024 + 1), 'v.mp4')).status, 400);
    assert.equal((await enviar(Buffer.alloc(6 * 1024 * 1024), 'i.png')).status, 400);
    assert.equal((await api().post('/api/midias').set(admin)).status, 400);
  });
});

const { api, prepararBanco, tokenDe, consulta, fechar } = require('./helpers');
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { seed } = require('../scripts/seed');

describe('base', () => {
  before(prepararBanco);
  after(fechar);

  it('rota inexistente devolve 404 com { erro }', async () => {
    const res = await api().get('/api/nao-existe');
    assert.equal(res.status, 404);
    assert.equal(typeof res.body.erro, 'string');
  });

  it('JSON mal formado devolve 400', async () => {
    const res = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{x');
    assert.equal(res.status, 400);
    assert.equal(res.body.erro, 'JSON inválido.');
  });

  it('serve as mídias do seed em /uploads', async () => {
    const res = await api().get('/uploads/seed/banco.mp4');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /video\/mp4/);
  });

  it('svg é servido com CSP sandbox', async () => {
    fs.writeFileSync(path.join(process.env.UPLOAD_DIR, 'teste.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    const res = await api().get('/uploads/teste.svg');
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-security-policy'], 'sandbox');
  });

  it('tokenDe gera token aceito pelo middleware', async () => {
    assert.ok(await tokenDe('admin@libras.dev'));
  });

  it('seed: 21 sinais, articulação do JSON, áudio, variantes e dois sentidos de Banco (D17 a D21)', async () => {
    const sinais = await consulta('SELECT palavra, sentido, status, descricao, localizacao_corporal FROM sinais ORDER BY id');
    assert.equal(sinais.length, 21);
    const porStatus = {};
    for (const s of sinais) porStatus[s.status] = (porStatus[s.status] || 0) + 1;
    assert.deepEqual(porStatus, { APROVADO: 18, EM_VALIDACAO: 2, REJEITADO: 1 });
    const minds = sinais.slice(0, 20);
    assert.ok(minds.every((s) => s.localizacao_corporal && /^Significado de .+\.\n\nComo é o sinal: Articulação de /.test(s.descricao)));
    assert.deepEqual(sinais.filter((s) => s.palavra === 'Banco').map((s) => s.sentido).sort(), ['assento', 'instituição financeira']);
    assert.equal(sinais[20].localizacao_corporal, null);
    const audios = await consulta(`SELECT url FROM midias WHERE tipo = 'AUDIO' AND papel = 'SINAL' AND sinal_id IS NOT NULL`);
    assert.equal(audios.length, 20);
    assert.ok(audios.every((a) => a.url.endsWith('.mp3')));
    const variantes = await consulta(`SELECT s.palavra, v.regiao_origem, v.descricao, m.url FROM variantes v
      JOIN sinais s ON s.id = v.sinal_id JOIN midias m ON m.variante_id = v.id AND m.tipo = 'VIDEO' AND m.papel = 'SINAL' ORDER BY s.palavra`);
    assert.deepEqual(variantes.map((v) => [v.palavra, v.regiao_origem, v.url]), [
      ['Amarelo', 'Sul', '/uploads/seed/amarelo-2.mp4'],
      ['Banheiro', 'Nordeste', '/uploads/seed/banheiro-2.mp4'],
      ['Sapo', 'Sudeste', '/uploads/seed/sapo-2.mp4'],
    ]);
    assert.ok(variantes.every((v) => v.descricao.startsWith('Dado de demonstração: a base MINDS-Libras não informa região.')));
  });

  it('seed falha com mensagem clara se faltar um arquivo, sem apagar o banco', async () => {
    for (const relativo of ['minds/vacina.mp4', 'narracao/sapo.mp3', 'minds/amarelo-2.mp4', 'exemplo/banco-assento.mp4', 'minds/descricoes.json']) {
      const arquivo = path.join(process.env.SEED_MEDIA_DIR, relativo);
      fs.renameSync(arquivo, arquivo + '.bak');
      try {
        await assert.rejects(seed(), (err) => {
          assert.ok(err.message.includes(relativo), err.message);
          assert.ok(err.message.includes(process.env.SEED_MEDIA_DIR));
          return true;
        });
      } finally {
        fs.renameSync(arquivo + '.bak', arquivo);
      }
    }
    assert.equal((await consulta('SELECT count(*)::int n FROM sinais'))[0].n, 21);
  });

  it('seed falha antes de mexer no banco se descricoes.json estiver incompleto', async () => {
    const arquivo = path.join(process.env.SEED_MEDIA_DIR, 'minds/descricoes.json');
    const original = fs.readFileSync(arquivo, 'utf8');
    const json = JSON.parse(original);
    delete json.sapo;
    fs.writeFileSync(arquivo, JSON.stringify(json));
    try {
      await assert.rejects(seed(), /sapo/);
      fs.writeFileSync(arquivo, '{ quebrado');
      await assert.rejects(seed(), /não é um JSON válido/);
      assert.equal((await consulta('SELECT count(*)::int n FROM sinais'))[0].n, 21);
    } finally {
      fs.writeFileSync(arquivo, original);
    }
  });
});

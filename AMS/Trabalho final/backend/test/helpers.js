// Carregue este arquivo ANTES de qualquer módulo de src/: ele aponta a configuração
// para o banco de teste e para uma pasta de uploads temporária.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Client } = require('pg');

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgres://libras:libras@localhost:5432/libras_test';
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'libras-uploads-'));
// Os testes não dependem das mídias reais do seed: ele lê arquivos de mentira desta pasta.
process.env.SEED_MEDIA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'libras-seed-media-'));

const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/db');
const { gerarToken } = require('../src/middleware/auth');
const { seed, ARQUIVOS_NECESSARIOS, CHAVES_MINDS } = require('../scripts/seed');

for (const relativo of ARQUIVOS_NECESSARIOS) {
  const destino = path.join(process.env.SEED_MEDIA_DIR, relativo);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, 'arquivo de teste');
}
fs.writeFileSync(path.join(process.env.SEED_MEDIA_DIR, 'minds/descricoes.json'), JSON.stringify(Object.fromEntries(
  CHAVES_MINDS.map((c) => [c, { significado: `Significado de ${c}.`, descricao: `Articulação de ${c}.`,
    localizacaoCorporal: `Local de ${c}`, possuiMovimentacao: true }]))));

async function criarBancoSeNaoExiste() {
  const url = new URL(process.env.DATABASE_URL);
  const nome = url.pathname.slice(1);
  url.pathname = '/postgres';
  const client = new Client({ connectionString: url.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [nome]);
    if (!rowCount) await client.query(`CREATE DATABASE "${nome.replace(/"/g, '""')}"`);
  } finally {
    await client.end();
  }
}

// Recria o banco de teste com o seed do contrato. Use em before() de cada arquivo.
async function prepararBanco() {
  await criarBancoSeNaoExiste();
  return seed(pool);
}

// Token JWT de um usuário do seed, sem depender da rota de login.
async function tokenDe(email) {
  const { rows } = await pool.query('SELECT id FROM usuarios WHERE email = $1', [email]);
  if (!rows[0]) throw new Error(`usuário ${email} não existe`);
  return gerarToken(rows[0]);
}

const api = () => request(app);
const consulta = async (sql, params) => (await pool.query(sql, params)).rows;
const fechar = () => pool.end();

module.exports = { app, api, pool, prepararBanco, tokenDe, consulta, fechar };

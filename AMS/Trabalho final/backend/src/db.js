const { Pool, types } = require('pg');
const config = require('./config');

// DATE como texto 'AAAA-MM-DD' (sem conversão de fuso).
types.setTypeParser(1082, (v) => v);

const pool = new Pool({ connectionString: config.databaseUrl });

// Executa fn(client) dentro de BEGIN/COMMIT; ROLLBACK em caso de erro.
async function transacao(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resultado = await fn(client);
    await client.query('COMMIT');
    return resultado;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, transacao };

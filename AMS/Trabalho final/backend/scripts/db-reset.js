const fs = require('node:fs');
const path = require('node:path');
const { pool } = require('../src/db');

// Apaga e recria todas as tabelas a partir de db/schema.sql.
async function resetar(db = pool) {
  await db.query(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
}

if (require.main === module) {
  resetar()
    .then(() => console.log('Schema recriado.'))
    .catch((err) => { console.error(err.message); process.exitCode = 1; })
    .finally(() => pool.end());
}

module.exports = { resetar };

const path = require('node:path');

module.exports = {
  porta: Number(process.env.PORT) || 3001,
  databaseUrl: process.env.DATABASE_URL || 'postgres://libras:libras@localhost:5432/libras',
  jwtSecret: process.env.JWT_SECRET || 'segredo-de-desenvolvimento-troque-em-producao',
  jwtExpira: process.env.JWT_EXPIRA || '8h',
  uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'),
};

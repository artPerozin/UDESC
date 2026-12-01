const fs = require('node:fs');
const express = require('express');
const multer = require('multer');
const config = require('./config');
const { ErroHttp } = require('./errors');

const app = express();
app.use(express.json());

app.use('/uploads', express.static(config.uploadDir, {
  // SVG enviado por usuário pode conter script: isola quando aberto direto no navegador.
  setHeaders: (res, caminho) => caminho.endsWith('.svg') && res.set('Content-Security-Policy', 'sandbox'),
}));

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/usuarios', require('./routes/usuarios.routes'));
app.use('/api/admin', require('./routes/admin.routes'));
app.use('/api/midias', require('./routes/midias.routes'));
app.use('/api/sinais', require('./routes/sinais.routes'));
app.use('/api/validacoes', require('./routes/validacoes.routes'));
app.use('/api/requisicoes', require('./routes/requisicoes.routes'));
app.use('/api/notificacoes', require('./routes/notificacoes.routes'));

app.use('/api', () => {
  throw new ErroHttp(404, 'Rota não encontrada.');
});

// Express 5 encaminha para cá os erros lançados (inclusive em funções async).
app.use((err, req, res, next) => {
  if (req.file) fs.unlink(req.file.path, () => {}); // não deixa arquivo órfão quando a requisição falha
  if (err instanceof ErroHttp) return res.status(err.status).json({ erro: err.message });
  if (err instanceof multer.MulterError) {
    const erro = err.code === 'LIMIT_FILE_SIZE' ? 'Arquivo maior que o limite permitido.' : 'Envio de arquivo inválido.';
    return res.status(400).json({ erro });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'JSON inválido.' });
  // invalid_text_representation, numeric_value_out_of_range, datetime: id ou data mal formados
  if (['22P02', '22003', '22007', '22008'].includes(err.code)) return res.status(400).json({ erro: 'Parâmetro inválido.' });
  if (err.code === '23505') return res.status(409).json({ erro: 'Registro duplicado.' });
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

module.exports = app;

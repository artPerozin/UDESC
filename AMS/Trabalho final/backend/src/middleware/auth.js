const jwt = require('jsonwebtoken');
const config = require('../config');
const { pool } = require('../db');
const { ErroHttp } = require('../errors');
const usuariosRepo = require('../repositories/usuarios.repository');

function gerarToken(usuario) {
  return jwt.sign({ sub: usuario.id }, config.jwtSecret, { expiresIn: config.jwtExpira });
}

// Exige Bearer válido e usuário ativo. Coloca o Usuario (camelCase) em req.usuario.
// O papel vem do banco, não do token, para refletir promoções e exclusões na hora.
async function autenticar(req, res, next) {
  const [esquema, token] = (req.headers.authorization || '').split(' ');
  if (esquema !== 'Bearer' || !token) throw new ErroHttp(401, 'Autenticação necessária.');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new ErroHttp(401, 'Token inválido ou expirado.');
  }
  const usuario = await usuariosRepo.buscarAtivoPorId(pool, payload.sub);
  if (!usuario) throw new ErroHttp(401, 'Usuário não encontrado ou removido.');
  req.usuario = usuario;
  next();
}

// Use depois de autenticar: router.post('/', autenticar, exigirPapel('ADMIN'), handler)
function exigirPapel(...papeis) {
  return (req, res, next) => {
    if (!papeis.includes(req.usuario.papel)) throw new ErroHttp(403, 'Seu perfil não tem permissão para esta ação.');
    next();
  };
}

module.exports = { gerarToken, autenticar, exigirPapel };

const crypto = require('node:crypto');
const { pool, transacao } = require('../db');
const { ErroHttp, validar } = require('../errors');
const { urlDoArquivo } = require('../middleware/upload');
const usuariosRepo = require('../repositories/usuarios.repository');
const comprovantesRepo = require('../repositories/comprovantes.repository');
const { validarNome, validarEmail, validarSenha } = require('./auth.service');

// shortcut: código 2FA em memória, perde-se ao reiniciar; mover para tabela se houver mais de uma instância
const codigos2fa = new Map(); // usuarioId -> { codigo, expira }
const VALIDADE_MS = 5 * 60 * 1000;

function gerarCodigo2fa(usuario) {
  const codigo = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  codigos2fa.set(usuario.id, { codigo, expira: Date.now() + VALIDADE_MS });
  return { codigoDemo: codigo };
}

async function atualizar(usuario, corpo) {
  const { nome, email, senha, codigo2fa } = corpo;
  validar(nome !== undefined || email !== undefined || senha !== undefined, 'Informe nome, email ou senha para atualizar.');
  const dados = {
    nome: nome !== undefined ? validarNome(nome) : undefined,
    email: email !== undefined ? validarEmail(email) : undefined,
    senhaHash: senha !== undefined ? await validarSenha(senha) : undefined,
  };
  const guardado = codigos2fa.get(usuario.id);
  validar(guardado && guardado.expira > Date.now() && typeof codigo2fa === 'string' && codigo2fa === guardado.codigo,
    'Código 2FA inválido ou expirado.');
  try {
    const atualizado = await usuariosRepo.atualizar(pool, usuario.id, dados);
    codigos2fa.delete(usuario.id);
    return atualizado;
  } catch (err) {
    if (err.code === '23505') throw new ErroHttp(409, 'E-mail já cadastrado.');
    throw err;
  }
}

const excluir = (usuario) => usuariosRepo.remover(pool, usuario.id);

const TIPO = { PS: 'LAUDO_MEDICO', PROF: 'DIPLOMA_OU_CERTIFICADO' };

async function enviarComprovante(usuario, papel, arquivo) {
  validar(['PS', 'PROF'].includes(papel), 'Papel deve ser PS ou PROF.');
  validar(arquivo, 'Envie o comprovante no campo "comprovante".');
  return transacao(async (client) => {
    // trava a linha para duas requisições simultâneas não criarem dois comprovantes pendentes
    if ((await usuariosRepo.travarStatusVerificacao(client, usuario.id)) === 'PENDENTE') throw new ErroHttp(409, 'Já existe um comprovante em análise.');
    await comprovantesRepo.inserir(client, { usuarioId: usuario.id, tipo: TIPO[papel], url: urlDoArquivo(arquivo) });
    return usuariosRepo.definirVerificacao(client, usuario.id, { papelSolicitado: papel, statusVerificacao: 'PENDENTE' });
  });
}

module.exports = { gerarCodigo2fa, atualizar, excluir, enviarComprovante };

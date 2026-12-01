const fs = require('node:fs');
const bcrypt = require('bcryptjs');
const { pool, transacao } = require('../db');
const { ErroHttp, validar } = require('../errors');
const { gerarToken } = require('../middleware/auth');
const { urlDoArquivo } = require('../middleware/upload');
const usuariosRepo = require('../repositories/usuarios.repository');
const comprovantesRepo = require('../repositories/comprovantes.repository');

const TIPO_COMPROVANTE = { PS: 'LAUDO_MEDICO', PROF: 'DIPLOMA_OU_CERTIFICADO' };

const texto = (v) => (typeof v === 'string' ? v : '');

function validarNome(nome) {
  nome = texto(nome).trim();
  validar(nome.length >= 1 && nome.length <= 120, 'Nome deve ter de 1 a 120 caracteres.');
  return nome;
}

function validarEmail(email) {
  email = texto(email).trim().toLowerCase();
  validar(/^[^\s@]+@[^\s@]+$/.test(email) && email.length <= 160, 'E-mail inválido.');
  return email;
}

async function validarSenha(senha) {
  validar(typeof senha === 'string' && senha.length >= 6, 'Senha deve ter no mínimo 6 caracteres.');
  return bcrypt.hash(senha, 10);
}

function validarDataNascimento(data) {
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(texto(data)) && new Date(data + 'T00:00:00Z').toISOString().slice(0, 10) === data;
  validar(ok, 'Data de nascimento inválida. Use AAAA-MM-DD.');
  validar(data <= new Date().toISOString().slice(0, 10), 'Data de nascimento não pode ser futura.');
  return data;
}

async function cadastrar(corpo, arquivo) {
  const nome = validarNome(corpo.nome);
  const email = validarEmail(corpo.email);
  const senhaHash = await validarSenha(corpo.senha);
  const dataNascimento = validarDataNascimento(corpo.dataNascimento);
  const papel = corpo.papel;
  validar(['AO', 'PS', 'PROF'].includes(papel), 'Papel deve ser AO, PS ou PROF.');
  const solicitado = papel !== 'AO';
  if (!solicitado && arquivo) fs.unlink(arquivo.path, () => {});
  validar(!solicitado || arquivo, 'Envie o comprovante no campo "comprovante".');

  try {
    const usuario = await transacao(async (client) => {
      const u = await usuariosRepo.inserir(client, {
        nome, email, senhaHash, dataNascimento,
        papelSolicitado: solicitado ? papel : null,
        statusVerificacao: solicitado ? 'PENDENTE' : 'NAO_APLICAVEL',
      });
      if (solicitado) await comprovantesRepo.inserir(client, { usuarioId: u.id, tipo: TIPO_COMPROVANTE[papel], url: urlDoArquivo(arquivo) });
      return u;
    });
    return { token: gerarToken(usuario), usuario };
  } catch (err) {
    if (err.code === '23505') throw new ErroHttp(409, 'E-mail já cadastrado.');
    throw err;
  }
}

async function login(corpo) {
  const { email, senha } = corpo;
  validar(typeof email === 'string' && email && typeof senha === 'string' && senha, 'Informe e-mail e senha.');
  const cred = await usuariosRepo.buscarCredencialPorEmail(pool, email.trim().toLowerCase());
  if (!cred || !(await bcrypt.compare(senha, cred.senhaHash))) throw new ErroHttp(401, 'E-mail ou senha inválidos.');
  const usuario = await usuariosRepo.buscarAtivoPorId(pool, cred.id);
  return { token: gerarToken(usuario), usuario };
}

module.exports = { cadastrar, login, validarNome, validarEmail, validarSenha };

const { pool, transacao } = require('../db');
const { ErroHttp, validar } = require('../errors');
const { notificar } = require('./notificacoes.service');
const usuariosRepo = require('../repositories/usuarios.repository');
const comprovantesRepo = require('../repositories/comprovantes.repository');

const STATUS = ['PENDENTE', 'APROVADO', 'REJEITADO'];

async function listar(status) {
  validar(!status || STATUS.includes(status), 'Status inválido.');
  return (await comprovantesRepo.listar(pool, status || null)).map(semUsuarioId);
}

function semUsuarioId({ usuarioId, ...cadastro }) {
  return cadastro;
}

async function decidir(admin, comprovanteId, aprovado) {
  validar(typeof aprovado === 'boolean', 'Campo "aprovado" deve ser verdadeiro ou falso.');
  return transacao(async (client) => {
    const c = await comprovantesRepo.buscarPorId(client, comprovanteId);
    if (!c) throw new ErroHttp(404, 'Comprovante não encontrado.');
    if (c.status !== 'PENDENTE') throw new ErroHttp(409, 'Comprovante já foi analisado.');
    const status = aprovado ? 'APROVADO' : 'REJEITADO';
    await comprovantesRepo.decidir(client, c.comprovanteId, status, admin.id);
    const usuario = await usuariosRepo.definirVerificacao(client, c.usuarioId, {
      papel: aprovado ? c.usuario.papelSolicitado : null, statusVerificacao: status,
    });
    await notificar(client, [c.usuarioId], aprovado
      ? { tipo: 'CADASTRO_APROVADO', mensagem: `Seu cadastro foi aprovado. Seu perfil agora é ${usuario.papel}.` }
      : { tipo: 'CADASTRO_REJEITADO', mensagem: 'Seu comprovante foi rejeitado. Você pode enviar outro na página de perfil.' });
    return { ...semUsuarioId(c), status, usuario };
  });
}

module.exports = { listar, decidir };

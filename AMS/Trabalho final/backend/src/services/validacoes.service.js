const { transacao, pool } = require('../db');
const { ErroHttp, validar } = require('../errors');
const sinaisRepo = require('../repositories/sinais.repository');
const repo = require('../repositories/validacoes.repository');
const { concluirAbertasPorExpressao } = require('../repositories/requisicoes.repository');
const { notificar } = require('./notificacoes.service');

const pendentes = (usuario) =>
  sinaisRepo.listar(pool, { status: 'EM_VALIDACAO', naoCriadoPor: usuario.id, ordemCriacao: true });

async function validarSinal(usuario, id, body) {
  const b = body || {};
  const criterios = ['formatoVideoOk', 'configMaoOk', 'clarezaOk'];
  for (const c of criterios) validar(typeof b[c] === 'boolean', `Campo "${c}" deve ser verdadeiro ou falso.`);
  const comentario = typeof b.comentario === 'string' && b.comentario.trim() ? b.comentario.trim() : null;
  const aprovado = criterios.every((c) => b[c]);

  return transacao(async (client) => {
    const sinal = await sinaisRepo.buscarBasico(client, id);
    if (!sinal) throw new ErroHttp(404, 'Sinal não encontrado.');
    if (sinal.criadoPor === usuario.id) throw new ErroHttp(403, 'Você não pode validar um sinal que criou.');
    if (sinal.status !== 'EM_VALIDACAO') throw new ErroHttp(409, 'O sinal não está em validação.');
    validar(aprovado || comentario, 'Informe um comentário ao reprovar o sinal.');

    await repo.inserir(client, id, usuario.id, { ...b, aprovado, comentario });
    await repo.definirStatus(client, id, aprovado ? 'APROVADO' : 'REJEITADO');
    if (aprovado) {
      for (const { id: requisicaoId, usuarioId } of await concluirAbertasPorExpressao(client, sinal.palavra, id)) {
        await notificar(client, [usuarioId], {
          tipo: 'SINAL_CRIADO', mensagem: `O sinal "${sinal.palavra}" que você requisitou foi publicado.`, sinalId: id, requisicaoId });
      }
    } else {
      await notificar(client, 'ADMINS', {
        tipo: 'SINAL_REPROVADO', mensagem: `O sinal "${sinal.palavra}" foi reprovado: ${comentario}`, sinalId: id });
    }
    return sinaisRepo.obter(client, id);
  });
}

module.exports = { pendentes, validarSinal };

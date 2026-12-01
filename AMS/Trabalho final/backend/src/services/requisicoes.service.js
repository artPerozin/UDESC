const { pool, transacao } = require('../db');
const { ErroHttp, validar } = require('../errors');
const repo = require('../repositories/requisicoes.repository');
const { notificar } = require('./notificacoes.service');

async function criar(usuario, { expressao, descricao } = {}) {
  validar(typeof expressao === 'string' && typeof descricao === 'string', 'Expressão e descrição são obrigatórias.');
  const e = expressao.trim();
  const d = descricao.trim();
  validar(e.length >= 1 && e.length <= 128, 'A expressão deve ter de 1 a 128 caracteres.');
  validar(d.length >= 1 && d.length <= 256, 'A descrição deve ter de 1 a 256 caracteres.');
  return repo.criar(pool, usuario.id, e, d);
}

const minhas = (usuario) => repo.listarDoUsuario(pool, usuario.id);

function listar(status) {
  validar(!status || ['ABERTA', 'CONCLUIDA', 'REJEITADA'].includes(status), 'Status inválido.');
  return repo.listar(pool, status || null);
}

async function decidir(id, { status, sinalId, resposta } = {}) {
  validar(['CONCLUIDA', 'REJEITADA'].includes(status), 'Status deve ser CONCLUIDA ou REJEITADA.');
  validar(resposta == null || typeof resposta === 'string', 'Resposta inválida.');
  const sinal = sinalId ?? null;
  if (sinal !== null) {
    validar(Number.isInteger(sinal) && await repo.sinalAtivoExiste(pool, sinal), 'Sinal informado não existe.');
  }
  return transacao(async (client) => {
    const atual = await repo.travar(client, id);
    if (!atual) throw new ErroHttp(404, 'Requisição não encontrada.');
    if (atual.status !== 'ABERTA') throw new ErroHttp(409, 'Requisição já foi decidida.');
    const r = await repo.decidir(client, id, status, sinal, resposta ?? null);
    const verbo = status === 'CONCLUIDA' ? 'concluída' : 'rejeitada';
    // Sem ponto final antes de ": resposta" para não ficar ".:".
    const mensagem = `Sua requisição "${r.expressao}" foi ${verbo}${resposta ? `: ${resposta}` : '.'}`;
    await notificar(client, [r.usuario.id], {
      tipo: status === 'CONCLUIDA' ? 'REQUISICAO_CONCLUIDA' : 'REQUISICAO_REJEITADA',
      mensagem,
      sinalId: sinal,
      requisicaoId: id,
    });
    return r;
  });
}

module.exports = { criar, minhas, listar, decidir };

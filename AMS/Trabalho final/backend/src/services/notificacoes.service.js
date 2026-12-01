const { pool } = require('../db');
const { ErroHttp } = require('../errors');
const repo = require('../repositories/notificacoes.repository');

// Função única de notificação usada por todos os módulos.
// db: pool ou client de transação. destinatarios: array de ids de usuário,
// 'ADMINS' ou 'NAO_ADMINS' (só usuários ativos). dados: { tipo, mensagem, sinalId?, requisicaoId? }
async function notificar(db, destinatarios, dados) {
  if (Array.isArray(destinatarios)) {
    if (destinatarios.length) await repo.inserirParaUsuarios(db, destinatarios, dados);
    return;
  }
  if (!['ADMINS', 'NAO_ADMINS'].includes(destinatarios)) throw new Error(`destinatarios inválido: ${destinatarios}`);
  await repo.inserirParaPapel(db, destinatarios === 'ADMINS', dados);
}

const listar = (usuario) => repo.listarDoUsuario(pool, usuario.id);

async function marcarLida(usuario, id) {
  const n = await repo.marcarLida(pool, id, usuario.id);
  if (!n) throw new ErroHttp(404, 'Notificação não encontrada.');
  return n;
}

const marcarTodasLidas = (usuario) => repo.marcarTodasLidas(pool, usuario.id);

module.exports = { notificar, listar, marcarLida, marcarTodasLidas };

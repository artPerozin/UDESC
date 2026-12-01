const { pool } = require('../db');
const { ErroHttp, validar } = require('../errors');
const repo = require('../repositories/avaliacoes.repository');
const sinais = require('./sinais.service');

async function votar(usuario, id, body) {
  const voto = body && body.voto;
  validar(voto === 'APROVO' || voto === 'DESAPROVO', 'Campo "voto" deve ser APROVO ou DESAPROVO.');
  const sinal = await sinais.obter(usuario, id); // 404 pela mesma regra de visibilidade do detalhe
  if (sinal.status !== 'APROVADO') throw new ErroHttp(409, 'Só sinais aprovados podem ser avaliados.');
  await repo.salvar(pool, sinal.id, usuario.id, voto);
  return repo.resumo(pool, sinal.id, usuario.id);
}

async function retirar(usuario, id) {
  const sinal = await sinais.obter(usuario, id);
  await repo.apagar(pool, sinal.id, usuario.id);
  return repo.resumo(pool, sinal.id, usuario.id);
}

module.exports = { votar, retirar };

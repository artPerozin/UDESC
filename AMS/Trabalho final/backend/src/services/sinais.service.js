const { transacao, pool } = require('../db');
const { ErroHttp, validar } = require('../errors');
const repo = require('../repositories/sinais.repository');
const avaliacoes = require('../repositories/avaliacoes.repository');
const { notificar } = require('./notificacoes.service');

const TIPOS = ['SUBSTANTIVO', 'VERBO', 'ADJETIVO', 'ADVERBIO', 'EXPRESSAO', 'OUTRO'];
const STATUS = ['EM_VALIDACAO', 'APROVADO', 'REJEITADO', 'REMOVIDO'];
const TIPOS_MIDIA = ['VIDEO', 'AUDIO', 'IMAGEM'];
const PAPEIS = ['SINAL', 'DESCRICAO', 'EXEMPLO', 'OBJETO', 'CONFIGURACAO_MAO', 'LOCALIZACAO_CORPORAL', 'ESCRITA_SINAIS'];

const texto = (v, campo, max) => {
  validar(typeof v === 'string' && v.trim() !== '', `Campo "${campo}" é obrigatório.`);
  validar(!max || v.trim().length <= max, `Campo "${campo}" deve ter no máximo ${max} caracteres.`);
  return v.trim();
};
// Texto opcional: ausente/null vira null.
const textoOpcional = (v, campo, max) => {
  if (v === undefined || v === null) return null;
  validar(typeof v === 'string' && (!max || v.length <= max), `Campo "${campo}" inválido.`);
  return v.trim() || null;
};
const booleano = (v, campo) => {
  validar(typeof v === 'boolean', `Campo "${campo}" deve ser verdadeiro ou falso.`);
  return v;
};

function validarMidias(midias, { exigirVideo = false } = {}) {
  if (midias === undefined || midias === null) midias = [];
  validar(Array.isArray(midias), 'Campo "midias" deve ser uma lista.');
  for (const m of midias) {
    validar(m && typeof m === 'object', 'Mídia inválida.');
    validar(TIPOS_MIDIA.includes(m.tipo), 'Tipo de mídia inválido.');
    validar(PAPEIS.includes(m.papel), 'Papel de mídia inválido.');
    validar(typeof m.url === 'string' && m.url.startsWith('/uploads/'), 'URL de mídia inválida.');
    validar(Number.isInteger(m.tamanhoBytes) && m.tamanhoBytes >= 0, 'Tamanho da mídia inválido.');
  }
  validar(!exigirVideo || midias.some((m) => m.tipo === 'VIDEO' && m.papel === 'SINAL'),
    'O sinal precisa de uma mídia de vídeo com papel SINAL.');
  return midias;
}

function validarExemplos(exemplos) {
  validar(Array.isArray(exemplos), 'Campo "exemplos" deve ser uma lista.');
  return exemplos.map((e) => {
    validar(e && typeof e === 'object', 'Exemplo inválido.');
    return { frase: texto(e.frase, 'frase'), midias: validarMidias(e.midias) };
  });
}

// parcial = true (PUT): só valida o que veio.
function validarCampos(b, parcial) {
  b = b || {};
  const regras = {
    palavra: (v) => texto(v, 'palavra', 128),
    traducaoIngles: (v) => texto(v, 'traducaoIngles', 128),
    tipo: (v) => { validar(TIPOS.includes(v), 'Campo "tipo" inválido.'); return v; },
    descricao: (v) => texto(v, 'descricao'),
    possuiMovimentacao: (v) => booleano(v, 'possuiMovimentacao'),
  };
  const d = {};
  for (const [k, f] of Object.entries(regras)) if (!parcial || b[k] !== undefined) d[k] = f(b[k]);
  if (!parcial || b.sentido !== undefined) d.sentido = textoOpcional(b.sentido, 'sentido', 128);
  if (!parcial || b.localizacaoCorporal !== undefined) d.localizacaoCorporal = textoOpcional(b.localizacaoCorporal, 'localizacaoCorporal');
  return d;
}

const filtroTexto = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

async function listar(usuario, query) {
  const f = { q: filtroTexto(query.q), tipo: filtroTexto(query.tipo), regiao: filtroTexto(query.regiao) };
  validar(!f.tipo || TIPOS.includes(f.tipo), 'Tipo inválido.');
  const status = filtroTexto(query.status);
  validar(!status || STATUS.includes(status), 'Status inválido.');
  if (usuario.papel !== 'ADMIN') f.status = 'APROVADO';
  else if (status) f.status = status;
  else f.excluirRemovido = true;
  return repo.listar(pool, f);
}

async function obter(usuario, id) {
  const sinal = await repo.obter(pool, id);
  const visiveis = { ADMIN: STATUS, PS: ['APROVADO', 'EM_VALIDACAO'], PROF: ['APROVADO', 'EM_VALIDACAO'], AO: ['APROVADO'] }[usuario.papel];
  if (!sinal || !visiveis.includes(sinal.status)) throw new ErroHttp(404, 'Sinal não encontrado.');
  sinal.avaliacao = await avaliacoes.resumo(pool, id, usuario.id);
  return sinal;
}

async function existente(client, id) {
  const basico = await repo.buscarBasico(client, id);
  if (!basico) throw new ErroHttp(404, 'Sinal não encontrado.');
  return basico;
}

async function gravarExemplos(client, sinalId, exemplos) {
  for (const e of exemplos) await repo.inserirMidias(client, e.midias, 'exemplo_id', await repo.inserirExemplo(client, sinalId, e.frase));
}

async function criar(usuario, body) {
  const d = validarCampos(body, false);
  const midias = validarMidias(body.midias, { exigirVideo: true });
  const exemplos = body.exemplos === undefined ? [] : validarExemplos(body.exemplos);
  return transacao(async (client) => {
    const id = await repo.inserirSinal(client, d, usuario.id);
    await repo.inserirMidias(client, midias, 'sinal_id', id);
    await gravarExemplos(client, id, exemplos);
    return repo.obter(client, id);
  });
}

async function atualizar(id, body) {
  const d = validarCampos(body, true);
  const midias = body.midias === undefined ? undefined : validarMidias(body.midias, { exigirVideo: true });
  const exemplos = body.exemplos === undefined ? undefined : validarExemplos(body.exemplos);
  return transacao(async (client) => {
    const atual = await existente(client, id);
    await repo.atualizarSinal(client, id, d, atual.status === 'REJEITADO' ? 'EM_VALIDACAO' : undefined);
    if (midias) {
      await repo.apagarMidiasDoSinal(client, id);
      await repo.inserirMidias(client, midias, 'sinal_id', id);
    }
    if (exemplos) {
      await repo.apagarExemplos(client, id);
      await gravarExemplos(client, id, exemplos);
    }
    if (atual.status === 'APROVADO') {
      await notificar(client, 'NAO_ADMINS', {
        tipo: 'SINAL_ATUALIZADO', mensagem: `O sinal "${d.palavra ?? atual.palavra}" foi atualizado.`, sinalId: id });
    }
    return repo.obter(client, id);
  });
}

async function excluir(id) {
  await transacao(async (client) => {
    const atual = await existente(client, id);
    await repo.atualizarSinal(client, id, {}, 'REMOVIDO');
    if (atual.status === 'APROVADO') {
      await notificar(client, 'NAO_ADMINS', {
        tipo: 'SINAL_EXCLUIDO', mensagem: `O sinal "${atual.palavra}" foi excluído.`, sinalId: id });
    }
  });
}

async function adicionarVariante(id, body) {
  body = body || {};
  const v = {
    descricao: texto(body.descricao, 'descricao'),
    regiaoOrigem: texto(body.regiaoOrigem, 'regiaoOrigem', 128),
    localizacaoCorporal: textoOpcional(body.localizacaoCorporal, 'localizacaoCorporal'),
    possuiMovimentacao: booleano(body.possuiMovimentacao, 'possuiMovimentacao'),
  };
  const midias = validarMidias(body.midias);
  return transacao(async (client) => {
    await existente(client, id);
    await repo.inserirMidias(client, midias, 'variante_id', await repo.inserirVariante(client, id, v));
    return repo.obter(client, id);
  });
}

async function adicionarExemplo(id, body) {
  const [exemplo] = validarExemplos([body || {}]);
  return transacao(async (client) => {
    await existente(client, id);
    await gravarExemplos(client, id, [exemplo]);
    return repo.obter(client, id);
  });
}

module.exports = { listar, obter, criar, atualizar, excluir, adicionarVariante, adicionarExemplo };

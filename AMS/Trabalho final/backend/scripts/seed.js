// Recria o schema e popula com os dados de exemplo do contrato (seções 3 e 4).
// Mídias lidas de db/seed-media/ e copiadas para uploads/seed/:
//   minds/<chave>.mp4 e minds/descricoes.json (D17, D18), narracao/<chave>.mp3 (D19),
//   minds/<chave>-2.mp4 das variantes (D20), exemplo/banco-assento.mp4 (D21).
// Os PDFs dos comprovantes são gerados aqui.
const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const config = require('../src/config');
const { pool } = require('../src/db');
const { resetar } = require('./db-reset');

const PASTA = path.join(config.uploadDir, 'seed');
// SEED_MEDIA_DIR só existe para os testes apontarem para arquivos de mentira.
const RAIZ = process.env.SEED_MEDIA_DIR || path.join(__dirname, '..', 'db', 'seed-media');

function salvar(nome, conteudo) {
  fs.writeFileSync(path.join(PASTA, nome), conteudo);
  return { url: `/uploads/seed/${nome}`, tamanhoBytes: Buffer.byteLength(conteudo) };
}

// Copia db/seed-media/<relativo> para uploads/seed/<nome do arquivo>.
const copiar = (relativo) => salvar(path.basename(relativo), fs.readFileSync(path.join(RAIZ, relativo)));

// PDF de uma página com uma linha de texto ASCII.
function pdf(texto) {
  const conteudo = `BT /F1 18 Tf 72 720 Td (${texto}) Tj ET`;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = objs.map((o, i) => {
    const pos = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return pos;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

const USUARIOS = [
  // chave, nome, email, nascimento, papel, papelSolicitado, statusVerificacao
  ['admin', 'Mariana Costa', 'admin@libras.dev', '1985-03-10', 'ADMIN', null, 'NAO_APLICAVEL'],
  ['admin2', 'Rafael Souza', 'admin2@libras.dev', '1990-07-22', 'ADMIN', null, 'NAO_APLICAVEL'],
  ['prof', 'Carla Mendes', 'prof@libras.dev', '1980-11-05', 'PROF', 'PROF', 'APROVADO'],
  ['surda', 'Daniela Ribeiro', 'surda@libras.dev', '1995-01-30', 'PS', 'PS', 'APROVADO'],
  ['aluno', 'Lucas Oliveira', 'aluno@libras.dev', '2002-06-15', 'AO', null, 'NAO_APLICAVEL'],
  ['pendente', 'Juliana Ferreira', 'pendente@libras.dev', '1998-09-12', 'AO', 'PROF', 'PENDENTE'],
];

// Os 20 sinais da MINDS-Libras. A chave é o nome dos arquivos (minds/<chave>.mp4, narracao/<chave>.mp3)
// e a entrada em minds/descricoes.json.
const SINAIS = [
  // chave, palavra, sentido, inglês, tipo, status, criador, validador
  ['acontecer', 'Acontecer', null, 'To happen', 'VERBO', 'APROVADO', 'admin', 'prof'],
  ['aluno', 'Aluno', null, 'Student', 'SUBSTANTIVO', 'APROVADO', 'admin2', 'surda'],
  ['amarelo', 'Amarelo', null, 'Yellow', 'ADJETIVO', 'APROVADO', 'admin', 'prof'],
  ['america', 'América', null, 'America', 'SUBSTANTIVO', 'APROVADO', 'admin2', 'admin'],
  ['aproveitar', 'Aproveitar', 'desfrutar', 'To enjoy', 'VERBO', 'APROVADO', 'admin', 'surda'],
  ['bala', 'Bala', 'doce', 'Candy', 'SUBSTANTIVO', 'APROVADO', 'admin2', 'prof'],
  ['banco', 'Banco', 'instituição financeira', 'Bank', 'SUBSTANTIVO', 'APROVADO', 'admin', 'surda'],
  ['banheiro', 'Banheiro', null, 'Bathroom', 'SUBSTANTIVO', 'APROVADO', 'admin2', 'prof'],
  ['barulho', 'Barulho', null, 'Noise', 'SUBSTANTIVO', 'REJEITADO', 'admin', 'prof'],
  ['cinco', 'Cinco', null, 'Five', 'OUTRO', 'APROVADO', 'admin2', 'surda'], // numeral: o enum não tem NUMERAL
  ['conhecer', 'Conhecer', null, 'To know', 'VERBO', 'APROVADO', 'admin', 'prof'],
  ['espelho', 'Espelho', null, 'Mirror', 'SUBSTANTIVO', 'APROVADO', 'admin2', 'admin'],
  ['esquina', 'Esquina', null, 'Corner', 'SUBSTANTIVO', 'EM_VALIDACAO', 'admin2', null],
  ['filho', 'Filho', null, 'Son', 'SUBSTANTIVO', 'APROVADO', 'admin', 'admin2'],
  ['maca', 'Maçã', 'fruta', 'Apple', 'SUBSTANTIVO', 'APROVADO', 'admin2', 'surda'],
  ['medo', 'Medo', null, 'Fear', 'SUBSTANTIVO', 'APROVADO', 'admin', 'prof'],
  ['ruim', 'Ruim', null, 'Bad', 'ADJETIVO', 'APROVADO', 'admin2', 'surda'],
  ['sapo', 'Sapo', null, 'Frog', 'SUBSTANTIVO', 'APROVADO', 'admin', 'prof'],
  ['vacina', 'Vacina', null, 'Vaccine', 'SUBSTANTIVO', 'EM_VALIDACAO', 'admin', null],
  ['vontade', 'Vontade', null, 'Will', 'SUBSTANTIVO', 'APROVADO', 'admin2', 'admin'],
];
const CHAVES_MINDS = SINAIS.map(([chave]) => chave);

// D21: segundo sentido de "Banco" (RNF-16). Não há gravação: o vídeo é um cartão de texto, sem áudio.
const BANCO_ASSENTO = {
  linha: ['banco-assento', 'Banco', 'assento', 'Bench', 'SUBSTANTIVO', 'APROVADO', 'admin2', 'prof'],
  descricao: 'Assento comprido, com ou sem encosto, para mais de uma pessoa.\n\n' +
    'Sinal de exemplo ainda sem gravação: o vídeo é um cartão de texto.',
  video: 'exemplo/banco-assento.mp4',
};

// D20: região de demonstração; o vídeo é a segunda gravação do mesmo sinal (minds/<chave>-2.mp4).
const VARIANTES = { amarelo: 'Sul', banheiro: 'Nordeste', sapo: 'Sudeste' };
const DESCRICAO_VARIANTE = 'Dado de demonstração: a base MINDS-Libras não informa região. ' +
  'Este vídeo é outra gravação do mesmo sinal, usada para mostrar o filtro por região.';

const ARQUIVOS_NECESSARIOS = [
  'minds/descricoes.json',
  ...CHAVES_MINDS.map((c) => `minds/${c}.mp4`),
  ...CHAVES_MINDS.map((c) => `narracao/${c}.mp3`),
  ...Object.keys(VARIANTES).map((c) => `minds/${c}-2.mp4`),
  BANCO_ASSENTO.video,
];
const COMENTARIO_REJEICAO = 'Não consegui confirmar a clareza do sinal só com este vídeo; peço outra gravação para comparar.';

// Confere arquivos e descricoes.json antes de tocar no banco; devolve as descrições.
function conferirArquivos() {
  const faltando = ARQUIVOS_NECESSARIOS.filter((rel) => !fs.existsSync(path.join(RAIZ, rel)));
  if (faltando.length) {
    throw new Error(`Seed interrompido: ${faltando.length} arquivo(s) não encontrado(s) em ${RAIZ}:\n  ` +
      `${faltando.join('\n  ')}\nColoque os arquivos nessa pasta e rode o seed de novo.`);
  }
  const arquivoJson = path.join(RAIZ, 'minds/descricoes.json');
  let descricoes;
  try {
    descricoes = JSON.parse(fs.readFileSync(arquivoJson, 'utf8'));
  } catch (err) {
    throw new Error(`Seed interrompido: ${arquivoJson} não é um JSON válido (${err.message}).`);
  }
  const invalidas = CHAVES_MINDS.filter((c) => {
    const d = descricoes[c];
    return !d || typeof d.significado !== 'string' || typeof d.descricao !== 'string'
      || !['string', 'object'].includes(typeof d.localizacaoCorporal) || typeof d.possuiMovimentacao !== 'boolean';
  });
  if (invalidas.length) {
    throw new Error(`Seed interrompido: em ${arquivoJson}, faltam entradas ou campos (significado, descricao, ` +
      `localizacaoCorporal, possuiMovimentacao) para: ${invalidas.join(', ')}.`);
  }
  return descricoes;
}

async function seed(db = pool) {
  const descricoes = conferirArquivos();
  await resetar(db);
  fs.rmSync(PASTA, { recursive: true, force: true });
  fs.mkdirSync(PASTA, { recursive: true });
  const um = async (sql, params) => (await db.query(sql, params)).rows[0];
  const midia = (tipo, arquivo, coluna, donoId) =>
    db.query(
      `INSERT INTO midias (tipo, papel, url, tamanho_bytes, ${coluna}) VALUES ($1, 'SINAL', $2, $3, $4)`,
      [tipo, arquivo.url, arquivo.tamanhoBytes, donoId],
    );
  const notificar = (usuario, tipo, mensagem, sinalId = null, requisicaoId = null, lida = false) =>
    db.query(
      `INSERT INTO notificacoes (usuario_id, tipo, mensagem, sinal_id, requisicao_id, lida) VALUES ($1, $2, $3, $4, $5, $6)`,
      [usuario, tipo, mensagem, sinalId, requisicaoId, lida],
    );

  const hash = await bcrypt.hash('senha123', 10);
  const u = {};
  for (const [chave, nome, email, nasc, papel, solicitado, status] of USUARIOS) {
    u[chave] = (await um(
      `INSERT INTO usuarios (nome, email, senha_hash, data_nascimento, papel, papel_solicitado, status_verificacao)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [nome, email, hash, nasc, papel, solicitado, status],
    )).id;
  }
  const nomeDe = (chave) => USUARIOS.find(([c]) => c === chave)[1];

  const comprovante = (usuario, tipo, status) =>
    db.query(
      `INSERT INTO comprovantes (usuario_id, tipo, url, status, analisado_por, analisado_em, data_envio)
       VALUES ($1, $2, $3, $4, $5, $6, now() - interval '3 days')`,
      [u[usuario], tipo, salvar(`comprovante-${usuario}.pdf`, pdf(`Comprovante de exemplo - ${nomeDe(usuario)}`)).url, status,
        status === 'PENDENTE' ? null : u.admin, status === 'PENDENTE' ? null : new Date()],
    );
  await comprovante('prof', 'DIPLOMA_OU_CERTIFICADO', 'APROVADO');
  await comprovante('surda', 'LAUDO_MEDICO', 'APROVADO');
  await comprovante('pendente', 'DIPLOMA_OU_CERTIFICADO', 'PENDENTE');

  // Descrição, localização e movimento dos 20 sinais da base vêm de minds/descricoes.json: foram escritos
  // observando quadros de cada vídeo, sem revisão de especialista em Libras (D18).
  const dadosDe = (chave) => {
    if (chave === 'banco-assento') {
      return { descricao: BANCO_ASSENTO.descricao, localizacaoCorporal: null, possuiMovimentacao: false, video: BANCO_ASSENTO.video, audio: null };
    }
    const d = descricoes[chave];
    return {
      descricao: `${d.significado}\n\nComo é o sinal: ${d.descricao}`,
      localizacaoCorporal: d.localizacaoCorporal,
      possuiMovimentacao: d.possuiMovimentacao,
      video: `minds/${chave}.mp4`,
      audio: `narracao/${chave}.mp3`,
    };
  };

  const s = {};
  for (const [i, [chave, palavra, sentido, ingles, tipo, status, criador, validador]] of [...SINAIS, BANCO_ASSENTO.linha].entries()) {
    const d = dadosDe(chave);
    const id = (s[chave] = (await um(
      `INSERT INTO sinais (palavra, sentido, traducao_ingles, tipo, descricao, localizacao_corporal,
         possui_movimentacao, status, criado_por, criado_em, atualizado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now() - make_interval(days => $10), now() - make_interval(days => $10))
       RETURNING id`,
      [palavra, sentido, ingles, tipo, d.descricao, d.localizacaoCorporal, d.possuiMovimentacao, status, u[criador], 40 - i],
    )).id);
    await midia('VIDEO', copiar(d.video), 'sinal_id', id);
    if (d.audio) await midia('AUDIO', copiar(d.audio), 'sinal_id', id); // D19
    if (validador) {
      const aprovado = status === 'APROVADO';
      await db.query(
        `INSERT INTO validacoes (sinal_id, validador_id, formato_video_ok, config_mao_ok, clareza_ok, aprovado, comentario, data)
         VALUES ($1, $2, true, true, $3, $3, $4, now() - make_interval(days => $5))`,
        [id, u[validador], aprovado, aprovado ? null : COMENTARIO_REJEICAO, 39 - i],
      );
    }
    if (VARIANTES[chave]) {
      const { id: varianteId } = await um(
        `INSERT INTO variantes (sinal_id, descricao, regiao_origem, localizacao_corporal, possui_movimentacao)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [id, DESCRICAO_VARIANTE, VARIANTES[chave], d.localizacaoCorporal, d.possuiMovimentacao],
      );
      await midia('VIDEO', copiar(`minds/${chave}-2.mp4`), 'variante_id', varianteId);
    }
  }

  // Exemplos de uso, sem mídia.
  for (const [chave, frase] of [
    ['aluno', 'O aluno chegou cedo à escola.'],
    ['banheiro', 'Onde fica o banheiro?'],
    ['medo', 'Meu filho tem medo do escuro.'],
    ['cinco', 'Comprei cinco maçãs na feira.'],
  ]) {
    await db.query('INSERT INTO exemplos (sinal_id, frase) VALUES ($1, $2)', [s[chave], frase]);
  }

  // Avaliações comunitárias (RF-23). O aluno fica sem voto em "banheiro" para demonstrar o voto.
  for (const [chave, usuario, voto] of [
    ['banheiro', 'prof', 'APROVO'], ['banheiro', 'surda', 'APROVO'], ['banheiro', 'admin', 'DESAPROVO'],
    ['medo', 'aluno', 'APROVO'], ['medo', 'surda', 'DESAPROVO'],
    ['cinco', 'prof', 'APROVO'],
  ]) {
    await db.query('INSERT INTO avaliacoes (sinal_id, usuario_id, voto) VALUES ($1, $2, $3)', [s[chave], u[usuario], voto]);
  }

  // Requisições: as duas ABERTA batem com os sinais EM_VALIDACAO (aprovar um deles demonstra o D8).
  const requisicao = async (usuario, expressao, descricao, status, sinal = null, resposta = null) =>
    (await um(
      `INSERT INTO requisicoes (usuario_id, expressao, descricao, status, sinal_id, resposta, data_requisicao, data_conclusao)
       VALUES ($1, $2, $3, $4, $5, $6, now() - interval '10 days', CASE WHEN $4 = 'ABERTA' THEN NULL ELSE now() - interval '2 days' END)
       RETURNING id`,
      [u[usuario], expressao, descricao, status, sinal, resposta],
    )).id;
  await requisicao('aluno', 'Vacina', 'Preciso do sinal para conversar sobre a campanha de vacinação.', 'ABERTA');
  await requisicao('surda', 'Esquina', 'Sinal para explicar endereços, como "vire na próxima esquina".', 'ABERTA');
  const reqFilho = await requisicao('prof', 'Filho', 'Sinal para a aula sobre membros da família.', 'CONCLUIDA', s.filho);
  const respostaAmarelo = 'O sinal de amarelo já está no dicionário.';
  const reqAmarelo = await requisicao('aluno', 'Amarelo', 'Sinal da cor amarela.', 'REJEITADA', null, respostaAmarelo);

  // Notificações coerentes com os dados acima.
  await notificar(u.prof, 'CADASTRO_APROVADO', 'Seu cadastro foi aprovado. Seu perfil agora é PROF.', null, null, true);
  await notificar(u.surda, 'CADASTRO_APROVADO', 'Seu cadastro foi aprovado. Seu perfil agora é PS.', null, null, true);
  await notificar(u.prof, 'SINAL_CRIADO', 'O sinal "Filho" que você requisitou foi publicado.', s.filho, reqFilho);
  await notificar(u.aluno, 'REQUISICAO_REJEITADA', `Sua requisição "Amarelo" foi rejeitada: ${respostaAmarelo}`, null, reqAmarelo);
  for (const admin of [u.admin, u.admin2]) {
    await notificar(admin, 'SINAL_REPROVADO', `O sinal "Barulho" foi reprovado: ${COMENTARIO_REJEICAO}`, s.barulho);
  }
  await db.query(`UPDATE sinais SET atualizado_em = now() - interval '1 day' WHERE id = $1`, [s.banco]);
  for (const usuario of [u.prof, u.surda, u.aluno, u.pendente]) {
    await notificar(usuario, 'SINAL_ATUALIZADO', 'O sinal "Banco" foi atualizado.', s.banco);
  }
  return { usuarios: u, sinais: s };
}

if (require.main === module) {
  seed()
    .then(() => console.log(`Seed concluído. Mídias em ${PASTA}`))
    .catch((err) => { console.error(err.message); process.exitCode = 1; })
    .finally(() => pool.end());
}

module.exports = { seed, ARQUIVOS_NECESSARIOS, CHAVES_MINDS };

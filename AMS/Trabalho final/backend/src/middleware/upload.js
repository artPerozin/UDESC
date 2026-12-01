const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const config = require('../config');
const { ErroHttp } = require('../errors');

const MB = 1024 * 1024;

// Extensão -> [tipo da mídia, tamanho máximo]
const MIDIA = {
  '.mp4': ['VIDEO', 10 * MB], '.webm': ['VIDEO', 10 * MB],
  '.mp3': ['AUDIO', 5 * MB], '.wav': ['AUDIO', 5 * MB], '.ogg': ['AUDIO', 5 * MB],
  '.png': ['IMAGEM', 5 * MB], '.jpg': ['IMAGEM', 5 * MB], '.jpeg': ['IMAGEM', 5 * MB],
  '.webp': ['IMAGEM', 5 * MB], '.svg': ['IMAGEM', 5 * MB],
};
const COMPROVANTE = ['.pdf', '.png', '.jpg', '.jpeg'];

fs.mkdirSync(config.uploadDir, { recursive: true });

const ext = (file) => path.extname(file.originalname).toLowerCase();

function criar(extensoesPermitidas, maxBytes, mensagemTipo) {
  return multer({
    storage: multer.diskStorage({
      destination: config.uploadDir,
      // Nome aleatório: não confia no nome enviado e não é adivinhável.
      filename: (req, file, cb) => cb(null, crypto.randomUUID() + ext(file)),
    }),
    limits: { fileSize: maxBytes, files: 1 },
    fileFilter: (req, file, cb) =>
      extensoesPermitidas.includes(ext(file)) ? cb(null, true) : cb(new ErroHttp(400, mensagemTipo)),
  });
}

// Campo 'comprovante': PDF, PNG ou JPG até 5 MB. Opcional aqui; o serviço decide se é obrigatório.
const uploadComprovante = criar(COMPROVANTE, 5 * MB, 'Comprovante deve ser PDF, PNG ou JPG.').single('comprovante');

// Campo 'arquivo': vídeo até 10 MB, áudio e imagem até 5 MB. Preenche req.file.tipo e req.file.url.
const uploadMidia = [
  criar(Object.keys(MIDIA), 10 * MB, 'Formato não suportado. Use mp4, webm, mp3, wav, ogg, png, jpg, webp ou svg.').single('arquivo'),
  (req, res, next) => {
    if (!req.file) throw new ErroHttp(400, 'Envie o arquivo no campo "arquivo".');
    const [tipo, max] = MIDIA[ext(req.file)];
    if (req.file.size > max) throw new ErroHttp(400, `Arquivo maior que o limite de ${max / MB} MB para ${tipo.toLowerCase()}.`);
    req.file.tipo = tipo;
    next();
  },
];

// URL pública de um arquivo salvo pelo multer.
const urlDoArquivo = (file) => '/uploads/' + file.filename;

module.exports = { uploadComprovante, uploadMidia, urlDoArquivo, MB };

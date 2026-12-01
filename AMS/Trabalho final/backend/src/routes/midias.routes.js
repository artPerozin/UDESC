const express = require('express');
const { autenticar, exigirPapel } = require('../middleware/auth');
const { uploadMidia, urlDoArquivo } = require('../middleware/upload');

const router = express.Router();

// Não grava no banco: a mídia só vira linha quando é usada num sinal, variante ou exemplo.
router.post('/', autenticar, exigirPapel('ADMIN'), ...uploadMidia, (req, res) =>
  res.status(201).json({ url: urlDoArquivo(req.file), tipo: req.file.tipo, tamanhoBytes: req.file.size }));

module.exports = router;

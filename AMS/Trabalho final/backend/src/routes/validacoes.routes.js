const express = require('express');
const { autenticar, exigirPapel } = require('../middleware/auth');
const validacoes = require('../services/validacoes.service');

const router = express.Router();

router.get('/pendentes', autenticar, exigirPapel('ADMIN', 'PS', 'PROF'), async (req, res) =>
  res.json(await validacoes.pendentes(req.usuario)));

module.exports = router;

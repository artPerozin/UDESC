const express = require('express');
const { autenticar } = require('../middleware/auth');
const { uploadComprovante } = require('../middleware/upload');
const servico = require('../services/auth.service');

const router = express.Router();

// AO não precisa de arquivo: o serviço apaga o que vier
router.post('/cadastro', uploadComprovante, async (req, res) => {
  const r = await servico.cadastrar(req.body ?? {}, req.file);
  res.status(201).json(r);
});
router.post('/login', async (req, res) => res.json(await servico.login(req.body ?? {})));
router.get('/eu', autenticar, (req, res) => res.json(req.usuario));

module.exports = router;

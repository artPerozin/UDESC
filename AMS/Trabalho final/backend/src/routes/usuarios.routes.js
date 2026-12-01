const express = require('express');
const { autenticar, exigirPapel } = require('../middleware/auth');
const { uploadComprovante } = require('../middleware/upload');
const servico = require('../services/usuarios.service');

const router = express.Router();

router.post('/eu/2fa', autenticar, (req, res) => res.json(servico.gerarCodigo2fa(req.usuario)));
router.put('/eu', autenticar, async (req, res) => res.json(await servico.atualizar(req.usuario, req.body ?? {})));
router.delete('/eu', autenticar, async (req, res) => {
  await servico.excluir(req.usuario);
  res.status(204).end();
});
router.post('/eu/comprovante', autenticar, exigirPapel('AO'), uploadComprovante, async (req, res) =>
  res.json(await servico.enviarComprovante(req.usuario, req.body?.papel, req.file)));

module.exports = router;

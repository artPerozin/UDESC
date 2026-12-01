const express = require('express');
const { autenticar } = require('../middleware/auth');
const servico = require('../services/notificacoes.service');

const router = express.Router();

router.get('/', autenticar, async (req, res) => res.json(await servico.listar(req.usuario)));
router.post('/lidas', autenticar, async (req, res) => {
  await servico.marcarTodasLidas(req.usuario);
  res.status(204).end();
});
router.post('/:id/lida', autenticar, async (req, res) => res.json(await servico.marcarLida(req.usuario, req.params.id)));

module.exports = router;

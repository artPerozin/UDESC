const express = require('express');
const { autenticar, exigirPapel } = require('../middleware/auth');
const servico = require('../services/cadastros.service');

const router = express.Router();
router.use(autenticar, exigirPapel('ADMIN'));

router.get('/cadastros', async (req, res) => res.json(await servico.listar(req.query.status)));
router.post('/cadastros/:comprovanteId/decisao', async (req, res) =>
  res.json(await servico.decidir(req.usuario, req.params.comprovanteId, req.body?.aprovado)));

module.exports = router;

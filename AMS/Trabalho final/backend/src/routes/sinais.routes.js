const express = require('express');
const { autenticar, exigirPapel } = require('../middleware/auth');
const sinais = require('../services/sinais.service');
const validacoes = require('../services/validacoes.service');

const router = express.Router();
const admin = [autenticar, exigirPapel('ADMIN')];

router.get('/', autenticar, async (req, res) => res.json(await sinais.listar(req.usuario, req.query)));
router.get('/:id', autenticar, async (req, res) => res.json(await sinais.obter(req.usuario, req.params.id)));
router.post('/', ...admin, async (req, res) => res.status(201).json(await sinais.criar(req.usuario, req.body)));
router.put('/:id', ...admin, async (req, res) => res.json(await sinais.atualizar(req.params.id, req.body)));
router.delete('/:id', ...admin, async (req, res) => {
  await sinais.excluir(req.params.id);
  res.status(204).end();
});
router.post('/:id/variantes', ...admin, async (req, res) =>
  res.status(201).json(await sinais.adicionarVariante(req.params.id, req.body)));
router.post('/:id/exemplos', ...admin, async (req, res) =>
  res.status(201).json(await sinais.adicionarExemplo(req.params.id, req.body)));
router.post('/:id/validacoes', autenticar, exigirPapel('ADMIN', 'PS', 'PROF'), async (req, res) =>
  res.status(201).json(await validacoes.validarSinal(req.usuario, req.params.id, req.body)));

module.exports = router;

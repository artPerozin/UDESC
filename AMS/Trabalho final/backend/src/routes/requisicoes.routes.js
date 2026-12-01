const express = require('express');
const { autenticar, exigirPapel } = require('../middleware/auth');
const servico = require('../services/requisicoes.service');

const router = express.Router();
const solicitante = [autenticar, exigirPapel('AO', 'PS', 'PROF')];
const admin = [autenticar, exigirPapel('ADMIN')];

router.post('/', ...solicitante, async (req, res) => res.status(201).json(await servico.criar(req.usuario, req.body)));
router.get('/minhas', ...solicitante, async (req, res) => res.json(await servico.minhas(req.usuario)));
router.get('/', ...admin, async (req, res) => res.json(await servico.listar(req.query.status)));
router.post('/:id/decisao', ...admin, async (req, res) => res.json(await servico.decidir(req.params.id, req.body)));

module.exports = router;

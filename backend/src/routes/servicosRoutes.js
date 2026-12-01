const router = require('express').Router();
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/servicos — lista pública dos serviços ativos
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [rows] = await pool.execute('SELECT id, nome, descricao, duracao_minutos FROM servicos WHERE ativo = TRUE ORDER BY id');
    res.json({ servicos: rows });
  })
);

module.exports = router;
const router = require('express').Router();
const c = require('../controllers/adminController');
const { requireAuth, requireRole } = require('../middlewares/auth');

// Toda rota /api/admin exige login + perfil admin (ou técnico).
router.use(requireAuth, requireRole('admin', 'tecnico'));

router.get('/ping', (req, res) => res.json({ mensagem: `Acesso administrativo liberado para ${req.user.nome}.` }));

// Clientes (somente admin pode ativar/desativar contas)
router.get('/clientes', c.listarClientes);
router.get('/clientes/:id/historico', c.historicoCliente);
router.patch('/clientes/:id/ativo', requireRole('admin'), c.alternarAtivoCliente);

// Relatórios e indicadores reais
router.get('/relatorios', c.relatorios);

module.exports = router;

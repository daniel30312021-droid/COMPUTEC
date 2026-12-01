const router = require('express').Router();
const c = require('../controllers/agendamentoController');
const { requireAuth, requireRole } = require('../middlewares/auth');

router.use(requireAuth);

router.get('/dias', c.dias);
router.get('/horarios', c.horarios);
router.get('/meus', c.meus);
router.post('/', c.criar);
router.post('/:id/cancelamento', c.solicitarCancelamento);
router.post('/:id/alteracao', c.solicitarAlteracao);

router.get('/admin/todos', requireRole('admin', 'tecnico'), c.listarTodos);
router.patch('/admin/:id/status', requireRole('admin', 'tecnico'), c.atualizarStatus);
router.patch('/admin/:id/remarcar', requireRole('admin', 'tecnico'), c.remarcar);

module.exports = router;

const router = require('express').Router();
const c = require('../controllers/solicitacaoController');
const { requireAuth, requireRole } = require('../middlewares/auth');

router.post('/', requireAuth, c.criar);
router.get('/minhas', requireAuth, c.minhas);

router.get('/admin/todas', requireAuth, requireRole('admin', 'tecnico'), c.listarTodas);
router.patch('/admin/:id/responder', requireAuth, requireRole('admin', 'tecnico'), c.responder);

module.exports = router;

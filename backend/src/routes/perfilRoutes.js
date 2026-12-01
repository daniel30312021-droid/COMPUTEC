const router = require('express').Router();
const c = require('../controllers/perfilController');
const { requireAuth } = require('../middlewares/auth');

router.use(requireAuth);
router.get('/', c.obter);
router.put('/', c.atualizar);
router.put('/senha', c.alterarSenha);

module.exports = router;
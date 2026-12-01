const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/authController');
const { requireAuth } = require('../middlewares/auth');

const limitador = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { erro: 'Muitas tentativas. Aguarde alguns minutos.' },
});

router.post('/register', limitador, c.register);
router.post('/login', limitador, c.login);
router.post('/logout', c.logout);
router.get('/me', requireAuth, c.me);
router.post('/forgot-password', limitador, c.forgotPassword);
router.post('/reset-password', limitador, c.resetPassword);

module.exports = router;
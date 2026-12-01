const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { consultarProtocolo } = require('../controllers/solicitacaoController');

const limitador = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { erro: 'Muitas consultas. Aguarde alguns minutos.' },
});

router.get('/:codigo', limitador, consultarProtocolo);

module.exports = router;
const { ZodError } = require('zod');
const AppError = require('../utils/AppError');

function notFound(req, res) {
  res.status(404).json({ erro: 'Rota não encontrada.' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    const campos = {};
    for (const i of err.issues) campos[i.path.join('.') || 'geral'] = i.message;
    return res.status(400).json({ erro: 'Dados inválidos.', campos });
  }
  if (err instanceof AppError) return res.status(err.status).json({ erro: err.message });
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ erro: 'Registro já existente.' });

  console.error('[erro]', err);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
}

module.exports = { notFound, errorHandler };
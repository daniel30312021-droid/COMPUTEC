const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { JWT_SECRET } = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Exige login. Recarrega o usuário no banco a cada requisição:
// perfil e status "ativo" são sempre verificados no back-end.
const requireAuth = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.computec_token;
  if (!token) throw new AppError('Faça login para continuar.', 401);

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    throw new AppError('Sessão inválida ou expirada.', 401);
  }

  const [rows] = await pool.execute(
    `SELECT u.id, u.nome, u.email, u.telefone, u.avatar_url, u.ativo, p.nome AS perfil
       FROM usuarios u JOIN perfis p ON p.id = u.perfil_id WHERE u.id = ?`,
    [payload.sub]
  );
  const user = rows[0];
  if (!user || !user.ativo) throw new AppError('Conta indisponível.', 401);

  req.user = user;
  next();
});

// Exige um dos perfis informados. Ex.: requireRole('admin', 'tecnico')
const requireRole = (...perfis) => (req, res, next) => {
  if (!req.user || !perfis.includes(req.user.perfil)) {
    return next(new AppError('Você não tem permissão para acessar este recurso.', 403));
  }
  next();
};

module.exports = { requireAuth, requireRole };
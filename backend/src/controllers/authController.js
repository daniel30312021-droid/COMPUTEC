const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const pool = require('../config/db');
const { JWT_SECRET, JWT_EXPIRES_IN, IS_PROD, FRONTEND_URL } = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { enviarEmail } = require('../services/mailer');

const COOKIE = 'computec_token';
const cookieOpts = {
  httpOnly: true,
  sameSite: IS_PROD ? 'none' : 'lax',
  secure: IS_PROD,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const senhaSchema = z
  .string()
  .min(8, 'A senha deve ter pelo menos 8 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.')
  .regex(/[A-Za-z]/, 'A senha deve conter ao menos uma letra.')
  .regex(/\d/, 'A senha deve conter ao menos um número.');

const emailSchema = z.string().trim().toLowerCase().email('E-mail inválido.').max(160);

const registerSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome completo.').max(120),
  email: emailSchema,
  senha: senhaSchema,
});
const loginSchema = z.object({ email: emailSchema, senha: z.string().min(1, 'Informe a senha.') });
const forgotSchema = z.object({ email: emailSchema });
const resetSchema = z.object({ token: z.string().length(64), senha: senhaSchema });

const assinar = (id) => jwt.sign({ sub: id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const publico = (u) => ({ id: u.id, nome: u.nome, email: u.email, perfil: u.perfil });

// POST /api/auth/register — sempre cria perfil "cliente"; admin nunca nasce aqui.
const register = asyncHandler(async (req, res) => {
  const { nome, email, senha } = registerSchema.parse(req.body);
  const hash = await bcrypt.hash(senha, 12);

  let insertId;
  try {
    const [r] = await pool.execute(
      `INSERT INTO usuarios (perfil_id, nome, email, senha_hash)
       VALUES ((SELECT id FROM perfis WHERE nome = 'cliente'), ?, ?, ?)`,
      [nome, email, hash]
    );
    insertId = r.insertId;
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new AppError('Este e-mail já está cadastrado.', 409);
    throw e;
  }

  res.cookie(COOKIE, assinar(insertId), cookieOpts);
  res.status(201).json({ mensagem: 'Conta criada com sucesso!', usuario: { id: insertId, nome, email, perfil: 'cliente' } });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, senha } = loginSchema.parse(req.body);
  const [rows] = await pool.execute(
    `SELECT u.id, u.nome, u.email, u.senha_hash, u.ativo, p.nome AS perfil
       FROM usuarios u JOIN perfis p ON p.id = u.perfil_id WHERE u.email = ?`,
    [email]
  );
  const u = rows[0];
  const ok = u ? await bcrypt.compare(senha, u.senha_hash) : false;
  if (!u || !ok || !u.ativo) throw new AppError('E-mail ou senha incorretos.', 401);

  res.cookie(COOKIE, assinar(u.id), cookieOpts);
  res.json({ mensagem: 'Login realizado com sucesso.', usuario: publico(u) });
});

// POST /api/auth/logout
const logout = (req, res) => {
  res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
  res.json({ mensagem: 'Sessão encerrada.' });
};

// GET /api/auth/me
const me = (req, res) => res.json({ usuario: publico(req.user) });

// POST /api/auth/forgot-password — resposta idêntica exista o e-mail ou não
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = forgotSchema.parse(req.body);
  const [rows] = await pool.execute('SELECT id FROM usuarios WHERE email = ? AND ativo = TRUE', [email]);

  if (rows[0]) {
    const token = crypto.randomBytes(32).toString('hex');
    await pool.execute(
      `UPDATE usuarios SET token_recuperacao_hash = ?, token_recuperacao_expira = DATE_ADD(NOW(), INTERVAL 1 HOUR)
       WHERE id = ?`,
      [sha256(token), rows[0].id]
    );
    await enviarEmail({
      para: email,
      assunto: 'COMPUTEC — Recuperação de senha',
      texto: `Para criar uma nova senha, acesse (válido por 1 hora):\n${FRONTEND_URL}/redefinir-senha?token=${token}\n\nSe não foi você, ignore este e-mail.`,
    });
  }
  res.json({ mensagem: 'Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação.' });
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { token, senha } = resetSchema.parse(req.body);
  const hash = await bcrypt.hash(senha, 12);
  const [r] = await pool.execute(
    `UPDATE usuarios SET senha_hash = ?, token_recuperacao_hash = NULL, token_recuperacao_expira = NULL
      WHERE token_recuperacao_hash = ? AND token_recuperacao_expira > NOW()`,
    [hash, sha256(token)]
  );
  if (r.affectedRows === 0) throw new AppError('Link inválido ou expirado.', 400);
  res.json({ mensagem: 'Senha redefinida com sucesso. Faça login.' });
});

module.exports = { register, login, logout, me, forgotPassword, resetPassword };
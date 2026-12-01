const bcrypt = require('bcryptjs');
const { z } = require('zod');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const senhaSchema = z
  .string()
  .min(8, 'A senha deve ter pelo menos 8 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.')
  .regex(/[A-Za-z]/, 'A senha deve conter ao menos uma letra.')
  .regex(/\d/, 'A senha deve conter ao menos um número.');

const dadosSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome completo.').max(120),
  telefone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => v === '' || (v.length >= 10 && v.length <= 13), 'Telefone inválido.'),
});

const dto = (u) => ({ id: u.id, nome: u.nome, email: u.email, telefone: u.telefone || '', perfil: u.perfil });

// GET /api/perfil
const obter = (req, res) => res.json({ usuario: dto(req.user) });

// PUT /api/perfil
const atualizar = asyncHandler(async (req, res) => {
  const { nome, telefone } = dadosSchema.parse(req.body);
  await pool.execute('UPDATE usuarios SET nome = ?, telefone = ? WHERE id = ?', [nome, telefone || null, req.user.id]);
  res.json({ mensagem: 'Dados atualizados.', usuario: dto({ ...req.user, nome, telefone }) });
});

// PUT /api/perfil/senha
const alterarSenha = asyncHandler(async (req, res) => {
  const { senha_atual, senha_nova } = z
    .object({ senha_atual: z.string().min(1, 'Informe a senha atual.'), senha_nova: senhaSchema })
    .parse(req.body);

  const [rows] = await pool.execute('SELECT senha_hash FROM usuarios WHERE id = ?', [req.user.id]);
  const ok = rows[0] ? await bcrypt.compare(senha_atual, rows[0].senha_hash) : false;
  if (!ok) throw new AppError('Senha atual incorreta.', 400);

  await pool.execute('UPDATE usuarios SET senha_hash = ? WHERE id = ?', [await bcrypt.hash(senha_nova, 12), req.user.id]);
  res.json({ mensagem: 'Senha alterada com sucesso.' });
});

module.exports = { obter, atualizar, alterarSenha };
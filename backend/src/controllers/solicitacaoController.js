const { z } = require('zod');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { gerarProtocolo } = require('../services/protocolo');

const telefone = z
  .string()
  .trim()
  .transform((v) => v.replace(/\D/g, ''))
  .refine((v) => v.length >= 10 && v.length <= 13, 'Telefone inválido.');

const criarSchema = z.object({
  nome_cliente: z.string().trim().min(3, 'Informe o nome completo.').max(120),
  email: z.string().trim().toLowerCase().email('E-mail inválido.').max(160).optional().or(z.literal('')),
  telefone,
  tipo_equipamento: z.enum(['notebook', 'desktop', 'outros'], { message: 'Escolha o tipo de equipamento.' }),
  servico_id: z.coerce.number({ message: 'Escolha o serviço.' }).int().positive('Escolha o serviço.'),
  descricao: z.string().trim().min(10, 'Descreva o problema com mais detalhes.').max(2000),
});

const criar = asyncHandler(async (req, res) => {
  const d = criarSchema.parse(req.body);
  const [sv] = await pool.execute('SELECT id FROM servicos WHERE id = ? AND ativo = TRUE', [d.servico_id]);
  if (!sv) throw new AppError('Serviço inválido.', 400);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let id;
    let protocolo;
    for (let i = 0; i < 5 && !id; i++) {
      protocolo = gerarProtocolo('ATD');
      try {
        const [r] = await conn.execute(
          `INSERT INTO solicitacoes (protocolo, usuario_id, servico_id, nome_cliente, email, telefone, tipo_equipamento, descricao, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendente')`,
          [protocolo, req.user.id, d.servico_id, d.nome_cliente, d.email || req.user.email, d.telefone, d.tipo_equipamento, d.descricao]
        );
        id = r.insertId;
      } catch (e) {
        if (e.code === 'ER_DUP_ENTRY') continue;
        throw e;
      }
    }
    if (!id) throw new Error('Não foi possível gerar o protocolo.');
    await conn.execute(
      `INSERT INTO historico_solicitacoes (solicitacao_id, alterado_por, status_anterior, status_novo, observacao)
       VALUES (?, ?, NULL, 'pendente', 'Solicitação criada pelo cliente')`,
      [id, req.user.id]
    );
    await conn.commit();
    res.status(201).json({ mensagem: 'Solicitação registrada com sucesso!', protocolo, status: 'pendente' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

const minhas = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT s.protocolo, s.status, s.tipo_equipamento, s.descricao, s.criado_em, sv.nome AS servico
       FROM solicitacoes s JOIN servicos sv ON sv.id = s.servico_id
      WHERE s.usuario_id = ? ORDER BY s.id DESC`,
    [req.user.id]
  );
  res.json({ solicitacoes: rows });
});

const consultarProtocolo = asyncHandler(async (req, res) => {
  const codigo = String(req.params.codigo || '').trim().toUpperCase();
  if (!/^(ATD|AGD)-\d{4}-[A-Z0-9]{6}$/.test(codigo)) {
    throw new AppError('Protocolo inválido. Exemplo: ATD-2026-K7M2QX', 400);
  }

  if (codigo.startsWith('ATD')) {
    const [r] = await pool.execute(
      `SELECT s.id, s.protocolo, s.status, s.criado_em, s.atualizado_em, sv.nome AS servico
         FROM solicitacoes s JOIN servicos sv ON sv.id = s.servico_id WHERE s.protocolo = ?`,
      [codigo]
    );
    if (!r) throw new AppError('Protocolo não encontrado.', 404);
    const [h] = await pool.execute(
      'SELECT status_novo AS status, observacao, criado_em FROM historico_solicitacoes WHERE solicitacao_id = ? ORDER BY id',
      [r.id]
    );
    const { id, ...dados } = r;
    return res.json({ tipo: 'solicitacao', ...dados, historico: h });
  }

  const [r] = await pool.execute(
    `SELECT a.id, a.protocolo, a.status, a.data, a.hora_inicio, a.criado_em, sv.nome AS servico
       FROM agendamentos a JOIN servicos sv ON sv.id = a.servico_id WHERE a.protocolo = ?`,
    [codigo]
  );
  if (!r) throw new AppError('Protocolo não encontrado.', 404);
  const [h] = await pool.execute(
    'SELECT COALESCE(status_novo, acao) AS status, observacao, criado_em FROM historico_agendamentos WHERE agendamento_id = ? ORDER BY id',
    [r.id]
  );
  const { id, ...dados } = r;
  res.json({ tipo: 'agendamento', ...dados, historico: h });
});

const listarTodas = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT s.*, sv.nome AS servico
       FROM solicitacoes s
       JOIN servicos sv ON sv.id = s.servico_id
      ORDER BY FIELD(s.status, 'pendente', 'em_andamento', 'concluido', 'cancelado'), s.id DESC`
  );

  const [historicos] = await pool.execute(
    `SELECT h.solicitacao_id, h.status_novo, h.observacao, h.criado_em, u.nome AS autor
       FROM historico_solicitacoes h
       JOIN usuarios u ON u.id = h.alterado_por
      ORDER BY h.id ASC`
  );

  const mapaHist = {};
  for (const h of historicos) {
    if (!mapaHist[h.solicitacao_id]) mapaHist[h.solicitacao_id] = [];
    mapaHist[h.solicitacao_id].push(h);
  }

  res.json({
    solicitacoes: rows.map((s) => ({
      ...s,
      historico: mapaHist[s.id] || [],
    })),
  });
});

const responder = asyncHandler(async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  const { status, observacao } = z.object({
    status: z.enum(['pendente', 'em_andamento', 'concluido', 'cancelado']),
    observacao: z.string().trim().min(2, 'Escreva uma resposta ou observação.').max(255),
  }).parse(req.body);

  const [rows] = await pool.execute('SELECT status FROM solicitacoes WHERE id = ?', [id]);
  if (!rows) throw new AppError('Solicitação não encontrada.', 404);

  await pool.execute('UPDATE solicitacoes SET status = ? WHERE id = ?', [status, id]);
  await pool.execute(
    `INSERT INTO historico_solicitacoes (solicitacao_id, alterado_por, status_anterior, status_novo, observacao)
     VALUES (?, ?, ?, ?, ?)`,
    [id, req.user.id, rows.status, status, observacao]
  );

  res.json({ mensagem: 'Chamado atualizado com sucesso!' });
});

module.exports = { criar, minhas, consultarProtocolo, listarTodas, responder };

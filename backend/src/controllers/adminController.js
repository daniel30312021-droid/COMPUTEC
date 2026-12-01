const { z } = require('zod');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/admin/clientes — lista contas de clientes com totais reais de agendamentos e chamados
const listarClientes = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT u.id, u.nome, u.email, u.telefone, u.ativo, u.criado_em,
            (SELECT COUNT(*) FROM agendamentos a WHERE a.usuario_id = u.id) AS total_agendamentos,
            (SELECT COUNT(*) FROM solicitacoes s WHERE s.usuario_id = u.id) AS total_solicitacoes
       FROM usuarios u
       JOIN perfis p ON p.id = u.perfil_id
      WHERE p.nome = 'cliente'
      ORDER BY u.criado_em DESC`
  );

  res.json({
    clientes: rows.map((c) => ({
      ...c,
      ativo: !!c.ativo,
    })),
  });
});

// GET /api/admin/clientes/:id/historico — histórico completo de um cliente específico
const historicoCliente = asyncHandler(async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);

  const [users] = await pool.execute(
    `SELECT u.id, u.nome, u.email, u.telefone, u.ativo, u.criado_em
       FROM usuarios u
       JOIN perfis p ON p.id = u.perfil_id
      WHERE u.id = ? AND p.nome = 'cliente'`,
    [id]
  );
  if (!users[0]) throw new AppError('Cliente não encontrado.', 404);

  const [agendamentos] = await pool.execute(
    `SELECT a.id, a.protocolo, a.status, a.data, a.hora_inicio, a.tipo_equipamento, a.descricao, sv.nome AS servico
       FROM agendamentos a
       JOIN servicos sv ON sv.id = a.servico_id
      WHERE a.usuario_id = ?
      ORDER BY a.data DESC, a.hora_inicio DESC`,
    [id]
  );

  const [solicitacoes] = await pool.execute(
    `SELECT s.id, s.protocolo, s.status, s.tipo_equipamento, s.descricao, s.criado_em, sv.nome AS servico
       FROM solicitacoes s
       JOIN servicos sv ON sv.id = s.servico_id
      WHERE s.usuario_id = ?
      ORDER BY s.criado_em DESC`,
    [id]
  );

  res.json({
    cliente: { ...users[0], ativo: !!users[0].ativo },
    agendamentos,
    solicitacoes,
  });
});

// PATCH /api/admin/clientes/:id/ativo — ativar ou desativar conta de cliente
const alternarAtivoCliente = asyncHandler(async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  const { ativo } = z.object({ ativo: z.boolean() }).parse(req.body);

  const [rows] = await pool.execute(
    `SELECT u.id FROM usuarios u JOIN perfis p ON p.id = u.perfil_id WHERE u.id = ? AND p.nome = 'cliente'`,
    [id]
  );
  if (!rows[0]) throw new AppError('Cliente não encontrado.', 404);

  await pool.execute('UPDATE usuarios SET ativo = ? WHERE id = ?', [ativo ? 1 : 0, id]);
  res.json({ mensagem: ativo ? 'Conta reativada com sucesso.' : 'Conta desativada com sucesso.' });
});

// GET /api/admin/relatorios — indicadores e séries reais do MySQL
const relatorios = asyncHandler(async (req, res) => {
  // 1. Indicadores gerais (cards do topo)
  const [[resumoAgendamentos]] = await pool.execute(`
    SELECT
      COUNT(*) AS total,
      SUM(status = 'aguardando_confirmacao') AS aguardando,
      SUM(status = 'confirmado') AS confirmados,
      SUM(status = 'em_andamento') AS em_andamento,
      SUM(status = 'concluido') AS concluidos,
      SUM(status = 'cancelado') AS cancelados
    FROM agendamentos
  `);

  const [[resumoSolicitacoes]] = await pool.execute(`
    SELECT
      COUNT(*) AS total,
      SUM(status = 'pendente') AS pendentes,
      SUM(status = 'em_andamento') AS em_andamento,
      SUM(status = 'concluido') AS concluidos,
      SUM(status = 'cancelado') AS cancelados
    FROM solicitacoes
  `);

  const [[resumoClientes]] = await pool.execute(`
    SELECT COUNT(*) AS total
      FROM usuarios u
      JOIN perfis p ON p.id = u.perfil_id
     WHERE p.nome = 'cliente'
  `);

  // 2. Gráfico: Serviços mais solicitados (agendamentos + chamados)
  const [porServico] = await pool.execute(`
    SELECT sv.nome AS servico,
           (SELECT COUNT(*) FROM agendamentos a WHERE a.servico_id = sv.id) +
           (SELECT COUNT(*) FROM solicitacoes s WHERE s.servico_id = sv.id) AS total
      FROM servicos sv
     WHERE sv.ativo = TRUE
     ORDER BY total DESC, sv.nome ASC
  `);

  // 3. Gráfico: Distribuição por tipo de equipamento
  const [porEquipamento] = await pool.execute(`
    SELECT tipo_equipamento, COUNT(*) AS total
      FROM (
        SELECT tipo_equipamento FROM agendamentos
        UNION ALL
        SELECT tipo_equipamento FROM solicitacoes
      ) AS todos
     GROUP BY tipo_equipamento
     ORDER BY total DESC
  `);

  // 4. Gráfico: Evolução mensal (últimos 6 meses reais)
  const [porMes] = await pool.execute(`
    SELECT mes,
           SUM(tipo = 'agendamento') AS agendamentos,
           SUM(tipo = 'solicitacao') AS solicitacoes
      FROM (
        SELECT DATE_FORMAT(data, '%Y-%m') AS mes, 'agendamento' AS tipo FROM agendamentos
        UNION ALL
        SELECT DATE_FORMAT(criado_em, '%Y-%m') AS mes, 'solicitacao' AS tipo FROM solicitacoes
      ) AS movimentos
     WHERE mes >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 5 MONTH), '%Y-%m')
     GROUP BY mes
     ORDER BY mes ASC
  `);

  res.json({
    indicadores: {
      clientes: Number(resumoClientes.total || 0),
      agendamentos: {
        total: Number(resumoAgendamentos.total || 0),
        aguardando: Number(resumoAgendamentos.aguardando || 0),
        confirmados: Number(resumoAgendamentos.confirmados || 0),
        em_andamento: Number(resumoAgendamentos.em_andamento || 0),
        concluidos: Number(resumoAgendamentos.concluidos || 0),
        cancelados: Number(resumoAgendamentos.cancelados || 0),
      },
      solicitacoes: {
        total: Number(resumoSolicitacoes.total || 0),
        pendentes: Number(resumoSolicitacoes.pendentes || 0),
        em_andamento: Number(resumoSolicitacoes.em_andamento || 0),
        concluidos: Number(resumoSolicitacoes.concluidos || 0),
        cancelados: Number(resumoSolicitacoes.cancelados || 0),
      },
    },
    graficos: {
      porServico: porServico.map((r) => ({ servico: r.servico, total: Number(r.total) })),
      porEquipamento: porEquipamento.map((r) => ({ equipamento: r.tipo_equipamento, total: Number(r.total) })),
      porMes: porMes.map((r) => ({
        mes: r.mes,
        agendamentos: Number(r.agendamentos),
        solicitacoes: Number(r.solicitacoes),
      })),
    },
  });
});

module.exports = {
  listarClientes,
  historicoCliente,
  alternarAtivoCliente,
  relatorios,
};

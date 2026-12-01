const { z } = require('zod');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { gerarProtocolo } = require('../services/protocolo');
const { DIAS_MAX, hojeISO, addDias, toMin, toHHMM, hhmmss, slotsDoDia, diasDisponiveis } = require('../services/agenda');

const telefone = z
  .string()
  .trim()
  .transform((v) => v.replace(/\D/g, ''))
  .refine((v) => v.length >= 10 && v.length <= 13, 'Telefone inválido.');

const idServico = z.coerce.number({ message: 'Escolha o serviço.' }).int().positive('Escolha o serviço.');

const diasSchema = z.object({ mes: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Mês inválido.'), servico_id: idServico });
const horariosSchema = z.object({ data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.'), servico_id: idServico });

const criarSchema = z.object({
  servico_id: idServico,
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.'),
  hora: z.string().regex(/^\d{2}:\d{2}$/, 'Horário inválido.'),
  nome_cliente: z.string().trim().min(3, 'Informe o nome completo.').max(120),
  email: z.string().trim().toLowerCase().email('E-mail inválido.').max(160),
  telefone,
  tipo_equipamento: z.enum(['notebook', 'desktop', 'outros'], { message: 'Escolha o tipo de equipamento.' }),
  descricao: z.string().trim().min(5, 'Descreva o serviço ou problema.').max(2000),
});

async function duracaoDoServico(servicoId) {
  const [sv] = await pool.execute('SELECT duracao_minutos FROM servicos WHERE id = ? AND ativo = TRUE', [servicoId]);
  if (!sv[0]) throw new AppError('Serviço inválido.', 400);
  return Number(sv[0].duracao_minutos);
}

const dias = asyncHandler(async (req, res) => {
  const q = diasSchema.parse(req.query);
  const dur = await duracaoDoServico(q.servico_id);
  res.json({ dias: await diasDisponiveis(pool, q.mes, dur) });
});

const horarios = asyncHandler(async (req, res) => {
  const q = horariosSchema.parse(req.query);
  const dur = await duracaoDoServico(q.servico_id);
  const slots = await slotsDoDia(pool, q.data, dur);
  res.json({ horarios: slots.map((s) => s.hora) });
});

const criar = asyncHandler(async (req, res) => {
  const d = criarSchema.parse(req.body);
  const hoje = hojeISO();
  if (d.data < hoje || d.data > addDias(hoje, DIAS_MAX)) throw new AppError('Data fora do período permitido.', 400);
  const dur = await duracaoDoServico(d.servico_id);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('SELECT id FROM profissionais WHERE ativo = TRUE ORDER BY id FOR UPDATE');

    const slot = (await slotsDoDia(conn, d.data, dur)).find((s) => s.hora === d.hora);
    if (!slot) throw new AppError('Este horário não está mais disponível. Escolha outro.', 409);

    const profissionalId = slot.profissionais[0];
    const horaFim = toHHMM(toMin(d.hora) + dur);

    let id;
    let protocolo;
    for (let i = 0; i < 5 && !id; i++) {
      protocolo = gerarProtocolo('AGD');
      try {
        const [r] = await conn.execute(
          `INSERT INTO agendamentos
             (protocolo, usuario_id, profissional_id, servico_id, nome_cliente, email, telefone, tipo_equipamento, descricao, data, hora_inicio, hora_fim)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [protocolo, req.user.id, profissionalId, d.servico_id, d.nome_cliente, d.email, d.telefone, d.tipo_equipamento, d.descricao, d.data, hhmmss(d.hora), hhmmss(horaFim)]
        );
        id = r.insertId;
      } catch (e) {
        if (e.code === 'ER_DUP_ENTRY') {
          if (/protocolo/i.test(e.sqlMessage || '')) continue;
          throw new AppError('Este horário não está mais disponível. Escolha outro.', 409);
        }
        throw e;
      }
    }
    if (!id) throw new Error('Não foi possível gerar o protocolo.');

    await conn.execute(
      `INSERT INTO historico_agendamentos (agendamento_id, alterado_por, acao, status_novo, data_nova, hora_nova, observacao)
       VALUES (?, ?, 'criado', 'aguardando_confirmacao', ?, ?, 'Agendamento criado pelo cliente')`,
      [id, req.user.id, d.data, hhmmss(d.hora)]
    );
    await conn.commit();
    res.status(201).json({ mensagem: 'Agendamento registrado!', protocolo, data: d.data, hora: d.hora, status: 'aguardando_confirmacao' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

const meus = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT a.id, a.protocolo, a.status, a.data, a.hora_inicio, a.hora_fim, a.tipo_equipamento, a.descricao,
            a.solicitacao_cancelamento, a.solicitacao_alteracao, sv.nome AS servico
       FROM agendamentos a JOIN servicos sv ON sv.id = a.servico_id
      WHERE a.usuario_id = ? ORDER BY a.data DESC, a.hora_inicio DESC`,
    [req.user.id]
  );
  res.json({ agendamentos: rows.map((r) => ({ ...r, solicitacao_cancelamento: !!r.solicitacao_cancelamento })) });
});

async function meuAgendamentoAberto(id, usuarioId) {
  const [rows] = await pool.execute('SELECT id, status FROM agendamentos WHERE id = ? AND usuario_id = ?', [id, usuarioId]);
  if (!rows[0]) throw new AppError('Agendamento não encontrado.', 404);
  if (['cancelado', 'concluido'].includes(rows[0].status)) throw new AppError('Este agendamento não pode mais ser alterado.', 400);
  return rows[0];
}

const solicitarCancelamento = asyncHandler(async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  await meuAgendamentoAberto(id, req.user.id);
  await pool.execute('UPDATE agendamentos SET solicitacao_cancelamento = TRUE WHERE id = ?', [id]);
  await pool.execute(
    `INSERT INTO historico_agendamentos (agendamento_id, alterado_por, acao, observacao) VALUES (?, ?, 'cancelamento_solicitado', 'Cliente solicitou cancelamento')`,
    [id, req.user.id]
  );
  res.json({ mensagem: 'Pedido de cancelamento enviado.' });
});

const solicitarAlteracao = asyncHandler(async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  const { mensagem } = z.object({ mensagem: z.string().trim().min(5, 'Informe a nova data ou horário desejado.').max(250) }).parse(req.body);
  await meuAgendamentoAberto(id, req.user.id);
  await pool.execute('UPDATE agendamentos SET solicitacao_alteracao = ? WHERE id = ?', [mensagem, id]);
  await pool.execute(
    `INSERT INTO historico_agendamentos (agendamento_id, alterado_por, acao, observacao) VALUES (?, ?, 'alteracao_solicitada', ?)`,
    [id, req.user.id, mensagem]
  );
  res.json({ mensagem: 'Pedido de alteração enviado.' });
});

const listarTodos = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT a.*, sv.nome AS servico, p.nome AS profissional
       FROM agendamentos a
       JOIN servicos sv ON sv.id = a.servico_id
       JOIN profissionais p ON p.id = a.profissional_id
      ORDER BY a.data DESC, a.hora_inicio ASC`
  );
  res.json({
    agendamentos: rows.map((r) => ({
      ...r,
      solicitacao_cancelamento: !!r.solicitacao_cancelamento,
    })),
  });
});

const atualizarStatus = asyncHandler(async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  const { status, observacao } = z.object({
    status: z.enum(['aguardando_confirmacao', 'confirmado', 'em_andamento', 'concluido', 'cancelado']),
    observacao: z.string().trim().max(255).optional(),
  }).parse(req.body);

  const [rows] = await pool.execute('SELECT status FROM agendamentos WHERE id = ?', [id]);
  if (!rows[0]) throw new AppError('Agendamento não encontrado.', 404);

  const statusAnterior = rows[0].status;

  await pool.execute(
    'UPDATE agendamentos SET status = ?, solicitacao_cancelamento = FALSE WHERE id = ?',
    [status, id]
  );

  await pool.execute(
    `INSERT INTO historico_agendamentos (agendamento_id, alterado_por, acao, status_anterior, status_novo, observacao)
     VALUES (?, ?, 'status_alterado', ?, ?, ?)`,
    [id, req.user.id, statusAnterior, status, observacao || `Status alterado para ${status}`]
  );

  res.json({ mensagem: 'Status atualizado com sucesso!' });
});

const remarcar = asyncHandler(async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  const { data, hora, observacao } = z.object({
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.'),
    hora: z.string().regex(/^\d{2}:\d{2}$/, 'Horário inválido.'),
    observacao: z.string().trim().max(255).optional(),
  }).parse(req.body);

  const [rows] = await pool.execute(
    `SELECT a.data, a.hora_inicio, a.status, sv.duracao_minutos
       FROM agendamentos a JOIN servicos sv ON sv.id = a.servico_id
      WHERE a.id = ?`,
    [id]
  );
  if (!rows[0]) throw new AppError('Agendamento não encontrado.', 404);

  const horaFim = toHHMM(toMin(hora) + Number(rows[0].duracao_minutos));

  try {
    await pool.execute(
      `UPDATE agendamentos
          SET data = ?, hora_inicio = ?, hora_fim = ?, status = 'confirmado', solicitacao_alteracao = NULL
        WHERE id = ?`,
      [data, hhmmss(hora), hhmmss(horaFim), id]
    );
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      throw new AppError('O técnico já possui outro agendamento neste horário.', 409);
    }
    throw e;
  }

  await pool.execute(
    `INSERT INTO historico_agendamentos
       (agendamento_id, alterado_por, acao, status_anterior, status_novo, data_anterior, hora_anterior, data_nova, hora_nova, observacao)
     VALUES (?, ?, 'remarcado', ?, 'confirmado', ?, ?, ?, ?, ?)`,
    [id, req.user.id, rows[0].status, rows[0].data, rows[0].hora_inicio, data, hhmmss(hora), observacao || 'Remarcado pelo administrador']
  );

  res.json({ mensagem: 'Agendamento remarcado e confirmado!' });
});

module.exports = {
  dias,
  horarios,
  criar,
  meus,
  solicitarCancelamento,
  solicitarAlteracao,
  listarTodos,
  atualizarStatus,
  remarcar,
};

// Cálculo de disponibilidade da agenda (usado na consulta e, de novo, dentro da transação de reserva)
const pad = (n) => String(n).padStart(2, '0');
const toMin = (t) => { const [h, m] = t.split(':'); return Number(h) * 60 + Number(m); };
const toHHMM = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
const hhmmss = (t) => (t.length === 5 ? `${t}:00` : t);
const dow = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const agoraMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const addDias = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
};
const DIAS_MAX = 90; // até quantos dias à frente é possível agendar

async function carregar(db, ini, fim) {
  const [func] = await db.query('SELECT dia_semana, aberto, abertura, encerramento, intervalo_minutos FROM horarios_funcionamento');
  const [profs] = await db.query('SELECT id FROM profissionais WHERE ativo = TRUE ORDER BY id');
  const [disp] = await db.query('SELECT profissional_id, dia_semana, hora_inicio, hora_fim FROM disponibilidade');
  const [bloq] = await db.query('SELECT profissional_id, data, hora_inicio, hora_fim FROM bloqueios_agenda WHERE data BETWEEN ? AND ?', [ini, fim]);
  const [ags] = await db.query("SELECT profissional_id, data, hora_inicio, hora_fim FROM agendamentos WHERE status <> 'cancelado' AND data BETWEEN ? AND ?", [ini, fim]);
  return { func, profs, disp, bloq, ags };
}

function slotsParaData(d, data, duracao) {
  const hoje = hojeISO();
  if (data < hoje) return [];
  const diaSemana = dow(data);
  const f = d.func.find((x) => Number(x.dia_semana) === diaSemana);
  if (!f || !f.aberto || !f.abertura || !f.encerramento) return [];

  const abre = toMin(f.abertura);
  const fecha = toMin(f.encerramento);
  const passo = Number(f.intervalo_minutos) || 30;
  const agora = data === hoje ? agoraMin() : -1;
  const mapa = new Map();

  for (const p of d.profs) {
    const faixas = d.disp.filter((x) => x.profissional_id === p.id && Number(x.dia_semana) === diaSemana);
    const bloqs = d.bloq.filter((b) => b.data === data && (b.profissional_id === null || b.profissional_id === p.id));
    const ocupados = d.ags.filter((a) => a.profissional_id === p.id && a.data === data);

    for (const fx of faixas) {
      const ini = Math.max(abre, toMin(fx.hora_inicio));
      const fim = Math.min(fecha, toMin(fx.hora_fim));
      for (let s = ini; s + duracao <= fim; s += passo) {
        if (s <= agora) continue;
        const e = s + duracao;
        const bloqueado = bloqs.some((b) => b.hora_inicio === null || b.hora_fim === null || (s < toMin(b.hora_fim) && e > toMin(b.hora_inicio)));
        if (bloqueado) continue;
        if (ocupados.some((a) => s < toMin(a.hora_fim) && e > toMin(a.hora_inicio))) continue;
        const k = toHHMM(s);
        if (!mapa.has(k)) mapa.set(k, []);
        if (!mapa.get(k).includes(p.id)) mapa.get(k).push(p.id);
      }
    }
  }
  return [...mapa.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([hora, profissionais]) => ({ hora, profissionais }));
}

async function slotsDoDia(db, data, duracao) {
  const dados = await carregar(db, data, data);
  return slotsParaData(dados, data, duracao);
}

async function diasDisponiveis(db, ym, duracao) {
  const [y, m] = ym.split('-').map(Number);
  const ultimo = new Date(y, m, 0).getDate();
  const dados = await carregar(db, `${ym}-01`, `${ym}-${pad(ultimo)}`);
  const limite = addDias(hojeISO(), DIAS_MAX);
  const dias = [];
  for (let dia = 1; dia <= ultimo; dia++) {
    const data = `${ym}-${pad(dia)}`;
    if (data > limite) break;
    if (slotsParaData(dados, data, duracao).length) dias.push(data);
  }
  return dias;
}

module.exports = { DIAS_MAX, hojeISO, addDias, toMin, toHHMM, hhmmss, slotsDoDia, diasDisponiveis };
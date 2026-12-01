import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import useServicos from '../hooks/useServicos.js';
import Campo from '../components/Campo.jsx';
import Calendario from '../components/Calendario.jsx';
import { EQUIPAMENTOS, emailValido, formatData, mascaraTelefone, rotuloEquipamento, telefoneValido } from '../utils/formatar.js';

const pad = (n) => String(n).padStart(2, '0');

function validar(f) {
  const e = {};
  if (f.nome_cliente.trim().length < 3) e.nome_cliente = 'Informe o nome completo.';
  if (!emailValido(f.email.trim())) e.email = 'E-mail inválido.';
  if (!telefoneValido(f.telefone)) e.telefone = 'Informe um telefone com DDD.';
  if (!f.tipo_equipamento) e.tipo_equipamento = 'Escolha o tipo de equipamento.';
  if (f.descricao.trim().length < 5) e.descricao = 'Descreva o serviço ou problema.';
  return e;
}

export default function Agendamentos() {
  const { user } = useAuth();
  const { servicos } = useServicos();
  const agora = new Date();

  const [servicoId, setServicoId] = useState('');
  const [cal, setCal] = useState({ ano: agora.getFullYear(), mes: agora.getMonth(), dir: 1 });
  const [dias, setDias] = useState(new Set());
  const [carregandoDias, setCarregandoDias] = useState(false);
  const [data, setData] = useState('');
  const [horarios, setHorarios] = useState([]);
  const [carregandoHoras, setCarregandoHoras] = useState(false);
  const [hora, setHora] = useState('');
  const [f, setF] = useState({ nome_cliente: user.nome, email: user.email, telefone: '', tipo_equipamento: '', descricao: '' });
  const [erros, setErros] = useState({});
  const [aviso, setAviso] = useState('');
  const [etapa, setEtapa] = useState('form'); // form | resumo | ok
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);

  const servico = useMemo(() => servicos.find((s) => String(s.id) === String(servicoId)), [servicos, servicoId]);
  const mesISO = `${cal.ano}-${pad(cal.mes + 1)}`;

  // Preenche o telefone salvo no perfil
  useEffect(() => {
    api.get('/perfil').then((d) => d.usuario.telefone && setF((x) => ({ ...x, telefone: mascaraTelefone(d.usuario.telefone) }))).catch(() => {});
  }, []);

  const carregarDias = () => {
    if (!servicoId) return;
    setCarregandoDias(true);
    api
      .get(`/agendamentos/dias?mes=${mesISO}&servico_id=${servicoId}`)
      .then((d) => setDias(new Set(d.dias)))
      .catch((err) => { setDias(new Set()); setAviso(err.message); })
      .finally(() => setCarregandoDias(false));
  };
  useEffect(carregarDias, [servicoId, mesISO]); // eslint-disable-line react-hooks/exhaustive-deps

  const carregarHorarios = (d = data) => {
    if (!d || !servicoId) return;
    setCarregandoHoras(true);
    api
      .get(`/agendamentos/horarios?data=${d}&servico_id=${servicoId}`)
      .then((r) => setHorarios(r.horarios))
      .catch(() => setHorarios([]))
      .finally(() => setCarregandoHoras(false));
  };
  useEffect(() => { setHora(''); carregarHorarios(); }, [data, servicoId]); // eslint-disable-line react-hooks/exhaustive-deps

  const trocarServico = (e) => { setServicoId(e.target.value); setData(''); setHora(''); setHorarios([]); setDias(new Set()); };
  const mudarMes = (delta) => {
    setCal((c) => {
      const d = new Date(c.ano, c.mes + delta, 1);
      return { ano: d.getFullYear(), mes: d.getMonth(), dir: delta };
    });
  };
  const mudar = (c) => (e) => setF((x) => ({ ...x, [c]: c === 'telefone' ? mascaraTelefone(e.target.value) : e.target.value }));

  const revisar = (e) => {
    e.preventDefault();
    setAviso('');
    const ev = validar(f);
    if (!servicoId) ev.servico = 'Escolha o serviço.';
    if (!data) ev.data = 'Escolha uma data.';
    else if (!hora) ev.hora = 'Escolha um horário.';
    setErros(ev);
    if (Object.keys(ev).length) return;
    setEtapa('resumo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmar = async () => {
    setEnviando(true);
    setAviso('');
    try {
      const d = await api.post('/agendamentos', { ...f, servico_id: Number(servicoId), data, hora });
      setResultado(d);
      setEtapa('ok');
    } catch (err) {
      setAviso(err.message);
      setEtapa('form');
      if (err.status === 409) { setHora(''); carregarHorarios(); carregarDias(); }
    } finally {
      setEnviando(false);
    }
  };

  if (etapa === 'ok') {
    return (
      <main className="pagina">
        <motion.div className="sucesso" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <span className="sucesso__icone">✓</span>
          <h2>Agendamento registrado!</h2>
          <p>{servico?.nome} — <b>{formatData(resultado.data)}</b> às <b>{resultado.hora}</b></p>
          <p>Seu protocolo:</p>
          <strong className="protocolo">{resultado.protocolo}</strong>
          <p className="texto-suave">Status: aguardando confirmação. Acompanhe em <Link to="/perfil">Perfil → Meus Agendamentos</Link>.</p>
        </motion.div>
      </main>
    );
  }

  if (etapa === 'resumo') {
    return (
      <main className="pagina">
        <h1 className="pagina__titulo">Confirme seu agendamento</h1>
        <motion.div className="painel resumo" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <dl>
            <div><dt>Cliente</dt><dd>{f.nome_cliente}</dd></div>
            <div><dt>Serviço</dt><dd>{servico?.nome}</dd></div>
            <div><dt>Equipamento</dt><dd>{rotuloEquipamento(f.tipo_equipamento)}</dd></div>
            <div><dt>Data</dt><dd>{formatData(data)}</dd></div>
            <div><dt>Horário</dt><dd>{hora}</dd></div>
            <div><dt>Protocolo</dt><dd>Gerado ao confirmar</dd></div>
          </dl>
          {aviso && <p className="aviso aviso--erro" role="alert">{aviso}</p>}
          <div className="resumo__botoes">
            <button className="btn btn--contorno btn--auto" onClick={() => setEtapa('form')} disabled={enviando}>Voltar e editar</button>
            <motion.button className="btn btn--primario btn--auto" onClick={confirmar} disabled={enviando} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              {enviando ? 'Confirmando…' : 'Confirmar agendamento'}
            </motion.button>
          </div>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="pagina">
      <h1 className="pagina__titulo">Agendamentos</h1>
      <p className="pagina__sub">Escolha o serviço, o dia e o horário. Só aparecem datas e horários realmente livres.</p>

      <form onSubmit={revisar} noValidate className="agenda">
        <div className="painel">
          <h3 className="painel__titulo"><span className="passo">1</span> Serviço e data</h3>
          <Campo id="servico" rotulo="Serviço desejado" as="select" value={servicoId} onChange={trocarServico} erro={erros.servico}>
            <option value="">Selecione…</option>
            {servicos.map((s) => <option key={s.id} value={s.id}>{s.nome} ({s.duracao_minutos} min)</option>)}
          </Campo>

          {servicoId ? (
            <>
              <Calendario ano={cal.ano} mes={cal.mes} direcao={cal.dir} disponiveis={dias} selecionado={data} onSelecionar={setData} onMudarMes={mudarMes} carregando={carregandoDias} />
              {!carregandoDias && dias.size === 0 && (
                <p className="texto-suave">Não há dias disponíveis neste mês. Tente outro mês ou abra uma solicitação na <Link to="/atendimentos">Central de Atendimentos</Link>.</p>
              )}
            </>
          ) : (
            <p className="texto-suave">Escolha um serviço para ver o calendário.</p>
          )}
          {erros.data && <small className="campo__erro">{erros.data}</small>}
        </div>

        <div className="painel">
          <h3 className="painel__titulo"><span className="passo">2</span> Horário</h3>
          {!data ? (
            <p className="texto-suave">Escolha uma data para ver os horários.</p>
          ) : carregandoHoras ? (
            <div className="carregando carregando--pequeno"><span className="spinner" /></div>
          ) : horarios.length === 0 ? (
            <p className="texto-suave">Sem horários livres neste dia.</p>
          ) : (
            <div className="horas" role="radiogroup" aria-label="Horários disponíveis">
              <AnimatePresence>
                {horarios.map((h, i) => (
                  <motion.button
                    key={h}
                    type="button"
                    role="radio"
                    aria-checked={hora === h}
                    className={`hora${hora === h ? ' hora--sel' : ''}`}
                    onClick={() => setHora(h)}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.02 }}
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {h}
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          )}
          {erros.hora && <small className="campo__erro">{erros.hora}</small>}

          <h3 className="painel__titulo painel__titulo--espaco"><span className="passo">3</span> Seus dados</h3>
          <Campo id="nome_cliente" rotulo="Nome do cliente" autoComplete="name" value={f.nome_cliente} onChange={mudar('nome_cliente')} erro={erros.nome_cliente} />
          <Campo id="email" rotulo="E-mail" type="email" autoComplete="email" value={f.email} onChange={mudar('email')} erro={erros.email} />
          <Campo id="telefone" rotulo="Telefone / WhatsApp" type="tel" autoComplete="tel" placeholder="(00) 00000-0000" value={f.telefone} onChange={mudar('telefone')} erro={erros.telefone} />
          <Campo id="tipo_equipamento" rotulo="Tipo de equipamento" as="select" value={f.tipo_equipamento} onChange={mudar('tipo_equipamento')} erro={erros.tipo_equipamento}>
            <option value="">Selecione…</option>
            {EQUIPAMENTOS.map((e) => <option key={e.valor} value={e.valor}>{e.rotulo}</option>)}
          </Campo>
          <Campo id="descricao" rotulo="Descrição do problema ou serviço" as="textarea" rows={4} value={f.descricao} onChange={mudar('descricao')} erro={erros.descricao} />

          {aviso && <p className="aviso aviso--erro" role="alert">{aviso}</p>}
          <motion.button className="btn btn--primario" type="submit" whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>Revisar agendamento</motion.button>
        </div>
      </form>
    </main>
  );
}
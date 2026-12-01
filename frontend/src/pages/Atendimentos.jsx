import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import useServicos from '../hooks/useServicos.js';
import Campo from '../components/Campo.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { EQUIPAMENTOS, emailValido, formatData, formatDataHora, mascaraTelefone, telefoneValido } from '../utils/formatar.js';

function validar(f) {
  const e = {};
  if (f.nome_cliente.trim().length < 3) e.nome_cliente = 'Informe o nome completo.';
  if (f.email.trim() && !emailValido(f.email.trim())) e.email = 'E-mail inválido.';
  if (!telefoneValido(f.telefone)) e.telefone = 'Informe um telefone com DDD.';
  if (!f.tipo_equipamento) e.tipo_equipamento = 'Escolha o tipo de equipamento.';
  if (!f.servico_id) e.servico_id = 'Escolha o serviço.';
  if (f.descricao.trim().length < 10) e.descricao = 'Descreva o problema com mais detalhes.';
  return e;
}

function Solicitar() {
  const { user } = useAuth();
  const { servicos } = useServicos();
  const [f, setF] = useState({ nome_cliente: user.nome, email: user.email, telefone: '', tipo_equipamento: '', servico_id: '', descricao: '' });
  const [erros, setErros] = useState({});
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [ok, setOk] = useState(null);

  const mudar = (c) => (e) => setF((x) => ({ ...x, [c]: c === 'telefone' ? mascaraTelefone(e.target.value) : e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    setAviso('');
    const ev = validar(f);
    setErros(ev);
    if (Object.keys(ev).length) return;
    setEnviando(true);
    try {
      const d = await api.post('/solicitacoes', { ...f, servico_id: Number(f.servico_id) });
      setOk(d);
    } catch (err) {
      setErros(err.campos || {});
      setAviso(err.message);
    } finally {
      setEnviando(false);
    }
  };

  if (ok) {
    return (
      <motion.div className="sucesso" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <span className="sucesso__icone">✓</span>
        <h2>Solicitação enviada!</h2>
        <p>Guarde o número do seu protocolo:</p>
        <strong className="protocolo">{ok.protocolo}</strong>
        <p className="texto-suave">Você pode acompanhar o andamento em <Link to="/perfil">Perfil</Link> ou na aba “Consultar protocolo”.</p>
        <button className="btn btn--primario btn--auto" onClick={() => { setOk(null); setF((x) => ({ ...x, tipo_equipamento: '', servico_id: '', descricao: '' })); }}>
          Abrir outra solicitação
        </button>
      </motion.div>
    );
  }

  return (
    <form onSubmit={enviar} noValidate className="form-grade">
      <Campo id="nome_cliente" rotulo="Nome do cliente" autoComplete="name" value={f.nome_cliente} onChange={mudar('nome_cliente')} erro={erros.nome_cliente} />
      <Campo id="email" rotulo="E-mail (opcional)" type="email" autoComplete="email" value={f.email} onChange={mudar('email')} erro={erros.email} />
      <Campo id="telefone" rotulo="Telefone / WhatsApp" type="tel" autoComplete="tel" placeholder="(00) 00000-0000" value={f.telefone} onChange={mudar('telefone')} erro={erros.telefone} />
      <Campo id="tipo_equipamento" rotulo="Tipo de equipamento" as="select" value={f.tipo_equipamento} onChange={mudar('tipo_equipamento')} erro={erros.tipo_equipamento}>
        <option value="">Selecione…</option>
        {EQUIPAMENTOS.map((e) => <option key={e.valor} value={e.valor}>{e.rotulo}</option>)}
      </Campo>
      <div className="form-grade__cheio">
        <Campo id="servico_id" rotulo="Serviço desejado" as="select" value={f.servico_id} onChange={mudar('servico_id')} erro={erros.servico_id}>
          <option value="">Selecione…</option>
          {servicos.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
        </Campo>
      </div>
      <div className="form-grade__cheio">
        <Campo id="descricao" rotulo="Descrição detalhada do problema" as="textarea" rows={5} value={f.descricao} onChange={mudar('descricao')} erro={erros.descricao} />
      </div>
      <div className="form-grade__cheio">
        {aviso && <p className="aviso aviso--erro" role="alert">{aviso}</p>}
        <motion.button className="btn btn--primario" type="submit" disabled={enviando} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
          {enviando ? 'Enviando…' : 'Enviar solicitação'}
        </motion.button>
      </div>
    </form>
  );
}

function Consultar() {
  const [codigo, setCodigo] = useState('');
  const [res, setRes] = useState(null);
  const [erro, setErro] = useState('');
  const [buscando, setBuscando] = useState(false);

  const buscar = async (e) => {
    e.preventDefault();
    setErro('');
    setRes(null);
    if (!codigo.trim()) return setErro('Digite o número do protocolo.');
    setBuscando(true);
    try {
      setRes(await api.get(`/protocolo/${encodeURIComponent(codigo.trim())}`));
    } catch (err) {
      setErro(err.message);
    } finally {
      setBuscando(false);
    }
  };

  return (
    <div>
      <form onSubmit={buscar} noValidate className="busca">
        <Campo id="codigo" rotulo="Número do protocolo" placeholder="Ex.: ATD-2026-K7M2QX" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} erro={erro} />
        <motion.button className="btn btn--primario btn--auto" type="submit" disabled={buscando} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
          {buscando ? 'Buscando…' : 'Consultar'}
        </motion.button>
      </form>

      <AnimatePresence>
        {res && (
          <motion.div className="resultado" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="resultado__topo">
              <strong>{res.protocolo}</strong>
              <StatusBadge status={res.status} />
            </div>
            <p>{res.tipo === 'agendamento' ? 'Agendamento' : 'Solicitação'}: <b>{res.servico}</b></p>
            {res.tipo === 'agendamento' && <p>Data: <b>{formatData(res.data)}</b> às <b>{res.hora_inicio?.slice(0, 5)}</b></p>}
            <h4>Histórico</h4>
            <ul className="linha-tempo">
              {res.historico.map((h, i) => (
                <li key={i}><StatusBadge status={h.status} /> <small>{formatDataHora(h.criado_em)}</small></li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Atendimentos() {
  const [aba, setAba] = useState('solicitar');
  return (
    <main className="pagina">
      <h1 className="pagina__titulo">Central de Atendimentos</h1>
      <p className="pagina__sub">Abra uma solicitação de suporte técnico ou consulte o andamento pelo protocolo. Prefere um dia e horário? <Link to="/agendamentos">Agende aqui</Link>.</p>

      <div className="abas" role="tablist">
        <button role="tab" aria-selected={aba === 'solicitar'} className={`aba${aba === 'solicitar' ? ' aba--ativa' : ''}`} onClick={() => setAba('solicitar')}>Abrir solicitação</button>
        <button role="tab" aria-selected={aba === 'consultar'} className={`aba${aba === 'consultar' ? ' aba--ativa' : ''}`} onClick={() => setAba('consultar')}>Consultar protocolo</button>
      </div>

      <div className="painel">{aba === 'solicitar' ? <Solicitar /> : <Consultar />}</div>
    </main>
  );
}
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import Campo from '../components/Campo.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatData, formatDataHora, formatHora, mascaraTelefone, rotuloEquipamento } from '../utils/formatar.js';

const iniciais = (nome) => {
  const p = nome.trim().split(/\s+/);
  return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
};
const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function Dados() {
  const { recarregar } = useAuth();
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [erros, setErros] = useState({});
  const [msg, setMsg] = useState('');
  const [aviso, setAviso] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    api.get('/perfil').then((d) => { setNome(d.usuario.nome); setTelefone(mascaraTelefone(d.usuario.telefone)); setEmail(d.usuario.email); }).catch(() => {});
  }, []);

  const salvar = async (e) => {
    e.preventDefault();
    setMsg(''); setAviso(''); setErros({});
    if (nome.trim().length < 3) return setErros({ nome: 'Informe o nome completo.' });
    setSalvando(true);
    try {
      const d = await api.put('/perfil', { nome, telefone });
      setMsg(d.mensagem);
      recarregar();
    } catch (err) {
      setErros(err.campos || {});
      setAviso(err.message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={salvar} noValidate className="form-estreito">
      <Campo id="nome" rotulo="Nome completo" value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} />
      <Campo id="email" rotulo="E-mail cadastrado" value={email} readOnly disabled />
      <Campo id="telefone" rotulo="Telefone / WhatsApp" type="tel" placeholder="(00) 00000-0000" value={telefone} onChange={(e) => setTelefone(mascaraTelefone(e.target.value))} erro={erros.telefone} />
      {aviso && <p className="aviso aviso--erro" role="alert">{aviso}</p>}
      {msg && <p className="aviso aviso--ok" role="status">{msg}</p>}
      <button className="btn btn--primario" type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar alterações'}</button>
    </form>
  );
}

function Senha() {
  const [f, setF] = useState({ senha_atual: '', senha_nova: '', confirmar: '' });
  const [erros, setErros] = useState({});
  const [msg, setMsg] = useState('');
  const [aviso, setAviso] = useState('');
  const [salvando, setSalvando] = useState(false);
  const mudar = (c) => (e) => setF((x) => ({ ...x, [c]: e.target.value }));

  const salvar = async (e) => {
    e.preventDefault();
    setMsg(''); setAviso('');
    const ev = {};
    if (!f.senha_atual) ev.senha_atual = 'Informe a senha atual.';
    if (f.senha_nova.length < 8) ev.senha_nova = 'A senha deve ter pelo menos 8 caracteres.';
    else if (!/[A-Za-z]/.test(f.senha_nova) || !/\d/.test(f.senha_nova)) ev.senha_nova = 'Use letras e números.';
    if (f.confirmar !== f.senha_nova) ev.confirmar = 'As senhas não coincidem.';
    setErros(ev);
    if (Object.keys(ev).length) return;
    setSalvando(true);
    try {
      const d = await api.put('/perfil/senha', { senha_atual: f.senha_atual, senha_nova: f.senha_nova });
      setMsg(d.mensagem);
      setF({ senha_atual: '', senha_nova: '', confirmar: '' });
    } catch (err) {
      setErros(err.campos || {});
      setAviso(err.message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={salvar} noValidate className="form-estreito">
      <Campo id="senha_atual" rotulo="Senha atual" type="password" autoComplete="current-password" value={f.senha_atual} onChange={mudar('senha_atual')} erro={erros.senha_atual} />
      <Campo id="senha_nova" rotulo="Nova senha" type="password" autoComplete="new-password" value={f.senha_nova} onChange={mudar('senha_nova')} erro={erros.senha_nova} />
      <Campo id="confirmar" rotulo="Confirmar nova senha" type="password" autoComplete="new-password" value={f.confirmar} onChange={mudar('confirmar')} erro={erros.confirmar} />
      {aviso && <p className="aviso aviso--erro" role="alert">{aviso}</p>}
      {msg && <p className="aviso aviso--ok" role="status">{msg}</p>}
      <button className="btn btn--primario" type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Alterar senha'}</button>
    </form>
  );
}

function CartaoAgendamento({ a, onMudou }) {
  const [alterando, setAlterando] = useState(false);
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);
  const aberto = !['cancelado', 'concluido'].includes(a.status);

  const cancelar = async () => {
    if (!window.confirm('Deseja solicitar o cancelamento deste agendamento?')) return;
    setEnviando(true); setAviso('');
    try { await api.post(`/agendamentos/${a.id}/cancelamento`); onMudou(); } catch (e) { setAviso(e.message); } finally { setEnviando(false); }
  };
  const alterar = async (e) => {
    e.preventDefault();
    setEnviando(true); setAviso('');
    try { await api.post(`/agendamentos/${a.id}/alteracao`, { mensagem: texto }); setAlterando(false); setTexto(''); onMudou(); } catch (err) { setAviso(err.message); } finally { setEnviando(false); }
  };

  return (
    <motion.li className="item" layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="item__topo">
        <strong>{a.servico}</strong>
        <StatusBadge status={a.status} />
      </div>
      <p>{formatData(a.data)} às {formatHora(a.hora_inicio)} — {rotuloEquipamento(a.tipo_equipamento)}</p>
      <p className="texto-suave">Protocolo: <b>{a.protocolo}</b></p>
      {a.solicitacao_cancelamento && aberto && <p className="aviso aviso--info">Cancelamento solicitado. Aguardando resposta.</p>}
      {a.solicitacao_alteracao && aberto && <p className="aviso aviso--info">Alteração solicitada: “{a.solicitacao_alteracao}”</p>}
      {aviso && <p className="aviso aviso--erro" role="alert">{aviso}</p>}
      {aberto && (
        <div className="item__acoes">
          {!a.solicitacao_cancelamento && <button className="btn btn--contorno btn--auto btn--peq" onClick={cancelar} disabled={enviando}>Solicitar cancelamento</button>}
          <button className="btn btn--contorno btn--auto btn--peq" onClick={() => setAlterando((v) => !v)}>Solicitar alteração</button>
        </div>
      )}
      <AnimatePresence>
        {alterando && (
          <motion.form onSubmit={alterar} noValidate initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <Campo id={`alt-${a.id}`} rotulo="Nova data ou horário desejado" as="textarea" rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} />
            <button className="btn btn--primario btn--auto btn--peq" type="submit" disabled={enviando}>Enviar pedido</button>
          </motion.form>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

function MeusAgendamentos() {
  const [lista, setLista] = useState(null);
  const carregar = useCallback(() => {
    api.get('/agendamentos/meus').then((d) => setLista(d.agendamentos)).catch(() => setLista([]));
  }, []);
  useEffect(carregar, [carregar]);

  if (!lista) return <div className="carregando carregando--pequeno"><span className="spinner" /></div>;
  if (lista.length === 0) return <p className="texto-suave">Você ainda não tem agendamentos. <Link to="/agendamentos">Agendar agora</Link>.</p>;

  const hoje = hojeISO();
  const proximos = lista.filter((a) => a.data >= hoje && !['cancelado', 'concluido'].includes(a.status)).reverse();
  const anteriores = lista.filter((a) => !proximos.includes(a));

  return (
    <>
      <h4 className="lista__titulo">Próximos agendamentos</h4>
      {proximos.length === 0 ? <p className="texto-suave">Nenhum agendamento futuro.</p> : <ul className="lista">{proximos.map((a) => <CartaoAgendamento key={a.id} a={a} onMudou={carregar} />)}</ul>}
      {anteriores.length > 0 && (
        <>
          <h4 className="lista__titulo">Agendamentos anteriores</h4>
          <ul className="lista">{anteriores.map((a) => <CartaoAgendamento key={a.id} a={a} onMudou={carregar} />)}</ul>
        </>
      )}
    </>
  );
}

function MinhasSolicitacoes() {
  const [lista, setLista] = useState(null);
  useEffect(() => { api.get('/solicitacoes/minhas').then((d) => setLista(d.solicitacoes)).catch(() => setLista([])); }, []);

  if (!lista) return <div className="carregando carregando--pequeno"><span className="spinner" /></div>;
  if (lista.length === 0) return <p className="texto-suave">Você ainda não abriu solicitações. <Link to="/atendimentos">Abrir uma solicitação</Link>.</p>;
  return (
    <ul className="lista">
      {lista.map((s) => (
        <li key={s.protocolo} className="item">
          <div className="item__topo"><strong>{s.servico}</strong><StatusBadge status={s.status} /></div>
          <p>{rotuloEquipamento(s.tipo_equipamento)} — {formatDataHora(s.criado_em)}</p>
          <p className="texto-suave">Protocolo: <b>{s.protocolo}</b></p>
        </li>
      ))}
    </ul>
  );
}

const ABAS = [
  { id: 'agendamentos', rotulo: 'Meus Agendamentos' },
  { id: 'solicitacoes', rotulo: 'Minhas Solicitações' },
  { id: 'dados', rotulo: 'Meus Dados' },
  { id: 'senha', rotulo: 'Alterar Senha' },
];

export default function Perfil() {
  const { user } = useAuth();
  const [aba, setAba] = useState('agendamentos');
  return (
    <main className="pagina">
      <div className="perfil__topo">
        <span className="avatar" aria-hidden="true">{iniciais(user.nome)}</span>
        <div>
          <h1 className="pagina__titulo pagina__titulo--sem-margem">{user.nome}</h1>
          <p className="texto-suave">{user.email}</p>
        </div>
      </div>

      <div className="abas" role="tablist">
        {ABAS.map((a) => (
          <button key={a.id} role="tab" aria-selected={aba === a.id} className={`aba${aba === a.id ? ' aba--ativa' : ''}`} onClick={() => setAba(a.id)}>{a.rotulo}</button>
        ))}
      </div>

      <div className="painel">
        {aba === 'agendamentos' && <MeusAgendamentos />}
        {aba === 'solicitacoes' && <MinhasSolicitacoes />}
        {aba === 'dados' && <Dados />}
        {aba === 'senha' && <Senha />}
      </div>
    </main>
  );
}
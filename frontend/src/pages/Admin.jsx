import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Admin() {
  const { user } = useAuth();
  const [aba, setAba] = useState('agendamentos');
  const [dados, setDados] = useState([]);
  const [relatorio, setRelatorio] = useState(null);
  const [historico, setHistorico] = useState(null);
  const [msg, setMsg] = useState('');
  const [remarcarId, setRemarcarId] = useState(null);
  const [novaData, setNovaData] = useState({ data: '', hora: '' });
  const [respId, setRespId] = useState(null);
  const [respForm, setRespForm] = useState({ status: 'em_andamento', observacao: '' });

  const carregar = async (atual = aba) => {
    setMsg('');
    try {
      if (atual === 'agendamentos') {
        const r = await api.get('/agendamentos/admin/todos');
        setDados(r.agendamentos || []);
      } else if (atual === 'ajuda') {
        const r = await api.get('/solicitacoes/admin/todas');
        setDados(r.solicitacoes || []);
      } else if (atual === 'clientes') {
        const r = await api.get('/admin/clientes');
        setDados(r.clientes || []);
      } else if (atual === 'relatorios') {
        const r = await api.get('/admin/relatorios');
        setRelatorio(r);
      }
    } catch (e) {
      setMsg(e.message);
    }
  };

  useEffect(() => {
    carregar(aba);
  }, [aba]);

  const mudarStatus = async (id, status) => {
    try {
      const r = await api.patch(`/agendamentos/admin/${id}/status`, { status });
      setMsg(r.mensagem);
      carregar('agendamentos');
    } catch (e) {
      setMsg(e.message);
    }
  };

  const salvarRemarcar = async (e, id) => {
    e.preventDefault();
    try {
      const r = await api.patch(`/agendamentos/admin/${id}/remarcar`, novaData);
      setMsg(r.mensagem);
      setRemarcarId(null);
      carregar('agendamentos');
    } catch (e) {
      setMsg(e.message);
    }
  };

  const responderChamado = async (e, id) => {
    e.preventDefault();
    try {
      const r = await api.patch(`/solicitacoes/admin/${id}/responder`, respForm);
      setMsg(r.mensagem);
      setRespId(null);
      setRespForm({ status: 'em_andamento', observacao: '' });
      carregar('ajuda');
    } catch (e) {
      setMsg(e.message);
    }
  };

  const verHistorico = async (id) => {
    try {
      const r = await api.get(`/admin/clientes/${id}/historico`);
      setHistorico(r);
    } catch (e) {
      setMsg(e.message);
    }
  };

  const alternarCliente = async (c) => {
    try {
      const r = await api.patch(`/admin/clientes/${c.id}/ativo`, { ativo: !c.ativo });
      setMsg(r.mensagem);
      carregar('clientes');
    } catch (e) {
      setMsg(e.message);
    }
  };

  const card = { border: '1px solid #334155', borderRadius: 10, padding: 16, marginBottom: 12 };

  return (
    <main style={{ maxWidth: 1000, margin: '0 auto', padding: '110px 16px 40px' }}>
      <h1>COMPUTEC — Painel Administrativo</h1>
      <p>Logado como: <strong>{user?.nome}</strong> ({user?.perfil})</p>

      <div style={{ display: 'flex', gap: 8, margin: '16px 0', flexWrap: 'wrap' }}>
        {['agendamentos', 'ajuda', 'clientes', 'relatorios'].map((nome) => (
          <button
            key={nome}
            type="button"
            className={aba === nome ? 'btn btn--primario' : 'btn'}
            onClick={() => { setAba(nome); setHistorico(null); }}
          >
            {nome === 'agendamentos' && 'Agendamentos'}
            {nome === 'ajuda' && 'Central de Ajuda'}
            {nome === 'clientes' && 'Clientes'}
            {nome === 'relatorios' && 'Relatórios'}
          </button>
        ))}
      </div>

      {msg && <p style={{ padding: 10, background: '#1e293b', borderRadius: 8 }}>{msg}</p>}

      {aba === 'agendamentos' && dados.map((ag) => (
        <div key={ag.id} style={card}>
          <strong>{ag.protocolo}</strong> — {ag.servico} ({ag.status})
          <p>Cliente: {ag.nome_cliente} | Tel: {ag.telefone} | Data: {String(ag.data).slice(0, 10)} às {String(ag.hora_inicio).slice(0, 5)}</p>
          <p>Equipamento: {ag.tipo_equipamento} — {ag.descricao}</p>
          {ag.solicitacao_cancelamento && <p style={{ color: '#f87171' }}>Pedido de cancelamento do cliente!</p>}
          {ag.solicitacao_alteracao && <p style={{ color: '#fbbf24' }}>Pedido de alteração: {ag.solicitacao_alteracao}</p>}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            {ag.status === 'aguardando_confirmacao' && (
              <button type="button" className="btn btn--primario" onClick={() => mudarStatus(ag.id, 'confirmado')}>Confirmar</button>
            )}
            {ag.status === 'confirmado' && (
              <button type="button" className="btn btn--primario" onClick={() => mudarStatus(ag.id, 'em_andamento')}>Iniciar</button>
            )}
            {ag.status === 'em_andamento' && (
              <button type="button" className="btn btn--primario" onClick={() => mudarStatus(ag.id, 'concluido')}>Concluir</button>
            )}
            {!['cancelado', 'concluido'].includes(ag.status) && (
              <>
                <button type="button" className="btn" onClick={() => { setRemarcarId(ag.id); setNovaData({ data: String(ag.data).slice(0, 10), hora: String(ag.hora_inicio).slice(0, 5) }); }}>Remarcar</button>
                <button type="button" className="btn" onClick={() => mudarStatus(ag.id, 'cancelado')}>Cancelar</button>
              </>
            )}
          </div>

          {remarcarId === ag.id && (
            <form onSubmit={(e) => salvarRemarcar(e, ag.id)} style={{ marginTop: 10, display: 'flex', gap: 8 }}>
              <input type="date" required value={novaData.data} onChange={(e) => setNovaData({ ...novaData, data: e.target.value })} />
              <input type="time" required value={novaData.hora} onChange={(e) => setNovaData({ ...novaData, hora: e.target.value })} />
              <button type="submit" className="btn btn--primario">Salvar</button>
            </form>
          )}
        </div>
      ))}

      {aba === 'ajuda' && dados.map((sol) => (
        <div key={sol.id} style={card}>
          <strong>{sol.protocolo}</strong> — {sol.servico} ({sol.status})
          <p>Cliente: {sol.nome_cliente} | Tel: {sol.telefone}</p>
          <p>Problema: {sol.descricao}</p>
          {sol.historico?.map((h, i) => (
            <p key={i} style={{ fontSize: 13, opacity: 0.85 }}>• {h.autor}: {h.observacao} ({h.status_novo})</p>
          ))}
          <button type="button" className="btn btn--primario" onClick={() => { setRespId(sol.id); setRespForm({ status: sol.status, observacao: '' }); }}>Responder</button>

          {respId === sol.id && (
            <form onSubmit={(e) => responderChamado(e, sol.id)} style={{ marginTop: 10, display: 'grid', gap: 8 }}>
              <select value={respForm.status} onChange={(e) => setRespForm({ ...respForm, status: e.target.value })}>
                <option value="pendente">Pendente</option>
                <option value="em_andamento">Em andamento</option>
                <option value="concluido">Concluído</option>
                <option value="cancelado">Cancelado</option>
              </select>
              <input type="text" required placeholder="Resposta ao cliente" value={respForm.observacao} onChange={(e) => setRespForm({ ...respForm, observacao: e.target.value })} />
              <button type="submit" className="btn btn--primario">Enviar Resposta</button>
            </form>
          )}
        </div>
      ))}

      {aba === 'clientes' && (
        <>
          {historico && (
            <div style={card}>
              <h3>Histórico: {historico.cliente.nome}</h3>
              <p>Agendamentos: {historico.agendamentos.length} | Chamados: {historico.solicitacoes.length}</p>
              <button type="button" className="btn" onClick={() => setHistorico(null)}>Fechar</button>
            </div>
          )}
          {dados.map((c) => (
            <div key={c.id} style={card}>
              <strong>{c.nome}</strong> ({c.email}) — {c.ativo ? 'Ativo' : 'Desativado'}
              <p>Agendamentos: {c.total_agendamentos} | Chamados: {c.total_solicitacoes}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn" onClick={() => verHistorico(c.id)}>Histórico</button>
                <button type="button" className="btn" onClick={() => alternarCliente(c)}>{c.ativo ? 'Desativar' : 'Reativar'}</button>
              </div>
            </div>
          ))}
        </>
      )}

      {aba === 'relatorios' && relatorio && (
        <div>
          <div style={card}>
            <h3>Resumo Geral</h3>
            <p>Clientes: <strong>{relatorio.indicadores.clientes}</strong></p>
            <p>Agendamentos: <strong>{relatorio.indicadores.agendamentos.total}</strong> (Concluídos: {relatorio.indicadores.agendamentos.concluidos})</p>
            <p>Chamados: <strong>{relatorio.indicadores.solicitacoes.total}</strong> (Concluídos: {relatorio.indicadores.solicitacoes.concluidos})</p>
          </div>
          <div style={card}>
            <h3>Serviços Mais Solicitados</h3>
            {relatorio.graficos.porServico.map((s) => (
              <p key={s.servico}>{s.servico}: <strong>{s.total}</strong></p>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}

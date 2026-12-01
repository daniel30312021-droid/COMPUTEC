const ROTULOS = {
  recebido: 'Recebido',
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
  aguardando_confirmacao: 'Aguardando confirmação',
  confirmado: 'Confirmado',
  criado: 'Criado',
  reagendado: 'Reagendado',
  cancelamento_solicitado: 'Cancelamento solicitado',
  alteracao_solicitada: 'Alteração solicitada',
};

export const rotuloStatus = (s) => ROTULOS[s] || s;

export default function StatusBadge({ status }) {
  return <span className={`badge badge--${status}`}>{rotuloStatus(status)}</span>;
}
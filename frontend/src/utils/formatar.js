export const formatData = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');
export const formatHora = (t) => (t ? t.slice(0, 5) : '');
export const formatDataHora = (s) => (s ? `${formatData(s)} às ${s.slice(11, 16)}` : '');

export const mascaraTelefone = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};
export const telefoneValido = (v) => {
  const n = v.replace(/\D/g, '');
  return n.length >= 10 && n.length <= 13;
};
export const emailValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export const EQUIPAMENTOS = [
  { valor: 'notebook', rotulo: 'Notebook' },
  { valor: 'desktop', rotulo: 'Computador de mesa' },
  { valor: 'outros', rotulo: 'Outros equipamentos' },
];
export const rotuloEquipamento = (v) => EQUIPAMENTOS.find((e) => e.valor === v)?.rotulo || v;
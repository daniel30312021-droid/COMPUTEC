const crypto = require('crypto');

// Alfabeto sem caracteres ambíguos (0/O, 1/I)
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Ex.: gerarProtocolo('ATD') -> ATD-2026-K7M2QX   |   'AGD' para agendamentos
function gerarProtocolo(prefixo) {
  const bytes = crypto.randomBytes(6);
  let codigo = '';
  for (const b of bytes) codigo += ALFABETO[b % ALFABETO.length];
  return `${prefixo}-${new Date().getFullYear()}-${codigo}`;
}

module.exports = { gerarProtocolo };
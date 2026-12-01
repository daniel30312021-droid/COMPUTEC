// Cria (ou promove) o administrador usando ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD do .env
const bcrypt = require('bcryptjs');
require('../src/config/env');
const pool = require('../src/config/db');

(async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Preencha ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD no .env');
    process.exit(1);
  }
  if (ADMIN_PASSWORD.length < 8) {
    console.error('ADMIN_PASSWORD deve ter pelo menos 8 caracteres.');
    process.exit(1);
  }
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await pool.execute(
    `INSERT INTO usuarios (perfil_id, nome, email, senha_hash)
     VALUES ((SELECT id FROM perfis WHERE nome='admin'), ?, ?, ?)
     ON DUPLICATE KEY UPDATE perfil_id = VALUES(perfil_id), senha_hash = VALUES(senha_hash), nome = VALUES(nome)`,
    [ADMIN_NAME, ADMIN_EMAIL.toLowerCase(), hash]
  );
  console.log(`Administrador pronto: ${ADMIN_EMAIL}. Agora remova ADMIN_PASSWORD do .env.`);
  await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
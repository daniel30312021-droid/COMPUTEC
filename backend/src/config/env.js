require('dotenv').config();

const obrigatorias = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
for (const chave of obrigatorias) {
  if (!process.env[chave]) {
    console.error(`[config] Variável de ambiente ausente: ${chave}. Verifique o arquivo .env`);
    process.exit(1);
  }
}
if (process.env.JWT_SECRET.length < 32) {
  console.error('[config] JWT_SECRET deve ter pelo menos 32 caracteres.');
  process.exit(1);
}

module.exports = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PROD: process.env.NODE_ENV === 'production',
  PORT: Number(process.env.PORT) || 3333,
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  DB: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
  },
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  SMTP: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || 'COMPUTEC <no-reply@localhost>',
  },
};
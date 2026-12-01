const nodemailer = require('nodemailer');
const { SMTP, IS_PROD } = require('../config/env');

async function enviarEmail({ para, assunto, texto }) {
  if (!SMTP.host) {
    if (IS_PROD) console.warn('[mail] SMTP não configurado: e-mail não enviado.');
    else console.log(`\n[mail:DEV] Para: ${para}\nAssunto: ${assunto}\n${texto}\n`);
    return;
  }
  const transporte = nodemailer.createTransport({
    host: SMTP.host,
    port: SMTP.port,
    secure: SMTP.port === 465,
    auth: SMTP.user ? { user: SMTP.user, pass: SMTP.pass } : undefined,
  });
  await transporte.sendMail({ from: SMTP.from, to: para, subject: assunto, text: texto });
}

module.exports = { enviarEmail };
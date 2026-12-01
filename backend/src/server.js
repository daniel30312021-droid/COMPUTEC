const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const pool = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const servicosRoutes = require('./routes/servicosRoutes');
const solicitacoesRoutes = require('./routes/solicitacoesRoutes');
const protocoloRoutes = require('./routes/protocoloRoutes');
const agendamentosRoutes = require('./routes/agendamentosRoutes');
const perfilRoutes = require('./routes/perfilRoutes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', banco: 'conectado' });
  } catch (e) {
    next(e);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/servicos', servicosRoutes);
app.use('/api/solicitacoes', solicitacoesRoutes);
app.use('/api/protocolo', protocoloRoutes);
app.use('/api/agendamentos', agendamentosRoutes);
app.use('/api/perfil', perfilRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(env.PORT, () => console.log(`COMPUTEC API rodando em http://localhost:${env.PORT}`));
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const { getDbMode } = require('./config/db');

const authRoutes = require('./routes/auth.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const transactionRoutes = require('./routes/transactions.routes');
const assistanceRoutes = require('./routes/assistance.routes');
const profileRoutes = require('./routes/profiles.routes');
const privacyRoutes = require('./routes/privacy.routes');
const adminRoutes = require('./routes/admin.routes');
const auditRoutes = require('./routes/audit.routes');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

if (env.NODE_ENV !== 'test') {
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Terlalu banyak permintaan autentikasi, silakan coba beberapa saat lagi.' },
  });
  app.use('/api/auth', authLimiter);
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'AmanahPay API',
    dbMode: getDbMode(),
    encryption: 'AES-256-GCM',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/assistance', assistanceRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/privacy', privacyRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/audit-logs', auditRoutes);

// Tolak modifikasi audit log secara eksplisit
app.all('/api/audit-logs*', (_req, res) => {
  res.status(405).json({ error: 'Audit log bersifat immutable (hanya baca).' });
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err.message);
  res.status(err.status || 500).json({
    error: env.NODE_ENV === 'production' ? 'Terjadi kesalahan pada server.' : err.message,
  });
});

module.exports = app;

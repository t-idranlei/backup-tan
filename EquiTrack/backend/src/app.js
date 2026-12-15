const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const mrfRoutes = require('./routes/mrfRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const documentRoutes = require('./routes/documentRoutes');
const applicantRoutes = require ('./routes/applicantRoutes');

const app = express();

app.use(helmet());
// localhost and 127.0.0.1 are different origins to the browser; allow both.
// Extra origins (e.g. a LAN IP) go in CORS_ORIGINS, comma-separated.
const allowedOrigins = [
  'http://localhost:5227',
  'http://127.0.0.1:5227',
  ...(process.env.CORS_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean),
];
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'equitrack-backend', time: new Date().toISOString() });
});

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/mrfs', mrfRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/applicants', applicantRoutes);

app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
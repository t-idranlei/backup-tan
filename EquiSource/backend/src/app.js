const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const response = require('./utils/response');
const siteRoutes = require('./routes/site.routes');


const app = express();

// M22 Fix: CORS setup with preflight handling
const corsOptions = {
  origin: [process.env.CLIENT_URL, process.env.CLIENT_URL_PROD].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions)); // Handle OPTIONS preflight for all routes

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.get('/', (req, res) => {
  return response.success(
    res,
    { service: 'EquiSource API', status: 'running' },
    'EquiSource API is up'
  );
});

app.get('/api/health', (req, res) => {
  return response.success(
    res,
    { uptime: process.uptime(), timestamp: new Date().toISOString() },
    'Healthy'
  );
});

app.use('/uploads', express.static('uploads'));

app.use('/api/auth', require('./routes/auth.route'));
// app.use('/api/users', require('./routes/user.routes'));
app.use('/api/departments', require('./routes/department.routes'));
app.use('/api/positions', require('./routes/position.routes'));
app.use('/api/mrfs', require('./routes/mrf.routes'));
app.use('/api/jds', require('./routes/jd.routes'));
app.use('/api/campaigns', require('./routes/campaign.routes'));
app.use('/api/sites', siteRoutes);

app.use((req, res) => {
  return response.notFound(res, `Route not found: ${req.method} ${req.originalUrl}`);
});

app.use((err, req, res, next) => {
  // Log for the developers in the console
  console.error('[ERROR]', err.message);
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }

  // 1. Sequelize Validation Error (400 Bad Request)
  if (err.name === 'SequelizeValidationError') {
    const messages = err.errors.map((e) => e.message);
    return response.error(res, `Validation error: ${messages.join(', ')}`, 400);
  }

  // 2. Sequelize Unique Constraint Error (409 Conflict)
  if (err.name === 'SequelizeUniqueConstraintError') {
    const field = err.errors[0]?.path || 'field';
    return response.error(res, `A record with this ${field} already exists.`, 409);
  }

  // 3. Sequelize Foreign Key Error (400 Bad Request)
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return response.error(res, 'Invalid reference to a related record.', 400);
  }

  // 4. Custom App Errors (has statusCode)
  if (err.statusCode) {
    return response.error(res, err.message, err.statusCode);
  }

  // 5. Unknown Errors (500 Internal Server Error)
  const message =
    process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error';

  return response.error(res, message, 500);
});

module.exports = app;

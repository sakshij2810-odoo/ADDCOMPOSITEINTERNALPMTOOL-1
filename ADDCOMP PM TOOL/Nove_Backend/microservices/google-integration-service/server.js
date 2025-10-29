const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Pool } = require('pg');
require('dotenv').config({ path: '../../.env' });

const app = express();
const PORT = process.env.GOOGLE_SERVICE_PORT || 3010;

const REPLIT_DOMAIN = process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS;
const PUBLISHED_DOMAIN = 'addcompositeinternalpmtool-1-sakshijadhav26.replit.app';

const allowedOrigins = [
  'http://localhost:5000',
  'http://localhost:3000',
  `https://${REPLIT_DOMAIN}`,
  `https://${PUBLISHED_DOMAIN}`,
  'https://chat.google.com'
];

app.use(cors({ 
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true 
}));
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  console.error('❌ Unexpected database error:', err);
});

pool.connect()
  .then(client => {
    console.log('✅ Google Integration Service connected to database');
    client.release();
  })
  .catch(err => console.error('❌ Database connection error:', err));

app.use((req, res, next) => {
  req.db = pool;
  next();
});

const oauth2Routes = require('./routes/oauth2-routes');
const chatRoutes = require('./routes/chat-routes');
const calendarRoutes = require('./routes/calendar-routes');
const driveRoutes = require('./routes/drive-routes');

app.use('/api/v1/google/oauth2', oauth2Routes);
app.use('/api/v1/google/chat', chatRoutes);
app.use('/api/v1/google/calendar', calendarRoutes);
app.use('/api/v1/google/drive', driveRoutes);

app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'google-integration-service',
    timestamp: new Date().toISOString()
  });
});

app.use((err, req, res, next) => {
  console.error('❌ Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Google Integration Service running on port ${PORT}`);
  console.log(`🌐 Service URL: http://0.0.0.0:${PORT}`);
  console.log(`📡 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;

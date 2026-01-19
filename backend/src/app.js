const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const { sequelize, testConnection } = require('./config/database');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 1000 : 100, // 开发环境更宽松
  message: { error: 'Too many requests, please try again later.' }
});

// Middleware
// Allow multiple localhost ports in development
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : ['http://localhost:5173', 'http://localhost:3002', 'http://localhost:3000'];

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json({ limit: '1100mb' }));
app.use(express.urlencoded({ extended: true, limit: '1100mb' }));
app.use(limiter);

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// API routes
app.use('/api', routes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'MyNotes API Server',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      users: '/api/users',
      notes: '/api/notes',
      categories: '/api/categories',
      collections: '/api/collections',
      messages: '/api/messages',
      attachments: '/api/attachments',
      siteInfo: '/api/site-info',
      systemConfig: '/api/system-config'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  res.status(500).json({
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// Environment variable validation
const validateEnvironment = () => {
  const required = [
    'DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD',
    'JWT_SECRET', 'COS_SECRET_ID', 'COS_SECRET_KEY',
    'COS_BUCKET', 'COS_REGION'
  ];

  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    console.error('CRITICAL: Missing required environment variables:');
    missing.forEach(key => console.error(`  - ${key}`));
    console.error('\nSet these variables in docker-compose.yml or .env file');
    process.exit(1);
  }

  // Validate JWT_SECRET strength
  if (process.env.JWT_SECRET.length < 32) {
    console.error('CRITICAL: JWT_SECRET must be at least 32 characters');
    console.error(`Current length: ${process.env.JWT_SECRET.length}`);
    process.exit(1);
  }

  console.log('Environment variables validated successfully');
};

// Start server
const startServer = async () => {
  try {
    // Validate environment variables
    validateEnvironment();

    // Test database connection
    await testConnection();

    // Sync database models (use { force: false } in production)
    // Changed to false to prevent frequent ALTER TABLE operations that cause service hanging
    await sequelize.sync({ alter: false });
    console.log('Database models synchronized');

    // Start listening
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`API available at: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;

const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');

// Load environment variables FIRST
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth_route');
const categoryRoutes = require('./routes/categories');
const productRoutes = require('./routes/product');

var schemaCreation = require('./schema/create_schema');

const app = express();
const http = require('http');
const server = http.createServer(app);
app.use(cors({
  origin: ['http://localhost:4200', 'http://192.168.0.45:4200'],
  credentials: true,
  exposedHeaders: ['Authorization'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
// Middleware
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/product', productRoutes);


// 404 handler
app.use((req, res) => {
  console.log('❌ 404 - Route not found:', req.method, req.path);
  res.status(404).json({ error: 'Route not found' });
});

// Start server
const port = process.env.PORT || 4000;
const host = '0.0.0.0'; // 👈 allows external IP access
const start_schema_schedular = true;

server.listen(port, host, async () => {
  console.log(`🚀 Server starting on ${host}:${port} ...`);

  if (start_schema_schedular) {
    try {
      await schemaCreation.createCIDB();
      await schemaCreation.createCISchema();
    } catch (error) {
      console.error('❌ Schema creation error:', error.message);
    }
  }

});

module.exports = app;

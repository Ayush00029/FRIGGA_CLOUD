require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const taskRoutes = require('./routes/taskRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  const readyState = mongoose.connection.readyState;
  res.json({
    status: 'ok',
    dbConnected: readyState === 1,
  });
});

// API routes
app.use('/api/tasks', taskRoutes);

// API 404 handler
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Not found' });
});

// Serve built React frontend in production when client/dist exists
const clientDistDir = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(path.join(clientDistDir, 'index.html'))) {
  app.use(express.static(clientDistDir));
  app.get('/', (req, res) => {
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

// General 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

// Centralized error handler
app.use((err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    status = 400;
    message = 'Invalid JSON payload';
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = 'Validation failed';
    details = Object.fromEntries(
      Object.entries(err.errors || {}).map(([key, val]) => [key, val.message])
    );
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid parameter';
  }

  res.status(status).json({
    message,
    ...(details && { details }),
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
});

async function startServer() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('Missing MONGO_URI environment variable');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');
    return app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };

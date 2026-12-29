require('dotenv').config();

const app = require('./app');
const { pool, testConnection } = require('./src/config/db');

const PORT = Number(process.env.PORT) || 5000;

let server;

async function startServer() {
  try {
    await testConnection();
    server = app.listen(PORT, () => {
      console.log(`Clinic Management API server running on port ${PORT}`);
      console.log(`Swagger docs available at http://localhost:${PORT}/api-docs`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  } else {
    await pool.end();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();

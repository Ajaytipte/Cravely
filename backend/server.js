require('dotenv').config();
const http = require('http');
const app = require('./app');
const { getAllowedOrigins } = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const { initSocket } = require('./services/socketService');
const { ensureSeeded } = require('./scripts/seedData');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    await ensureSeeded();

    const httpServer = http.createServer(app);
    initSocket(httpServer, getAllowedOrigins());

    httpServer.listen(PORT, () => {
      logger.info(`Cravely API & Socket.IO listening on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      logger.info('Shutting down Cravely server...');
      httpServer.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    logger.error(`Failed to start server: ${err.message}`, { stack: err.stack });
    process.exit(1);
  }
}

startServer();

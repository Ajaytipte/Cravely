const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

let memoryServer = null;

/**
 * Connect to MongoDB using MONGO_URI, or fall back to a local persistent
 * MongoMemoryServer instance when USE_IN_MEMORY_DB=true or local mongod is unavailable.
 */
async function connectDB() {
  const useInMemory = process.env.USE_IN_MEMORY_DB || (process.env.NODE_ENV === 'production' ? 'false' : 'auto');
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cravely';

  if (useInMemory !== 'true') {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: useInMemory === 'auto' ? 2500 : 10000,
      });
      logger.info(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
      return mongoose.connection;
    } catch (err) {
      if (useInMemory !== 'auto') {
        throw err;
      }
      logger.warn(`Primary MongoDB unreachable (${err.message}). Starting embedded MongoDB server...`);
    }
  }

  const { MongoMemoryServer } = require('mongodb-memory-server');

  const dbPath = path.join(__dirname, '..', '.mongodb-data');
  if (!fs.existsSync(dbPath)) {
    fs.mkdirSync(dbPath, { recursive: true });
  }

  try {
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'cravely',
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });
  } catch (err) {
    // Fallback to ephemeral in-memory if wiredTiger dbPath lock exists
    logger.warn(`Persistent embedded DB lock (${err.message}), falling back to ephemeral in-memory DB`);
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'cravely' },
    });
  }

  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  logger.info(`Embedded MongoDB connected: ${uri}`);
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };

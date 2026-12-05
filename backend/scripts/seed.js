require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('./seedData');
const logger = require('../utils/logger');

async function run() {
  try {
    await connectDB();
    await seedDatabase({ force: true });
    logger.info('Manual seed completed.');
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    logger.error('Seed failed:', { message: err.message });
    process.exit(1);
  }
}

run();

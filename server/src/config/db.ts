import dns from 'dns';
import mongoose from 'mongoose';
import { env } from './env';
import { logger } from '../utils/logger';

dns.setServers(['1.1.1.1', '8.8.8.8']);

export const connectDatabase = async (): Promise<void> => {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.MONGODB_URI);
    logger.info('✅ Connected to MongoDB Atlas');
  } catch (error) {
    logger.error({ err: error }, '❌ MongoDB connection failed');
    process.exit(1);
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    logger.info('🔌 Disconnected from MongoDB Atlas');
  } catch (error) {
    logger.error({ err: error }, '❌ Error closing MongoDB connection');
  }
};
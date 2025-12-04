import { PrismaClient } from '@prisma/client';
import logger from './logger.config';

// Enhanced Prisma client with optimization
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  log:
    process.env.NODE_ENV === 'development'
      ? ['query', 'error', 'warn']
      : ['error'],
});

// Enhanced connection handling with retry logic
const connectWithRetry = async (retries = 5, delay = 5000): Promise<void> => {
  for (let i = 0; i < retries; i++) {
    try {
      await prisma.$connect();
      logger.info('✅ Database connected successfully');
      return;
    } catch (error) {
      logger.error(`❌ Database connection attempt ${i + 1} failed:`, error);

      if (i === retries - 1) {
        logger.error('❌ All database connection attempts failed. Exiting...');
        process.exit(1);
      }

      logger.info(`🔄 Retrying database connection in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

// Initialize connection
connectWithRetry();

// Enhanced error handling middleware
prisma.$use(async (params, next) => {
  const start = Date.now();

  try {
    const result = await next(params);
    const duration = Date.now() - start;

    // Log slow queries in development
    if (process.env.NODE_ENV === 'development' && duration > 1000) {
      logger.warn(`🐌 Slow query detected (${duration}ms):`, {
        model: params.model,
        action: params.action,
        duration,
        args: params.args,
      });
    }

    return result;
  } catch (error) {
    const duration = Date.now() - start;

    // Enhanced error logging
    logger.error('Database query error:', {
      model: params.model,
      action: params.action,
      duration,
      error: error instanceof Error ? error.message : String(error),
      args: params.args,
    });

    throw error;
  }
});

// Graceful shutdown with timeout
const gracefulShutdown = async (signal: string) => {
  logger.info(`🔄 Received ${signal}. Starting graceful shutdown...`);

  // Set a timeout for graceful shutdown
  const shutdownTimeout = setTimeout(() => {
    logger.error('❌ Graceful shutdown timeout exceeded. Forcing exit...');
    process.exit(1);
  }, 30000); // 30 seconds timeout

  try {
    await prisma.$disconnect();
    clearTimeout(shutdownTimeout);
    logger.info('✅ Database connection closed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Error during database shutdown:', error);
    process.exit(1);
  }
};

// Handle different shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});

// Handle uncaught exceptions
process.on('uncaughtException', error => {
  logger.error('❌ Uncaught Exception:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown('unhandledRejection');
});

export default prisma;

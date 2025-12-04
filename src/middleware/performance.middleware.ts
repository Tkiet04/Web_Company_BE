import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger.config';

// Simple UUID generator (you can replace with uuid package if needed)
const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// Extend Express Request interface to include requestId
declare global {
  namespace Express {
    interface Request {
      requestId: string;
      startTime: number;
    }
  }
}

/**
 * Calculates the duration in milliseconds from a high-resolution start time.
 * @param start - The start time, as a `[number, number]` tuple from `process.hrtime()`.
 * @returns The duration in milliseconds.
 */
// const getDurationInMilliseconds = (start: [number, number]): number => {
//   const NS_PER_SEC = 1e9; //  convert seconds to nanoseconds
//   const NS_TO_MS = 1e6; // convert nanoseconds to milliseconds
//   const diff = process.hrtime(start);
//   return (diff[0] * NS_PER_SEC + diff[1]) / NS_TO_MS;
// };

export const requestIdMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Generate unique request ID
  req.requestId = (req.headers['x-request-id'] as string) || generateUUID();
  req.startTime = Date.now();

  // Add request ID to response headers
  res.setHeader('X-Request-ID', req.requestId);

  next();
};

export const performanceMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const start = Date.now();

  // Override res.end to capture response time
  const originalEnd = res.end;
  res.end = function (chunk?: any, encoding?: any, cb?: any): Response {
    const duration = Date.now() - start;
    const responseSize = chunk ? Buffer.byteLength(chunk, encoding) : 0;

    // Log performance metrics
    const logData = {
      requestId: req.requestId,
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration,
      responseSize,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
      userId: (req as any).user?.id,
    };

    // Log based on performance thresholds
    if (duration > 5000) {
      logger.error('🐌 Very slow request detected', logData);
    } else if (duration > 1000) {
      logger.warn('⚠️ Slow request detected', logData);
    } else if (process.env.NODE_ENV === 'development') {
      logger.info('📊 Request performance', logData);
    }

    // Call original end method
    return originalEnd.call(this, chunk, encoding, cb);
  };

  next();
};

export const memoryUsageMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const memUsage = process.memoryUsage();

  // Log memory usage for very high usage
  const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
  const heapTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);

  if (heapUsedMB > 500) {
    // Log if heap usage > 500MB
    logger.warn('⚠️ High memory usage detected', {
      requestId: req.requestId,
      heapUsed: `${heapUsedMB}MB`,
      heapTotal: `${heapTotalMB}MB`,
      external: `${Math.round(memUsage.external / 1024 / 1024)}MB`,
      rss: `${Math.round(memUsage.rss / 1024 / 1024)}MB`,
    });
  }

  next();
};

// Export combined middleware for easy use
export const performanceMonitoring = [
  requestIdMiddleware,
  performanceMiddleware,
  memoryUsageMiddleware,
];

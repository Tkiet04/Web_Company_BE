import express, { Application, Request, Response } from 'express';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import config from './config';
import logger from './config/logger.config';
import i18n from './config/i18n.config';
import apiRoutes from './api';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger.config';
import { errorHandler } from './middleware/error.middleware';
import { performanceMonitoring } from './middleware/performance.middleware';
import dotenv from 'dotenv';
import "./utils/telegramBot"; 

dotenv.config();

const app: Application = express();

// Create a stream for morgan to pipe its output to our winston logger.
const stream = {
  write: (message: string) => logger.http(message.trim()),
};

// Define a custom morgan format that includes the response time.
// This single format string does everything our performance middleware did.
const morganFormat =
  config.env === 'production'
    ? ':remote-addr - :method :url :status - :response-time ms - :req[x-request-id]'
    : ':method :url :status - :response-time ms - :req[x-request-id]';

// Use the morgan middleware with our custom format and stream.
app.use(morgan(morganFormat, { stream }));

// Initialize i18n middleware
app.use(i18n.init);

//CORS Configuration
app.use(
  cors({
    origin: config.cors.origin,
    credentials: true,
  })
);

// Middleware to parse JSON
app.use(express.json());

// Middleware to parse cookies
app.use(cookieParser());

// Performance monitoring middleware (request ID, timing, memory)
app.use(performanceMonitoring);

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).send('OK');
});

// --- Swagger UI Setup (Conditional) ---
if (config.swagger.enabled) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  logger.info('Swagger UI enabled and running on /api-docs'); // Use logger
}

// API Routes
app.use('/api/v1', apiRoutes);

// Error handling middleware (must be last)
app.use(errorHandler);

export default app;

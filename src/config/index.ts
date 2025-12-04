import dotenv from 'dotenv';

// Load environment file based on ENV_FILE variable
const envFile = process.env.ENV_FILE || '.env';
dotenv.config({ path: envFile });

const ENV = process.env.ENV || 'development';

interface Config {
  app: { port: number ,name: string};
  db: { url: string };
  jwt: {
    accessTokenSecret: string | undefined;
    refreshTokenSecret: string | undefined;
    activationSecret: string | undefined;
    accessTokenExpire: string | number | undefined;
    refreshTokenExpire: string | number | undefined;
  };
  swagger: { enabled: boolean; serverUrl: string; frontendUrl: string };
  cors: { origin: string | string[] };
  env: string;
  telegram: { botToken: string },
}

// Validate critical environment variables at startup
const validateEnvironment = () => {
  const requiredVars = [
    'DATABASE_URL',
    'ACCESS_TOKEN_SECRET',
    'REFRESH_TOKEN_SECRET',
  ];

  const missing = requiredVars.filter(varName => !process.env[varName]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }

  // Validate JWT secrets are strong enough
  const accessSecret = process.env.ACCESS_TOKEN_SECRET!;
  const refreshSecret = process.env.REFRESH_TOKEN_SECRET!;

  if (accessSecret.length < 32) {
    throw new Error('ACCESS_TOKEN_SECRET must be at least 32 characters long');
  }

  if (refreshSecret.length < 32) {
    throw new Error('REFRESH_TOKEN_SECRET must be at least 32 characters long');
  }

  if (accessSecret === refreshSecret) {
    throw new Error(
      'ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must be different'
    );
  }
};

// Run validation
validateEnvironment();

const CONFIG: { [key: string]: Config } = {
  development: {
    app: { port: parseInt(process.env.PORT || '3001', 10), name: process.env.APP_NAME || 'PHUHOAFOOD' },
    db: { url: process.env.DATABASE_URL! },
    jwt: {
      accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
      refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
      activationSecret: process.env.ACTIVATION_SECRET,
      accessTokenExpire: process.env.ACCESS_TOKEN_EXPIRE,
      refreshTokenExpire: process.env.REFRESH_TOKEN_EXPIRE,
    },
    swagger: {
      enabled: true,
      serverUrl: `http://localhost:${process.env.PORT || 3001}`,
      frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
    },
    cors: {
      origin: process.env.ALLOWED_ORIGINS?.split(',') || [
        'http://localhost:3000',
        'https://phf-dev.hiaivn.store',
        'https://e8c0473c783d.ngrok-free.app'
      ],
    },
    env: 'development',
    telegram: {
      botToken: process.env.TELEGRAM_BOT_TOKEN!,
    },
  },
  production: {
    app: { port: parseInt(process.env.PORT || '5000', 10), name: process.env.APP_NAME || 'PHUHOAFOOD' },
    db: { url: process.env.DATABASE_URL! },
    jwt: {
      accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
      refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
      activationSecret: process.env.ACTIVATION_SECRET,
      accessTokenExpire: process.env.ACCESS_TOKEN_EXPIRE,
      refreshTokenExpire: process.env.REFRESH_TOKEN_EXPIRE,
    },
    swagger: {
      enabled: false,
      serverUrl: process.env.API_URL!,
      frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
    },
    cors: {
      origin: process.env.ALLOWED_ORIGINS?.split(',') || [
        'http://localhost:3000',
        'https://phf-prod.hiaivn.store'
      ],
    },
    env: 'production',
    telegram: {
      botToken: process.env.TELEGRAM_BOT_TOKEN!,
    },
  },
  uat: {
    app: { port: parseInt(process.env.PORT || '3001', 10), name: process.env.APP_NAME || 'PHUHOAFOOD' },
    db: { url: process.env.DATABASE_URL! },
    jwt: {
      accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
      refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
      activationSecret: process.env.ACTIVATION_SECRET,
      accessTokenExpire: process.env.ACCESS_TOKEN_EXPIRE,
      refreshTokenExpire: process.env.REFRESH_TOKEN_EXPIRE,
    },
    swagger: {
      enabled: true,
      serverUrl: `http://localhost:${process.env.PORT || 3001}`,
      frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
    },
    cors: {
      origin: process.env.ALLOWED_ORIGINS?.split(',') || [
        'http://localhost:3000',
        'https://phf-uat.hiaivn.store'
      ],
    },
    env: 'uat',
    telegram: {
      botToken: process.env.TELEGRAM_BOT_TOKEN!,
    },
  },
};

export default CONFIG[ENV];

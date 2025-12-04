import swaggerJSDoc, { Options } from 'swagger-jsdoc';
import config from './index';

const swaggerDefinition: Options['swaggerDefinition'] = {
  openapi: '3.0.0',
  info: {
    title: 'PHF Service API',
    version: '1.0.0',
    description: 'API documentation for the PHF Service microservice.',
    contact: {
      name: 'PHF',
      email: 'phf@phf.com',
    },
  },
  servers: [
    {
      url: `${config.swagger.serverUrl}/api/v1`,
      description: `${config.env || 'development'} server`,
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
};

const options: Options = {
  swaggerDefinition,
  // CRITICAL CHANGE: Update the path to look for TypeScript files.
  apis: ['./src/api/routes/*.ts'],
};

const swaggerSpec = swaggerJSDoc(options);

export default swaggerSpec;

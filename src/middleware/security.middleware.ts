import { Request, Response, NextFunction } from 'express';

export const securityHeaders = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains'
  );
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';"
  );
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'geolocation=(), microphone=(), camera=()'
  );

  next();
};

export const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || [
    'http://localhost:3000',
    'https://hiaivn.store'
  ],
  credentials: true,
  optionsSuccessStatus: 200,
};

export const preventParameterPollution = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Ensure query parameters are strings, not arrays
  for (const key in req.query) {
    if (Array.isArray(req.query[key])) {
      req.query[key] = (req.query[key] as string[])[0];
    }
  }

  next();
};

export const requestSizeLimit = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const contentLength = parseInt(req.headers['content-length'] || '0');
  const maxSize = 10 * 1024 * 1024; // 10MB

  if (contentLength > maxSize) {
    res.status(413).json({
      succeeded: false,
      message: 'Request entity too large',
      code: 'PAYLOAD_TOO_LARGE',
      data: null,
      errors: null,
    });
    return;
  }

  next();
};

export const validateContentType = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Only allow JSON for POST/PUT/PATCH requests
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    // Check if the request has a body
    const hasBody = req.body && Object.keys(req.body).length > 0;
    const contentLength = parseInt(req.headers['content-length'] || '0');

    // Debug: Log the request details

    // If there's no body or content-length is 0, skip content-type validation
    if (!hasBody && contentLength === 0) {
      return next();
    }

    // For requests that should have a body, validate content-type
    const contentType = req.headers['content-type'];

     if (!contentType ||(!contentType.includes('application/json') && !contentType.includes('multipart/form-data'))) {
      res.status(415).json({
        succeeded: false,
        message: 'Unsupported media type. Only application/json is allowed.',
        code: 'UNSUPPORTED_MEDIA_TYPE',
        data: null,
        errors: null,
      });
      return;
    }
  }

  next();
};

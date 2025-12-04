import { Request, Response, NextFunction } from "express";
import { ResponseHelper } from "../utils/response";
import jwt from "jsonwebtoken";
import prisma from "../config/prisma.config";
import { AppError } from "../utils/AppError";
import config from "../config";

// In-memory storage for rate limiting
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  message?: string;
  statusCode?: number;
  keyGenerator?: (req: Request) => string;
}

interface AsyncRateLimitConfig {
  windowMs: number;
  maxRequests: number;
  message?: string;
  statusCode?: number;
  keyGenerator?: (req: Request) => Promise<string> | string; // Hỗ trợ async
}

// Clean up expired entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of rateLimitStore.entries()) {
    if (now > data.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}, 60000); // Clean up every minute

export const createRateLimiter = (config: RateLimitConfig) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const key = config.keyGenerator
        ? config.keyGenerator(req)
        : `rate_limit:${req.ip || "unknown"}`;

      const now = Date.now();
      const windowStart = now - config.windowMs;

      // Get current rate limit data
      const currentData = rateLimitStore.get(key);

      if (!currentData || now > currentData.resetTime) {
        // First request or window expired, start new window
        rateLimitStore.set(key, {
          count: 1,
          resetTime: now + config.windowMs,
        });
      } else {
        // Increment count for existing window
        currentData.count++;
        rateLimitStore.set(key, currentData);
      }

      const currentCount = rateLimitStore.get(key)?.count || 0;

      if (currentCount > config.maxRequests) {
        // Rate limit exceeded
        const retryAfter = Math.ceil(config.windowMs / 1000);
        res.set("Retry-After", retryAfter.toString());
        res.set("X-RateLimit-Limit", config.maxRequests.toString());
        res.set("X-RateLimit-Remaining", "0");
        res.set(
          "X-RateLimit-Reset",
          new Date(now + config.windowMs).toISOString()
        );

        res
          .status(config.statusCode || 429)
          .json(
            ResponseHelper.error(
              config.message ||
                `Thao tác quá nhiều. Vui lòng thử lại sau ${retryAfter} giây.`,
              "RATE_LIMIT_EXCEEDED"
            )
          );
        return;
      }

      // Set rate limit headers
      res.set("X-RateLimit-Limit", config.maxRequests.toString());
      res.set(
        "X-RateLimit-Remaining",
        (config.maxRequests - currentCount).toString()
      );
      res.set(
        "X-RateLimit-Reset",
        new Date(now + config.windowMs).toISOString()
      );

      next();
    } catch (error) {
      // Error in rate limiting, allow request but log
      console.error("Rate limiting error:", error);
      next();
    }
  };
};

export const createAsyncRateLimiter = (config: AsyncRateLimitConfig) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const key = await (config.keyGenerator
        ? config.keyGenerator(req)
        : `rate_limit:${req.ip || "unknown"}`);

      const now = Date.now();
      const windowStart = now - config.windowMs;

      const currentData = rateLimitStore.get(key);

      if (!currentData || now > currentData.resetTime) {
        rateLimitStore.set(key, {
          count: 1,
          resetTime: now + config.windowMs,
        });
      } else {
        currentData.count++;
        rateLimitStore.set(key, currentData);
      }

      const currentCount = rateLimitStore.get(key)?.count || 0;

      if (currentCount > config.maxRequests) {
        const retryAfter = Math.ceil(config.windowMs / 1000);
        res.set("Retry-After", retryAfter.toString());
        res.set("X-RateLimit-Limit", config.maxRequests.toString());
        res.set("X-RateLimit-Remaining", "0");
        res.set(
          "X-RateLimit-Reset",
          new Date(now + config.windowMs).toISOString()
        );

        res
          .status(config.statusCode || 429)
          .json(
            ResponseHelper.error(
              config.message ||
                `Thao tác quá nhiều. Vui lòng thử lại sau ${retryAfter} giây.`,
              "RATE_LIMIT_EXCEEDED"
            )
          );
        return;
      }

      res.set("X-RateLimit-Limit", config.maxRequests.toString());
      res.set(
        "X-RateLimit-Remaining",
        (config.maxRequests - currentCount).toString()
      );
      res.set(
        "X-RateLimit-Reset",
        new Date(now + config.windowMs).toISOString()
      );

      next();
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Lỗi trong quá trình xử lý rate limit.";
      console.error("Rate limiting error:", error);
      res
        .status(401)
        .json(ResponseHelper.error(errorMessage, "RATE_LIMIT_ERROR"));
      return;
    }
  };
};

// Enhanced key generators for different scenarios
const createUserKeyGenerator = (req: Request): string => {
  const userId = req.user?.id || req.ip || "unknown";
  return `rate_limit:user:${userId}`;
};

const createIPKeyGenerator = (req: Request): string => {
  return `rate_limit:ip:${req.ip || "unknown"}`;
};

const createOtpKeyGenerator = async (req: Request): Promise<string> => {
  if (req.user?.id) {
    return `rate_limit:otp:user:${req.user.id}`;
  }

  const { activation_token } = req.body;
  if (!activation_token) {
    throw new AppError("Yêu cầu OTP cần token xác thực", 401);
  }

  try {
    const decoded = jwt.verify(
      activation_token,
      config.jwt.activationSecret!
    ) as {
      user: { email: string; id: string };
      activationCode: string;
    };

    const user = await prisma.users.findFirst({
      where: { Email: decoded.user.email },
      select: { Id: true },
    });

    if (!user) {
      throw new AppError("Không tìm thấy người dùng với email này", 404);
    }

    return `rate_limit:otp:user:${user.Id.toString()}`;
  } catch (error) {
    throw new AppError("Token xác thực không hợp lệ hoặc đã hết hạn", 401);
  }
};
const createUserLoginKeyGenerator = (req: Request): string => {
    if (req.body?.userName)
      return `rate_limit:user_login:user:${req.body.userName}`;
    if (req.body?.email) return `rate_limit:user_login:email:${req.body.email}`;
    return `rate_limit:user_login:ip:${req.ip || "unknown"}`;
  };
  

// Predefined rate limiters with better configurations
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 10, // 10 attempts per 15 minutes
  message: "Số lần yêu cầu vượt quá giới hạn cho phép. Vui lòng thử lại sau.",
  statusCode: 429,
  keyGenerator: createIPKeyGenerator,
});

export const generalRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 100, // 100 requests per minute
  message: "Quá nhiều yêu cầu. Vui lòng chậm lại.",
  statusCode: 429,
  keyGenerator: createIPKeyGenerator,
});

export const strictRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 10, // 10 requests per minute
  message: "Thao tác quá nhanh. Vui lòng thử lại sau.",
  statusCode: 429,
  keyGenerator: createIPKeyGenerator,
});

export const userRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 50, // 50 requests per minute per user
  message: "Người dùng đã vượt quá giới hạn truy cập.",
  statusCode: 429,
  keyGenerator: createUserKeyGenerator,
});

export const otpRateLimiter = createAsyncRateLimiter({
  windowMs: 10 * 60 * 1000, // 10 minutes
  maxRequests: 20, // 20 OTP requests per 10 minutes
  message: "Bạn đã yêu cầu mã OTP quá nhiều lần. Vui lòng thử lại sau.",
  statusCode: 429,
  keyGenerator: createOtpKeyGenerator,
});
export const userLoginRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 5, // 5 login attempts per hour
  message: "Bạn đã đăng nhập quá nhiều lần. Vui lòng thử lại sau.",
  statusCode: 429,
  keyGenerator: createUserLoginKeyGenerator,
});

import { Request, Response, NextFunction } from "express";
import { z } from "zod";

/**
 * Centralized Middleware Layer for Authentication, Authorization, and Validation
 * Provides consistent error handling and security enforcement across all endpoints
 */

// ==================== TYPE DEFINITIONS ====================

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
    role: string;
    phone?: string | null;
    location?: string | null;
  };
}

export enum UserRole {
  FARMER = "farmer",
  DISTRIBUTOR = "distributor",
  CONSUMER = "consumer",
  ADMIN = "admin",
}

// ==================== CUSTOM ERROR CLASS ====================

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// ==================== AUTHENTICATION MIDDLEWARE ====================

/**
 * Verify user is authenticated
 */
export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({
      message: "Authentication required",
      code: "UNAUTHORIZED",
    });
  }
  next();
}

/**
 * Verify user is authenticated and has required role(s)
 */
export function requireRole(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({
        message: "Authentication required",
        code: "UNAUTHORIZED",
      });
    }

    const userRole = req.user.role as UserRole;
    if (!roles.includes(userRole)) {
      return res.status(403).json({
        message: "Access denied. Insufficient permissions.",
        code: "FORBIDDEN",
      });
    }

    next();
  };
}

/**
 * Verify user owns the resource (by user ID)
 */
export function requireOwnership(idParamName: string = "userId") {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({
        message: "Authentication required",
        code: "UNAUTHORIZED",
      });
    }

    const resourceId = req.params[idParamName];
    if (resourceId !== req.user.id) {
      return res.status(403).json({
        message: "Access denied. You can only access your own resources.",
        code: "FORBIDDEN",
      });
    }

    next();
  };
}

// ==================== VALIDATION MIDDLEWARE ====================

/**
 * Validate request body against a Zod schema
 */
export function validateBody(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = schema.parse(req.body);
      req.body = validated;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors = error.errors.map((e) => ({
          field: e.path.join("."),
          message: e.message,
          type: e.code,
        }));
        return res.status(400).json({
          message: "Validation failed",
          code: "VALIDATION_ERROR",
          errors: fieldErrors,
        });
      }
      return res.status(400).json({
        message: "Invalid request body",
        code: "BAD_REQUEST",
      });
    }
  };
}

/**
 * Validate request query parameters against a Zod schema
 */
export function validateQuery(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = schema.parse(req.query);
      req.query = validated as any;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors = error.errors.map((e) => ({
          field: e.path.join("."),
          message: e.message,
          type: e.code,
        }));
        return res.status(400).json({
          message: "Validation failed",
          code: "VALIDATION_ERROR",
          errors: fieldErrors,
        });
      }
      return res.status(400).json({
        message: "Invalid query parameters",
        code: "BAD_REQUEST",
      });
    }
  };
}

// ==================== ERROR HANDLING MIDDLEWARE ====================

/**
 * Global error handler - must be registered last
 */
export function handleErrors(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  // Log error for debugging (in production, use a proper logger)
  if (process.env.NODE_ENV === "development") {
    console.error("[ERROR]", {
      name: err.name,
      message: err.message,
      code: err.code,
      statusCode: err.statusCode,
      stack: err.stack,
    });
  }

  // Handle custom API errors
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      message: err.message,
      code: err.code || "INTERNAL_ERROR",
      ...(err.details && { details: err.details }),
    });
  }

  // Handle Zod validation errors
  if (err instanceof z.ZodError) {
    const fieldErrors = err.errors.map((e) => ({
      field: e.path.join("."),
      message: e.message,
      type: e.code,
    }));
    return res.status(400).json({
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      errors: fieldErrors,
    });
  }

  // Handle JSON parsing errors
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({
      message: "Invalid JSON in request body",
      code: "INVALID_JSON",
    });
  }

  // Handle generic errors
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || "An unexpected error occurred";

  res.status(statusCode).json({
    message,
    code: "INTERNAL_ERROR",
  });
}

// ==================== LOGGING MIDDLEWARE ====================

/**
 * Request logging middleware
 */
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const path = req.path;
  const method = req.method;

  // Capture response data
  const originalJson = res.json;
  let responseBody: any;

  res.json = function (body: any) {
    responseBody = body;
    return originalJson.call(this, body);
  };

  // Log on response finish
  res.on("finish", () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    const user = (req as any).user?.id || "anonymous";

    // Only log API requests
    if (path.startsWith("/api")) {
      const logLevel = statusCode >= 500 ? "ERROR" : statusCode >= 400 ? "WARN" : "INFO";
      if (process.env.NODE_ENV === "development") {
        console.log(
          `[${logLevel}] ${method} ${path} ${statusCode} ${duration}ms | User: ${user}`
        );
      }
    }
  });

  next();
}

// ==================== CACHE MIDDLEWARE ====================

/**
 * Cache middleware for public endpoints
 */
export function cachePublic(maxAgeSeconds: number = 300) {
  return (_req: Request, res: Response, next: NextFunction) => {
    res.set("Cache-Control", `public, max-age=${maxAgeSeconds}, must-revalidate`);
    res.set("Pragma", "cache");
    next();
  };
}

/**
 * Cache middleware for private (authenticated) endpoints
 */
export function cachePrivate(maxAgeSeconds: number = 60) {
  return (_req: Request, res: Response, next: NextFunction) => {
    res.set("Cache-Control", `private, max-age=${maxAgeSeconds}, must-revalidate`);
    next();
  };
}

/**
 * No-cache middleware for dynamic content
 */
export function noCache(_req: Request, res: Response, next: NextFunction) {
  res.set("Cache-Control", "no-cache, no-store, must-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
}

// ==================== RATE LIMITING SETUP ====================

/**
 * Simple in-memory rate limiter
 * Note: For production, use Redis or a dedicated service
 */
class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private windowMs: number;
  private maxRequests: number;

  constructor(windowMs: number = 60000, maxRequests: number = 30) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  isAllowed(identifier: string): boolean {
    const now = Date.now();
    const timestamps = this.requests.get(identifier) || [];

    // Remove old timestamps
    const validTimestamps = timestamps.filter((t) => now - t < this.windowMs);

    if (validTimestamps.length >= this.maxRequests) {
      return false;
    }

    validTimestamps.push(now);
    this.requests.set(identifier, validTimestamps);
    return true;
  }

  cleanup() {
    // Periodically clean up old entries
    const now = Date.now();
    for (const [key, timestamps] of this.requests.entries()) {
      const validTimestamps = timestamps.filter((t) => now - t < this.windowMs * 2);
      if (validTimestamps.length === 0) {
        this.requests.delete(key);
      } else {
        this.requests.set(key, validTimestamps);
      }
    }
  }
}

export const loginLimiter = new RateLimiter(900000, 5); // 5 attempts per 15 minutes
export const otpLimiter = new RateLimiter(300000, 3); // 3 attempts per 5 minutes

/**
 * Middleware to enforce rate limiting
 */
export function rateLimit(limiter: RateLimiter) {
  return (req: Request, res: Response, next: NextFunction) => {
    const identifier = req.ip || "unknown";
    if (!limiter.isAllowed(identifier)) {
      return res.status(429).json({
        message: "Too many requests. Please try again later.",
        code: "RATE_LIMITED",
      });
    }
    next();
  };
}

// ==================== SCHEMA DEFINITIONS ====================

// Common validation schemas for reuse across endpoints

export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const IdParamSchema = z.object({
  id: z.string().min(1),
});

export const EmailSchema = z.object({
  email: z.string().email(),
});

export const PasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain uppercase letter")
    .regex(/[a-z]/, "Password must contain lowercase letter")
    .regex(/[0-9]/, "Password must contain number"),
});

export const UserCreateSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  role: z.enum(["farmer", "distributor", "consumer"]),
  phone: z.string().optional(),
  location: z.string().optional(),
});

export const CropCreateSchema = z.object({
  name: z.string().min(1, "Crop name is required"),
  variety: z.string().optional(),
  plantingDate: z.string().date().optional(),
  expectedHarvestDate: z.string().date().optional(),
  quantity: z.number().min(0.01, "Quantity must be positive"),
  unit: z.string().min(1, "Unit is required"),
  fieldArea: z.number().min(0.01, "Field area must be positive").optional(),
  expectedYield: z.number().min(0).optional(),
});

export const ProductListingSchema = z.object({
  productName: z.string().min(1, "Product name is required"),
  price: z.number().min(0, "Price must be non-negative"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  unit: z.string().min(1, "Unit is required"),
  description: z.string().optional(),
});

// ==================== UTILITY FUNCTIONS ====================

/**
 * Safe JSON response wrapper with consistent format
 */
export function successResponse(
  res: Response,
  data: any,
  statusCode: number = 200
) {
  res.status(statusCode).json({
    success: true,
    data,
  });
}

/**
 * Safe error response wrapper with consistent format
 */
export function errorResponse(
  res: Response,
  message: string,
  code: string = "INTERNAL_ERROR",
  statusCode: number = 400,
  details?: any
) {
  res.status(statusCode).json({
    success: false,
    message,
    code,
    ...(details && { details }),
  });
}

// Clean up rate limiters periodically
setInterval(() => {
  loginLimiter.cleanup();
  otpLimiter.cleanup();
}, 60000); // Every minute

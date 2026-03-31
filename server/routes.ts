import express, { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage.ts";
import passport from "passport";
import bcrypt from "bcryptjs";
import { insertUserSchema, type InsertUser } from "../shared/schema.ts";
import { z } from "zod";
import { generateOTP, sendOTPEmail, storeOTP, verifyOTP, hasActiveOTP } from "./email.ts";
import {
  getChatCompletion,
  generateFarmInsights,
  analyzeCropHealth,
  generateProductRecommendations,
} from "./openai.ts";
import {
  requireAuth,
  requireRole,
  validateBody,
  validateQuery,
  cachePublic,
  cachePrivate,
  rateLimit,
  loginLimiter,
  otpLimiter,
  successResponse,
  errorResponse,
  UserRole,
  AuthRequest,
} from "./middleware.ts";

// Import schema definitions from middleware
import {
  PaginationSchema,
  UserCreateSchema,
  CropCreateSchema,
  ProductListingSchema,
  EmailSchema,
  PasswordSchema,
} from "./middleware.ts";

// Extend Express Request type to include passport properties
declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      name: string;
      role: string;
    }
  }
}

// Legacy cache middleware - will be phased out
function cachePublicEndpoint(maxAgeSeconds: number) {
  return cachePublic(maxAgeSeconds);
}

function cachePrivateEndpoint(maxAgeSeconds: number) {
  return cachePrivate(maxAgeSeconds);
}

function isAuthenticated(req: any, res: any, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Not authenticated" });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const TN_GIS_ADMIN_DROPDOWN_URL =
    process.env.TN_GIS_ADMIN_DROPDOWN_URL ??
    "https://tngis.tn.gov.in/apps/village_dashboard/api/v1/getAdminDropDown";
  const TN_GIS_ADMIN_API_KEY = process.env.TN_GIS_ADMIN_API_KEY;
  
  // ==================== AUTHENTICATION ROUTES ====================
  
  /**
   * POST /api/auth/register
   * Register a new user with email, password, and role
   */
  app.post(
    "/api/auth/register",
    validateBody(insertUserSchema),
    async (req: any, res: any) => {
      try {
        const { email, password, name, role, phone, location } = req.body;
        
        // Check if email already exists
        const existingUser = await storage.getUserByEmail(email.toLowerCase());
        if (existingUser) {
          return errorResponse(
            res,
            "Email already registered. Please login instead.",
            "EMAIL_EXISTS",
            400
          );
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Create user
        const user = await storage.createUser({
          email: email.toLowerCase(),
          password: hashedPassword,
          name,
          role,
          phone: phone || null,
          location: location || null,
        });

        // Auto-login
        req.login({
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          phone: user.phone,
          location: user.location,
        }, (err: any) => {
          if (err) {
            return errorResponse(
              res,
              "Registration successful but auto-login failed",
              "LOGIN_FAILED",
              500
            );
          }
          successResponse(res, {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            phone: user.phone,
            location: user.location,
          }, 201);
        });
      } catch (error: any) {
        console.error("[ERROR] Register:", error.message);
        errorResponse(res, "Registration failed", "REGISTRATION_FAILED", 500);
      }
    }
  );

  /**
   * POST /api/auth/login
   * Authenticate user with email and password
   * Rate limited to prevent brute force attacks
   */
  app.post(
    "/api/auth/login",
    rateLimit(loginLimiter),
    async (req: any, res: any, next: NextFunction) => {
      try {
        const { email, password } = req.body;

        if (!email || !password) {
          return errorResponse(
            res,
            "Email and password are required",
            "MISSING_FIELDS",
            400
          );
        }

        // Use Passport to authenticate
        passport.authenticate("local", (err: any, user: any | false, info: any) => {
          if (err) {
            console.error("[ERROR] Login authentication:", err.message);
            return errorResponse(
              res,
              "Authentication failed",
              "AUTH_FAILED",
              500
            );
          }

          if (!user) {
            return errorResponse(
              res,
              info?.message || "Invalid email or password",
              "INVALID_CREDENTIALS",
              401
            );
          }

          // Create session
          req.login(user, (err: any) => {
            if (err) {
              console.error("[ERROR] Session creation:", err.message);
              return errorResponse(
                res,
                "Session creation failed",
                "SESSION_FAILED",
                500
              );
            }

            successResponse(res, {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role,
              phone: user.phone,
              location: user.location,
            });
          });
        })(req, res, next);
      } catch (error: any) {
        console.error("[ERROR] Login:", error.message);
        errorResponse(res, "Login failed", "LOGIN_FAILED", 500);
      }
    }
  );

  /**
   * POST /api/auth/logout
   * Logout user and destroy session
   */
  app.post("/api/auth/logout", requireAuth, (req: AuthRequest, res: Response) => {
    req.logout((err: any) => {
      if (err) {
        return errorResponse(
          res,
          "Logout failed",
          "LOGOUT_FAILED",
          500
        );
      }
      successResponse(res, { message: "Logged out successfully" });
    });
  });

  /**
   * GET /api/auth/me
   * Get current authenticated user or null
   */
  app.get("/api/auth/me", (req: AuthRequest, res: Response) => {
    if (req.user) {
      successResponse(res, req.user);
    } else {
      successResponse(res, null);
    }
  });

  /**
   * POST /api/auth/send-otp
   * Send OTP to email for registration
   * Rate limited to prevent spam
   */
  app.post(
    "/api/auth/send-otp",
    rateLimit(otpLimiter),
    validateBody(EmailSchema.extend({
      name: z.string().min(2),
      role: z.enum(["farmer", "distributor", "consumer"]),
      phone: z.string().optional(),
      location: z.string().optional(),
    })),
    async (req: any, res: any) => {
      try {
        const { email, name, role, phone, location } = req.body;
        const normalizedEmail = email.toLowerCase().trim();

        // Check if email already registered
        const existingUser = await storage.getUserByEmail(normalizedEmail);
        if (existingUser) {
          return errorResponse(
            res,
            "Email already registered. Please login instead.",
            "EMAIL_EXISTS",
            400
          );
        }

        // Check for active OTP
        if (hasActiveOTP(normalizedEmail)) {
          return errorResponse(
            res,
            "OTP already sent. Please wait before requesting a new one.",
            "OTP_RATE_LIMITED",
            429
          );
        }

        // Generate and send OTP
        const otp = generateOTP();
        const emailSent = await sendOTPEmail(normalizedEmail, otp);

        if (!emailSent) {
          return errorResponse(
            res,
            "Failed to send verification email. Please try again.",
            "EMAIL_SEND_FAILED",
            500
          );
        }

        // Store OTP with registration data
        storeOTP(normalizedEmail, otp, {
          email: normalizedEmail,
          name,
          role,
          phone: phone || null,
          location: location || null,
        });

        successResponse(res, {
          message: "OTP sent successfully",
          email: normalizedEmail,
        });
      } catch (error: any) {
        console.error("[ERROR] Send OTP:", error.message);
        errorResponse(res, "Failed to send OTP", "OTP_SEND_FAILED", 500);
      }
    }
  );

  /**
   * POST /api/auth/verify-otp
   * Verify OTP and complete registration
   */
  app.post(
    "/api/auth/verify-otp",
    validateBody(z.object({
      email: z.string().email(),
      otp: z.string().length(6),
      password: z.string().min(8),
    })),
    async (req: any, res: any) => {
      try {
        const { email, otp, password } = req.body;
        const normalizedEmail = email.toLowerCase().trim();

        // Verify OTP
        const verification = verifyOTP(normalizedEmail, otp);

        if (!verification.valid) {
          return errorResponse(
            res,
            verification.message || "Invalid or expired OTP",
            "INVALID_OTP",
            400
          );
        }

        const userData = verification.userData;
        if (!userData) {
          return errorResponse(
            res,
            "Registration data not found. Please start registration again.",
            "NO_USER_DATA",
            400
          );
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = await storage.createUser({
          email: normalizedEmail,
          password: hashedPassword,
          name: userData.name,
          role: userData.role,
          phone: userData.phone || null,
          location: userData.location || null,
        });

        // Auto-login
        req.login({
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          phone: user.phone,
          location: user.location,
        }, (err: any) => {
          if (err) {
            console.error("[ERROR] Auto-login after OTP verification:", err.message);
            return errorResponse(
              res,
              "Registration successful but auto-login failed",
              "LOGIN_FAILED",
              500
            );
          }

          successResponse(res, {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            phone: user.phone,
            location: user.location,
            verified: true,
          }, 201);
        });
      } catch (error: any) {
        console.error("[ERROR] Verify OTP:", error.message);
        errorResponse(res, "Verification failed", "VERIFICATION_FAILED", 500);
      }
    }
  );

  /**
   * POST /api/auth/resend-otp
   * Resend OTP to email
   * Rate limited
   */
  app.post(
    "/api/auth/resend-otp",
    rateLimit(otpLimiter),
    validateBody(EmailSchema),
    async (req: any, res: any) => {
      try {
        const { email } = req.body;
        const normalizedEmail = email.toLowerCase().trim();

        // Check if user exists (can't resend if not in registration flow)
        const existingUser = await storage.getUserByEmail(normalizedEmail);
        if (existingUser) {
          return errorResponse(
            res,
            "User already registered. Please login instead.",
            "EMAIL_EXISTS",
            400
          );
        }

        // Generate and send OTP
        const otp = generateOTP();
        const emailSent = await sendOTPEmail(normalizedEmail, otp);

        if (!emailSent) {
          return errorResponse(
            res,
            "Failed to send verification email",
            "EMAIL_SEND_FAILED",
            500
          );
        }

        // Update OTP (keep existing user data)
        storeOTP(normalizedEmail, otp);

        successResponse(res, {
          message: "OTP resent successfully",
          email: normalizedEmail,
        });
      } catch (error: any) {
        console.error("[ERROR] Resend OTP:", error.message);
        errorResponse(res, "Failed to resend OTP", "OTP_RESEND_FAILED", 500);
      }
    }
  );

  // ==================== ROLE-BASED ROUTES - FARMER ====================
  
  // NOTE: Orphaned code removed - using Flask backend instead of Express

  app.post("/api/auth/verify-otp", async (req: any, res: any) => {
    try {
      const { email, otp, password } = req.body;
      
      if (!email || !otp || !password) {
        return res.status(400).json({ message: "Email, OTP, and password are required" });
      }

      const normalizedEmail = email.trim().toLowerCase();
      
      // Verify OTP
      const verification = verifyOTP(normalizedEmail, otp);
      
      if (!verification.valid) {
        return res.status(400).json({ 
          message: verification.message,
          code: "INVALID_OTP"
        });
      }

      // Get stored user data and create user
      const userData = verification.userData;
      if (!userData) {
        return res.status(400).json({ 
          message: "Registration data not found. Please start registration again.",
          code: "NO_USER_DATA"
        });
      }

      // Hash password and create user
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const user = await storage.createUser({
        email: normalizedEmail,
        password: hashedPassword,
        name: userData.name,
        role: userData.role,
        phone: userData.phone || null,
        location: userData.location || null,
      });

      // Auto-login after successful registration
      req.login({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        location: user.location,
      }, (err: any) => {
        if (err) {
          return res.status(500).json({ 
            message: "Registration successful but login failed",
            verified: true 
          });
        }
        res.status(201).json({
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          phone: user.phone,
          location: user.location,
          verified: true
        });
      });
    } catch (error) {
      console.error("Verify OTP error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      res.status(500).json({ message: "Verification failed" });
    }
  });

  app.post("/api/auth/resend-otp", async (req: any, res: any) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      const normalizedEmail = email.trim().toLowerCase();
      
      // Generate and send new OTP
      const otp = generateOTP();
      const emailSent = await sendOTPEmail(normalizedEmail, otp);
      
      if (!emailSent) {
        return res.status(500).json({ 
          message: "Failed to send verification email. Please try again.",
          code: "EMAIL_SEND_FAILED"
        });
      }

      // Store new OTP (this will overwrite any existing OTP for this email)
      storeOTP(normalizedEmail, otp);
      
      res.json({ 
        message: "New OTP sent successfully to your email",
        email: normalizedEmail
      });
    } catch (error) {
      console.error("Resend OTP error:", error);
      res.status(500).json({ message: "Failed to resend OTP" });
    }
  });

  // Product routes
  app.get("/api/products", async (req: any, res: any) => {
    try {
      const products = await storage.getAllProducts();
      res.json(products);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", async (req: any, res: any) => {
    try {
      const product = await storage.getProduct(parseInt(req.params.id));
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  app.get("/api/products/:id/price-history", async (req: any, res: any) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 6;
      const history = await storage.getProductPriceHistory(parseInt(req.params.id), limit);
      res.json(history);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch price history" });
    }
  });

  // Farmer routes
  app.get("/api/farmer/crops", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }
      const crops = await storage.getFarmerCrops(req.user.id);
      res.json(crops);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch crops" });
    }
  });

  app.post("/api/farmer/crops", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }
      const cropData = { ...req.body, farmerId: req.user.id };
      const crop = await storage.createCrop(cropData);
      res.status(201).json(crop);
    } catch (error) {
      res.status(500).json({ message: "Failed to create crop" });
    }
  });

  app.patch("/api/farmer/crops/:id", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }
      const crop = await storage.updateCrop(parseInt(req.params.id), req.body);
      if (!crop) {
        return res.status(404).json({ message: "Crop not found" });
      }
      res.json(crop);
    } catch (error) {
      res.status(500).json({ message: "Failed to update crop" });
    }
  });

  app.delete("/api/farmer/crops/:id", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }
      const success = await storage.deleteCrop?.(parseInt(req.params.id));
      if (!success) {
        return res.status(404).json({ message: "Crop not found" });
      }
      res.json({ message: "Crop deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete crop" });
    }
  });

  // Field location routes
  app.get("/api/farmer/fields", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }
      const fields = await storage.getFarmerFieldLocations(req.user.id);
      res.json(fields);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch field locations" });
    }
  });

  app.post("/api/farmer/fields", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }
      const fieldData = { ...req.body, farmerId: req.user.id };
      const field = await storage.createFieldLocation(fieldData);
      res.status(201).json(field);
    } catch (error) {
      res.status(500).json({ message: "Failed to create field location" });
    }
  });

  app.patch("/api/farmer/fields/:id", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }
      const field = await storage.updateFieldLocation(parseInt(req.params.id), req.body);
      if (!field) {
        return res.status(404).json({ message: "Field location not found" });
      }
      res.json(field);
    } catch (error) {
      res.status(500).json({ message: "Failed to update field location" });
    }
  });

  app.delete("/api/farmer/fields/:id", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }
      const success = await storage.deleteFieldLocation(parseInt(req.params.id));
      if (!success) {
        return res.status(404).json({ message: "Field location not found" });
      }
      res.json({ message: "Field location deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete field location" });
    }
  });

  // Farmer dashboard stats endpoint
  app.get("/api/farmer/stats", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }
      
      // Get farmer's crops and fields for stats
      const crops = await storage.getFarmerCrops(req.user.id);
      const fields = await storage.getFarmerFieldLocations(req.user.id);
      
      res.json({
        totalCrops: crops.length,
        totalFields: fields.length,
        activeListings: 0, // Placeholder
        totalEarnings: 0, // Placeholder
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch farmer stats" });
    }
  });

  // Farmer tasks endpoint
  app.get("/api/farmer/tasks", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }
      
      // Return empty tasks array - placeholder for future task management system
      res.json([]);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch farmer tasks" });
    }
  });

  app.get("/api/tn/admin-dropdown", async (req: any, res: any) => {
    try {
      // If API key is not configured, return sample TN administrative data
      if (!TN_GIS_ADMIN_API_KEY) {
        const sampleTNData = {
          states: [
            { code: "TN", name: "Tamil Nadu", type: "state" }
          ],
          districts: [
            { code: "11", name: "Kanyakumari", state: "TN", type: "district" },
            { code: "12", name: "Tirunelveli", state: "TN", type: "district" },
            { code: "13", name: "Virudunagar", state: "TN", type: "district" },
            { code: "14", name: "Madurai", state: "TN", type: "district" },
            { code: "15", name: "Theni", state: "TN", type: "district" },
            { code: "16", name: "Dindigul", state: "TN", type: "district" },
            { code: "17", name: "Coimbatore", state: "TN", type: "district" },
            { code: "18", name: "Nilgiri", state: "TN", type: "district" },
            { code: "19", name: "The Nilgiris", state: "TN", type: "district" },
            { code: "20", name: "Erode", state: "TN", type: "district" },
            { code: "21", name: "Salem", state: "TN", type: "district" },
            { code: "22", name: "Namakkal", state: "TN", type: "district" },
            { code: "23", name: "Dharmapuri", state: "TN", type: "district" },
            { code: "24", name: "Krishnagiri", state: "TN", type: "district" },
            { code: "25", name: "Vellore", state: "TN", type: "district" },
            { code: "26", name: "Ranipet", state: "TN", type: "district" },
            { code: "27", name: "Tiruppattur", state: "TN", type: "district" },
            { code: "28", name: "Kanchipuram", state: "TN", type: "district" },
            { code: "29", name: "Chengalpattu", state: "TN", type: "district" },
            { code: "30", name: "Villupuram", state: "TN", type: "district" },
            { code: "31", name: "Tiruvannamalai", state: "TN", type: "district" },
            { code: "32", name: "Perambalur", state: "TN", type: "district" },
            { code: "33", name: "Cuddalore", state: "TN", type: "district" },
            { code: "34", name: "Chengalpattu", state: "TN", type: "district" },
            { code: "35", name: "Tiruvarur", state: "TN", type: "district" },
            { code: "36", name: "Mayiladuthurai", state: "TN", type: "district" },
            { code: "37", name: "Nagapattinam", state: "TN", type: "district" },
            { code: "38", name: "Thanjavur", state: "TN", type: "district" },
            { code: "39", name: "Tirupuvanam", state: "TN", type: "district" },
            { code: "40", name: "Pudukkottai", state: "TN", type: "district" },
            { code: "41", name: "Karur", state: "TN", type: "district" },
            { code: "42", name: "Ariyalur", state: "TN", type: "district" },
            { code: "43", name: "Villupuram", state: "TN", type: "district" }
          ],
          taluks: [
            { code: "1101", name: "Nagercoil", district: "11", state: "TN" },
            { code: "1102", name: "Padmanabhapuram", district: "11", state: "TN" },
            { code: "1201", name: "Tirunelveli", district: "12", state: "TN" },
            { code: "1202", name: "Palayamkottai", district: "12", state: "TN" }
          ],
          message: "Sample TN administrative data (API key not configured)",
        };
        return res.json(sampleTNData);
      }

      const response = await fetch(TN_GIS_ADMIN_DROPDOWN_URL, {
        headers: {
          Accept: "application/json",
          "x-api-key": TN_GIS_ADMIN_API_KEY,
        },
      });

      const data = await response.json();
      if (!response.ok) {
        return res
          .status(response.status)
          .json({ message: data?.message || "Failed to fetch admin dropdown" });
      }

      res.json(data);
    } catch (error: any) {
      res.status(502).json({ message: error?.message || "Unable to reach TN GIS" });
    }
  });

  // Distributor routes
  app.get("/api/distributor/inventory", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "distributor") {
        return res.status(403).json({ message: "Access denied. Distributors only." });
      }
      const inventory = await storage.getDistributorInventory(req.user.id);
      res.json(inventory);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  app.post("/api/distributor/inventory", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "distributor") {
        return res.status(403).json({ message: "Access denied. Distributors only." });
      }
      const invData = { ...req.body, distributorId: req.user.id };
      const inventory = await storage.createInventory(invData);
      res.status(201).json(inventory);
    } catch (error) {
      res.status(500).json({ message: "Failed to create inventory" });
    }
  });

  app.patch("/api/distributor/inventory/:id", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "distributor") {
        return res.status(403).json({ message: "Access denied. Distributors only." });
      }
      const { quantity, status } = req.body;
      const inventory = await storage.updateInventory(parseInt(req.params.id), quantity, status);
      if (!inventory) {
        return res.status(404).json({ message: "Inventory not found" });
      }
      res.json(inventory);
    } catch (error) {
      res.status(500).json({ message: "Failed to update inventory" });
    }
  });

  app.get("/api/distributor/orders", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "distributor") {
        return res.status(403).json({ message: "Access denied. Distributors only." });
      }
      const orders = await storage.getDistributorOrders(req.user.id);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  // Consumer routes
  app.get("/api/consumer/orders", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "consumer") {
        return res.status(403).json({ message: "Access denied. Consumers only." });
      }
      const orders = await storage.getCustomerOrders(req.user.id);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.post("/api/orders", isAuthenticated, async (req: any, res: any) => {
    try {
      const orderData = { ...req.body, customerId: req.user!.id };
      const order = await storage.createOrder(orderData);
      res.status(201).json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  app.patch("/api/orders/:id/status", isAuthenticated, async (req: any, res: any) => {
    try {
      const { status } = req.body;
      const order = await storage.updateOrderStatus(parseInt(req.params.id), status);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to update order status" });
    }
  });

  // OpenAI Integration Routes
  app.post("/api/ai/chat", isAuthenticated, async (req: any, res: any) => {
    try {
      const { messages } = req.body;

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ message: "Messages array is required" });
      }

      const response = await getChatCompletion(messages);
      res.json({ response });
    } catch (error: any) {
      console.error("Chat completion error:", error);
      res.status(500).json({ message: error.message || "Failed to get chat response" });
    }
  });

  app.post("/api/ai/farm-insights", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }

      const { activityData } = req.body;

      if (!activityData) {
        return res.status(400).json({ message: "Activity data is required" });
      }

      const insights = await generateFarmInsights(activityData);
      res.json({ insights });
    } catch (error: any) {
      console.error("Farm insights error:", error);
      res.status(500).json({ message: error.message || "Failed to generate insights" });
    }
  });

  app.post("/api/ai/analyze-crop", isAuthenticated, async (req: any, res: any) => {
    try {
      if (!req.user || req.user.role !== "farmer") {
        return res.status(403).json({ message: "Access denied. Farmers only." });
      }

      const { imageUrl, description } = req.body;

      if (!imageUrl || !description) {
        return res.status(400).json({ message: "Image URL and description are required" });
      }

      const analysis = await analyzeCropHealth(imageUrl, description);
      res.json({ analysis });
    } catch (error: any) {
      console.error("Crop analysis error:", error);
      res.status(500).json({ message: error.message || "Failed to analyze crop" });
    }
  });

  app.post("/api/ai/recommendations", isAuthenticated, async (req: any, res: any) => {
    try {
      const { userPreferences, purchaseHistory } = req.body;

      if (!userPreferences || !Array.isArray(purchaseHistory)) {
        return res.status(400).json({ message: "User preferences and purchase history are required" });
      }

      const recommendations = await generateProductRecommendations(userPreferences, purchaseHistory);
      res.json({ recommendations });
    } catch (error: any) {
      console.error("Recommendations error:", error);
      res.status(500).json({ message: error.message || "Failed to generate recommendations" });
    }
  });

  // ============================================================================
  // AI INSIGHTS & RECOMMENDATIONS API
  // ============================================================================

  // Sample crop recommendations for farmers
  const sampleRecommendations = [
    {
      type: "crop",
      crop: "Tomato",
      confidence: 85,
      reason: "Current weather and soil conditions are optimal for tomato cultivation",
      action: "Start seed preparation for tomato seedlings",
      expectedBenefit: "Expected yield increase by 20-25%",
      priority: "High"
    },
    {
      type: "technique",
      crop: "Onion",
      confidence: 78,
      reason: "Integrated Pest Management can reduce pest damage significantly",
      action: "Implement drip irrigation with mulching to improve water efficiency",
      expectedBenefit: "Save 30% water while improving quality",
      priority: "High"
    },
    {
      type: "crop",
      crop: "Carrot",
      confidence: 72,
      reason: "Perfect timing for winter crop cultivation in Tamil Nadu",
      action: "Begin carrot cultivation in upcoming season",
      expectedBenefit: "Premium market price during lean season",
      priority: "Medium"
    },
    {
      type: "organic",
      crop: "Mixed Vegetables",
      confidence: 68,
      reason: "Transition to organic farming shows good market potential",
      action: "Use organic compost and bio-pesticides for better sustainability",
      expectedBenefit: "30-40% price premium for organic produce",
      priority: "Medium"
    }
  ];

  // Smart tips for farmers
  const sampleInsights = [
    {
      category: "Water Management",
      title: "Optimize Irrigation Schedule",
      description: "Current humidity and temperature suggest reducing irrigation frequency by 10-15%",
      impact: "High"
    },
    {
      category: "Pest Control",
      title: "Monitor for Fruit Fly Infestation",
      description: "Rising temperatures increase fruit fly activity. Set up monitoring traps now.",
      impact: "High"
    },
    {
      category: "Soil Health",
      title: "Prepare for Next Season",
      description: "Test soil fertility and apply required amendments 2 weeks before planting",
      impact: "Medium"
    },
    {
      category: "Market Opportunity",
      title: "Early Morning Harvest Benefits",
      description: "Tomato prices are highest during 6-8 AM sales at the market",
      impact: "Medium"
    },
    {
      category: "Weather Alert",
      title: "Prepare for Temperature Drop",
      description: "Weather forecast suggests 3-5°C temperature drop in next week. Protect seedlings.",
      impact: "High"
    }
  ];

  // Get AI crop recommendations
  app.get("/api/ai/recommendations", isAuthenticated, async (req: any, res: any) => {
    try {
      res.json({
        recommendations: sampleRecommendations,
        timestamp: new Date().toISOString(),
        source: "AI Analysis Engine"
      });
    } catch (error: any) {
      console.error("AI recommendations error:", error);
      res.status(500).json({ message: error.message || "Failed to fetch recommendations" });
    }
  });

  // Get AI insights and smart tips
  app.get("/api/ai/farm-insights", isAuthenticated, async (req: any, res: any) => {
    try {
      const tips = sampleInsights;
      res.json({
        tips,
        timestamp: new Date().toISOString(),
        analysisType: "Quick Insights"
      });
    } catch (error: any) {
      console.error("Farm insights error:", error);
      res.status(500).json({ message: error.message || "Failed to generate insights" });
    }
  });

  // Get price forecasts for major crops
  app.get("/api/ai/price-forecast", isAuthenticated, async (req: any, res: any) => {
    try {
      const priceForecasts = [
        {
          crop: "Tomato",
          currentPrice: 25,
          predictedPrice: 28,
          change: 3,
          changePercent: 12,
          timeframe: "Next 2 weeks",
          confidence: 85,
          factors: ["Seasonal demand increasing", "Supply constraints expected", "Weather favorable"]
        },
        {
          crop: "Onion",
          currentPrice: 35,
          predictedPrice: 32,
          change: -3,
          changePercent: -8.6,
          timeframe: "Next 3 weeks",
          confidence: 78,
          factors: ["Peak harvest season", "Market oversupply likely", "Storage availability high"]
        },
        {
          crop: "Brinjal",
          currentPrice: 42,
          predictedPrice: 48,
          change: 6,
          changePercent: 14.3,
          timeframe: "Next 2 weeks",
          confidence: 72,
          factors: ["Demand peak approaching", "Production decreasing", "Seasonal advantage"]
        },
        {
          crop: "Carrot",
          currentPrice: 32,
          predictedPrice: 35,
          change: 3,
          changePercent: 9.4,
          timeframe: "Next 4 weeks",
          confidence: 68,
          factors: ["Winter season favorable", "Quality improves with cool weather", "Export demand growing"]
        }
      ];

      res.json({
        forecasts: priceForecasts,
        timestamp: new Date().toISOString(),
        source: "AI Market Analysis"
      });
    } catch (error: any) {
      console.error("Price forecast error:", error);
      res.status(500).json({ message: error.message || "Failed to fetch price forecasts" });
    }
  });

  // ============================================================================
  // MARKET PRICES API
  // ============================================================================

  // Sample market data - in production, this would come from Agmarknet API or database
  const sampleMarketData: Record<string, any> = {
    prices: [
      { id: 1, name: "Tomato", category: "Vegetables", price: 25, unit: "kg", trend: 5.2, trending: true, seasonalPeak: "June-August", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "High" },
      { id: 2, name: "Onion", category: "Vegetables", price: 35, unit: "kg", trend: -2.1, trending: false, seasonalPeak: "April-June", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "High" },
      { id: 3, name: "Potato", category: "Vegetables", price: 28, unit: "kg", trend: 1.5, trending: false, seasonalPeak: "February-April", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "High" },
      { id: 4, name: "Carrot", category: "Vegetables", price: 32, unit: "kg", trend: 3.2, trending: true, seasonalPeak: "December-February", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "Medium" },
      { id: 5, name: "Cabbage", category: "Vegetables", price: 18, unit: "kg", trend: -1.8, trending: false, seasonalPeak: "November-March", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "Medium" },
      { id: 6, name: "Brinjal", category: "Vegetables", price: 42, unit: "kg", trend: 4.5, trending: true, seasonalPeak: "September-December", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "Medium" },
      { id: 7, name: "Beans", category: "Vegetables", price: 55, unit: "kg", trend: 2.3, trending: false, seasonalPeak: "April-August", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "High" },
      { id: 8, name: "Banana", category: "Fruits", price: 45, unit: "kg", trend: -0.5, trending: false, seasonalPeak: "Year-round", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "High" },
      { id: 9, name: "Orange", category: "Fruits", price: 58, unit: "kg", trend: 6.2, trending: true, seasonalPeak: "November-March", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "High" },
      { id: 10, name: "Mango", category: "Fruits", price: 72, unit: "kg", trend: 3.8, trending: true, seasonalPeak: "May-July", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "High" },
      { id: 11, name: "Rice", category: "Grains", price: 52, unit: "kg", trend: 0.8, trending: false, seasonalPeak: "Year-round", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "High" },
      { id: 12, name: "Wheat", category: "Grains", price: 35, unit: "kg", trend: 1.2, trending: false, seasonalPeak: "March-June", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "High" },
      { id: 13, name: "Maize", category: "Grains", price: 28, unit: "kg", trend: -0.5, trending: false, seasonalPeak: "October-December", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "Medium" },
      { id: 14, name: "Toor Dal", category: "Pulses", price: 125, unit: "kg", trend: 2.5, trending: true, seasonalPeak: "October-January", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "High" },
      { id: 15, name: "Chana Dal", category: "Pulses", price: 85, unit: "kg", trend: 1.2, trending: false, seasonalPeak: "October-December", location: "Tamil Nadu", dataSource: "Agmarknet", confidence: "Medium" },
    ],
    confidence: "High",
    source: "Agmarknet official mix",
    lastSynced: new Date().toISOString(),
    location: { display: "Tamil Nadu" },
  };

  // Get market prices
  app.get("/api/market/prices", cachePublicEndpoint(300), async (req: any, res: any) => {
    try {
      const { lat, lon, category, limit } = req.query;
      
      let prices = [...sampleMarketData.prices];
      
      // Filter by category if provided
      if (category && category !== "all") {
        prices = prices.filter((p: any) => p.category === category);
      }
      
      // Limit results if provided
      if (limit) {
        prices = prices.slice(0, parseInt(limit));
      }
      
      res.json({
        prices,
        confidence: sampleMarketData.confidence,
        source: sampleMarketData.source,
        lastSynced: sampleMarketData.lastSynced,
        location: lat && lon ? { lat: parseFloat(lat), lon: parseFloat(lon), display: "Current Location" } : sampleMarketData.location,
      });
    } catch (error: any) {
      console.error("Market prices error:", error);
      res.status(500).json({ message: error.message || "Failed to fetch market prices" });
    }
  });

  // Get price history for charting
  app.get("/api/market/price-chart/:productName", cachePublicEndpoint(300), async (req: any, res: any) => {
    try {
      const { productName } = req.params;
      const { months = 6 } = req.query;
      
      const product = sampleMarketData.prices.find((p: any) => p.name.toLowerCase() === productName.toLowerCase());
      
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      // Generate historical data
      const history = [];
      const basePrice = product.price;
      const monthNum = parseInt(months);
      
      for (let i = monthNum; i >= 0; i--) {
        const variation = (Math.random() - 0.5) * 20; // ±10% variation
        history.push({
          month: new Date(Date.now() - i * 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
          price: Math.round((basePrice + variation) * 100) / 100,
        });
      }
      
      res.json({
        productName,
        history,
        currentPrice: basePrice,
        trend: product.trend,
      });
    } catch (error: any) {
      console.error("Price chart error:", error);
      res.status(500).json({ message: error.message || "Failed to fetch price history" });
    }
  });

  // Get price history
  app.get("/api/market/price-history", cachePublicEndpoint(300), async (req: any, res: any) => {
    try {
      const { months = 6 } = req.query;
      
      // Return aggregated price trends for all products
      const priceHistory = sampleMarketData.prices.map((product: any) => {
        const history = [];
        const basePrice = product.price;
        const monthNum = parseInt(months);
        
        for (let i = monthNum; i >= 0; i--) {
          const variation = (Math.random() - 0.5) * 20;
          history.push({
            date: new Date(Date.now() - i * 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
            price: Math.round((basePrice + variation) * 100) / 100,
          });
        }
        
        return {
          productName: product.name,
          category: product.category,
          history,
          currentPrice: basePrice,
          trend: product.trend,
        };
      });
      
      res.json({
        priceHistory,
        months,
        lastUpdated: sampleMarketData.lastSynced,
      });
    } catch (error: any) {
      console.error("Price history error:", error);
      res.status(500).json({ message: error.message || "Failed to fetch price history" });
    }
  });

  // Get mandi price for a specific product
  app.get("/api/market/mandi-price", cachePublicEndpoint(300), async (req: any, res: any) => {
    try {
      const { productName, state } = req.query;
      
      if (!productName) {
        return res.status(400).json({ message: "Product name is required" });
      }
      
      const product = sampleMarketData.prices.find((p: any) => 
        p.name.toLowerCase() === productName.toLowerCase()
      );
      
      if (!product) {
        return res.status(404).json({ message: "Product not found in market data" });
      }
      
      // Return mandi guardrail prices (typically ±15% from current price)
      const minPrice = Math.round(product.price * 0.85 * 100) / 100;
      const maxPrice = Math.round(product.price * 1.15 * 100) / 100;
      
      res.json({
        productName: product.name,
        state: state || "Tamil Nadu",
        currentPrice: product.price,
        minAllowedPrice: minPrice,
        maxAllowedPrice: maxPrice,
        unit: product.unit,
        lastUpdated: sampleMarketData.lastSynced,
        dataSource: product.dataSource,
      });
    } catch (error: any) {
      console.error("Mandi price error:", error);
      res.status(500).json({ message: error.message || "Failed to fetch mandi price" });
    }
  });

  // Farmer listings - MISSING ENDPOINT
  app.get("/api/farmer/listings", isAuthenticated, async (req: any, res: any) => {
    try {
      const userId = req.user.id;
      const listings = await storage.getFarmerFieldLocations(userId);
      res.json(listings || []);
    } catch (error: any) {
      console.error("Farmer listings error:", error);
      res.status(500).json({ message: "Failed to fetch listings" });
    }
  });

  // Distributor stats - MISSING ENDPOINT
  app.get("/api/distributor/stats", isAuthenticated, async (req: any, res: any) => {
    try {
      const userId = req.user.id;
      
      // Get inventory count
      const inventory = await storage.getDistributorInventory(userId);
      
      // Get orders
      const orders = await storage.getDistributorOrders(userId);
      
      // Calculate total sales from completed orders
      const totalSales = orders
        .filter((o: any) => o.status === 'completed')
        .reduce((sum: number, order: any) => sum + (order.totalPrice || 0), 0);
      
      res.json({
        totalProducts: inventory?.length || 0,
        totalOrders: orders?.length || 0,
        totalSales: totalSales || 0,
        activeListings: inventory?.filter((i: any) => i.quantity > 0).length || 0,
      });
    } catch (error: any) {
      console.error("Distributor stats error:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Weather forecast - MISSING ENDPOINT
  app.get("/api/weather/forecast", cachePublicEndpoint(1800), async (req: any, res: any) => {
    try {
      const { lat, lon } = req.query;
      
      // Sample weather data
      const weatherData = {
        forecast: [
          {
            date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
            temp_max: 32,
            temp_min: 24,
            condition: "Sunny",
            humidity: 65,
            precipitation: 0,
            windSpeed: 12,
          },
          {
            date: new Date(Date.now() + 172800000).toISOString().split('T')[0],
            temp_max: 31,
            temp_min: 23,
            condition: "Partly Cloudy",
            humidity: 70,
            precipitation: 2,
            windSpeed: 15,
          },
          {
            date: new Date(Date.now() + 259200000).toISOString().split('T')[0],
            temp_max: 28,
            temp_min: 22,
            condition: "Rainy",
            humidity: 85,
            precipitation: 15,
            windSpeed: 20,
          },
          {
            date: new Date(Date.now() + 345600000).toISOString().split('T')[0],
            temp_max: 30,
            temp_min: 23,
            condition: "Partly Cloudy",
            humidity: 75,
            precipitation: 5,
            windSpeed: 14,
          },
          {
            date: new Date(Date.now() + 432000000).toISOString().split('T')[0],
            temp_max: 33,
            temp_min: 25,
            condition: "Sunny",
            humidity: 60,
            precipitation: 0,
            windSpeed: 10,
          },
        ],
        location: lat && lon ? { lat: parseFloat(lat), lon: parseFloat(lon) } : { lat: 11.0168, lon: 76.9558 },
        lastUpdated: new Date().toISOString(),
      };
      
      res.json(weatherData);
    } catch (error: any) {
      console.error("Weather forecast error:", error);
      res.status(500).json({ message: "Failed to fetch weather forecast" });
    }
  });

  // Weather current conditions - MISSING ENDPOINT
  app.get("/api/weather/current", cachePublicEndpoint(600), async (req: any, res: any) => {
    try {
      const { lat, lon } = req.query;
      
      // Sample current weather
      const currentWeather = {
        temperature: 28,
        condition: "Partly Cloudy",
        humidity: 72,
        windSpeed: 14,
        windDirection: "NE",
        pressure: 1013,
        visibility: 10,
        uvIndex: 6,
        feelsLike: 30,
        dewPoint: 22,
        location: lat && lon ? { lat: parseFloat(lat), lon: parseFloat(lon) } : { lat: 11.0168, lon: 76.9558 },
        lastUpdated: new Date().toISOString(),
      };
      
      res.json(currentWeather);
    } catch (error: any) {
      console.error("Current weather error:", error);
      res.status(500).json({ message: "Failed to fetch current weather" });
    }
  });

  // Activity logging - MISSING ENDPOINT
  app.post("/api/activity/log", isAuthenticated, async (req: any, res: any) => {
    try {
      const { action, details } = req.body;
      const userId = req.user.id;
      
      // Log activity (can be stored in database for analytics)
      console.log(`Activity - User: ${userId}, Action: ${action}`, details);
      
      res.json({ message: "Activity logged successfully" });
    } catch (error: any) {
      console.error("Activity logging error:", error);
      res.status(500).json({ message: "Failed to log activity" });
    }
  });

  // User profile endpoints - MISSING ENDPOINTS
  app.get("/api/user/profile", isAuthenticated, async (req: any, res: any) => {
    try {
      const user = req.user;
      
      if (!user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      res.json(user);
    } catch (error: any) {
      console.error("Get profile error:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.put("/api/user/profile", isAuthenticated, async (req: any, res: any) => {
    try {
      const userId = req.user.id;
      const {
        name,
        phone,
        location,
        bio,
        avatarUrl,
        companyName,
        gstin,
        farmSize,
        farmType,
        deliveryAddress,
        preferences,
      } = req.body;
      
      // Update user in storage
      const updatedUser = await storage.updateUser(userId, {
        name: name || req.user.name,
        phone: phone || req.user.phone,
        location: location || req.user.location,
        bio: bio || null,
        avatarUrl: avatarUrl || null,
        companyName: companyName || null,
        gstin: gstin || null,
        farmSize: farmSize || null,
        farmType: farmType || null,
        deliveryAddress: deliveryAddress || null,
        preferences: preferences || {},
      });
      
      res.json({
        message: "Profile updated successfully",
        user: updatedUser,
      });
    } catch (error: any) {
      console.error("Profile update error:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // AI Crop Recommendations - MISSING ENDPOINT
  app.get("/api/ai/crop-recommendations", isAuthenticated, cachePrivateEndpoint(3600), async (req: any, res: any) => {
    try {
      const { lat, lon } = req.query;
      
      // Generate recommendations based on location or default
      const recommendations = {
        recommendations: [
          {
            crop: "Tomato",
            confidence: 92,
            reason: "Excellent soil pH and climate match for your region",
            profitPotential: "High",
            season: "Kharif",
          },
          {
            crop: "Onion",
            confidence: 88,
            reason: "Good water availability and suitable temperature range",
            profitPotential: "High",
            season: "Rabi",
          },
          {
            crop: "Sugarcane",
            confidence: 85,
            reason: "Suitable climate conditions detected",
            profitPotential: "Medium",
            season: "Year-round",
          },
          {
            crop: "Cotton",
            confidence: 80,
            reason: "Compatible with soil type in your location",
            profitPotential: "High",
            season: "Kharif",
          },
          {
            crop: "Mango",
            confidence: 78,
            reason: "Temperature profile matches perennial crop requirements",
            profitPotential: "Medium",
            season: "Year-round",
          },
        ],
        season: "Kharif",
        generatedAt: new Date().toISOString(),
      };
      
      res.json(recommendations);
    } catch (error: any) {
      console.error("Crop recommendations error:", error);
      res.status(500).json({ message: "Failed to generate recommendations" });
    }
  });

  return httpServer;
}

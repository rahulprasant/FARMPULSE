import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import passport from "passport";
import bcrypt from "bcryptjs";
import { insertUserSchema, type InsertUser } from "@shared/schema";
import { z } from "zod";

function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Not authenticated" });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Authentication routes
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      
      const existingUser = await storage.getUserByEmail(validatedData.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const hashedPassword = await bcrypt.hash(validatedData.password, 10);
      
      const user = await storage.createUser({
        ...validatedData,
        password: hashedPassword,
      });

      req.login({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        location: user.location,
      }, (err) => {
        if (err) {
          return res.status(500).json({ message: "Registration successful but login failed" });
        }
        res.status(201).json({
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          phone: user.phone,
          location: user.location,
        });
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate("local", (err: any, user: Express.User | false, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Login failed" });
      }
      if (!user) {
        return res.status(401).json({ message: info?.message || "Invalid credentials" });
      }
      
      req.login(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Login failed" });
        }
        res.json(user);
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/me", isAuthenticated, (req: Request, res: Response) => {
    res.json(req.user);
  });

  // Product routes
  app.get("/api/products", async (req: Request, res: Response) => {
    try {
      const products = await storage.getAllProducts();
      res.json(products);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", async (req: Request, res: Response) => {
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

  app.get("/api/products/:id/price-history", async (req: Request, res: Response) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 6;
      const history = await storage.getProductPriceHistory(parseInt(req.params.id), limit);
      res.json(history);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch price history" });
    }
  });

  // Farmer routes
  app.get("/api/farmer/crops", isAuthenticated, async (req: Request, res: Response) => {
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

  app.post("/api/farmer/crops", isAuthenticated, async (req: Request, res: Response) => {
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

  app.patch("/api/farmer/crops/:id", isAuthenticated, async (req: Request, res: Response) => {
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

  // Distributor routes
  app.get("/api/distributor/inventory", isAuthenticated, async (req: Request, res: Response) => {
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

  app.post("/api/distributor/inventory", isAuthenticated, async (req: Request, res: Response) => {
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

  app.patch("/api/distributor/inventory/:id", isAuthenticated, async (req: Request, res: Response) => {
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

  app.get("/api/distributor/orders", isAuthenticated, async (req: Request, res: Response) => {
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
  app.get("/api/consumer/orders", isAuthenticated, async (req: Request, res: Response) => {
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

  app.post("/api/orders", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const orderData = { ...req.body, customerId: req.user!.id };
      const order = await storage.createOrder(orderData);
      res.status(201).json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  app.patch("/api/orders/:id/status", isAuthenticated, async (req: Request, res: Response) => {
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

  return httpServer;
}

import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, integer, decimal, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull(), // "farmer" | "distributor" | "consumer"
  phone: text("phone"),
  location: text("location"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ 
  id: true, 
  createdAt: true 
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(), // "grain", "vegetable", "fruit", "pulse"
  currentPrice: decimal("current_price", { precision: 10, scale: 2 }).notNull(),
  unit: text("unit").notNull().default("kg"), // "kg", "quintal", "ton"
  trending: boolean("trending").default(false),
  seasonalPeak: text("seasonal_peak"), // "winter", "summer", "monsoon", "all"
  imageUrl: text("image_url"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertProductSchema = createInsertSchema(products).omit({ 
  id: true, 
  updatedAt: true 
});
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

export const inventory = pgTable("inventory", {
  id: serial("id").primaryKey(),
  distributorId: text("distributor_id").notNull().references(() => users.id),
  productId: integer("product_id").notNull().references(() => products.id),
  quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull(),
  unit: text("unit").notNull().default("kg"),
  location: text("location"),
  status: text("status").notNull().default("in_stock"), // "in_stock" | "low_stock" | "out_of_stock"
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertInventorySchema = createInsertSchema(inventory).omit({ 
  id: true, 
  updatedAt: true 
});
export type InsertInventory = z.infer<typeof insertInventorySchema>;
export type Inventory = typeof inventory.$inferSelect;

export const crops = pgTable("crops", {
  id: serial("id").primaryKey(),
  farmerId: text("farmer_id").notNull().references(() => users.id),
  cropName: text("crop_name").notNull(),
  areaPlanted: decimal("area_planted", { precision: 10, scale: 2 }), // in acres
  plantingDate: timestamp("planting_date"),
  expectedHarvest: timestamp("expected_harvest"),
  status: text("status").notNull().default("growing"), // "planning", "growing", "harvested"
  yieldEstimate: decimal("yield_estimate", { precision: 10, scale: 2 }), // in tons
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCropSchema = createInsertSchema(crops).omit({ 
  id: true, 
  createdAt: true 
});
export type InsertCrop = z.infer<typeof insertCropSchema>;
export type Crop = typeof crops.$inferSelect;

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull().references(() => users.id),
  distributorId: text("distributor_id").references(() => users.id),
  productId: integer("product_id").notNull().references(() => products.id),
  quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull(),
  unit: text("unit").notNull().default("kg"),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"), // "pending", "processing", "dispatched", "delivered", "cancelled"
  deliveryAddress: text("delivery_address"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true 
});
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

export const priceHistory = pgTable("price_history", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
});

export const insertPriceHistorySchema = createInsertSchema(priceHistory).omit({ 
  id: true, 
  recordedAt: true 
});
export type InsertPriceHistory = z.infer<typeof insertPriceHistorySchema>;
export type PriceHistory = typeof priceHistory.$inferSelect;

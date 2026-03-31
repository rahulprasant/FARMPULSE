import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { randomUUID } from "crypto";

export const users = sqliteTable("users", {
  id: text("id").primaryKey().$defaultFn(() => randomUUID()),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull(), // "farmer" | "distributor" | "consumer"
  phone: text("phone"),
  location: text("location"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertUserSchema = createInsertSchema(users).omit({ 
  id: true, 
  createdAt: true 
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  category: text("category").notNull(), // "grain", "vegetable", "fruit", "pulse"
  currentPrice: real("current_price").notNull(),
  unit: text("unit").notNull().default("kg"), // "kg", "quintal", "ton"
  trending: integer("trending", { mode: "boolean" }).default(false),
  seasonalPeak: text("seasonal_peak"), // "winter", "summer", "monsoon", "all"
  imageUrl: text("image_url"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertProductSchema = createInsertSchema(products).omit({ 
  id: true, 
  updatedAt: true 
});
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

export const inventory = sqliteTable("inventory", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  distributorId: text("distributor_id").notNull().references(() => users.id),
  productId: integer("product_id").notNull().references(() => products.id),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull().default("kg"),
  location: text("location"),
  status: text("status").notNull().default("in_stock"), // "in_stock" | "low_stock" | "out_of_stock"
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertInventorySchema = createInsertSchema(inventory).omit({ 
  id: true, 
  updatedAt: true 
});
export type InsertInventory = z.infer<typeof insertInventorySchema>;
export type Inventory = typeof inventory.$inferSelect;

export const crops = sqliteTable("crops", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  farmerId: text("farmer_id").notNull().references(() => users.id),
  cropName: text("crop_name").notNull(),
  areaPlanted: real("area_planted"), // in acres
  plantingDate: integer("planting_date", { mode: "timestamp_ms" }),
  expectedHarvest: integer("expected_harvest", { mode: "timestamp_ms" }),
  status: text("status").notNull().default("growing"), // "planning", "growing", "harvested"
  yieldEstimate: real("yield_estimate"), // in tons
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertCropSchema = createInsertSchema(crops).omit({ 
  id: true, 
  createdAt: true 
});
export type InsertCrop = z.infer<typeof insertCropSchema>;
export type Crop = typeof crops.$inferSelect;

export const fieldLocations = sqliteTable("field_locations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  farmerId: text("farmer_id").notNull().references(() => users.id),
  state: text("state").notNull(),
  district: text("district").notNull(),
  taluk: text("taluk").notNull(),
  village: text("village").notNull(),
  surveyNumber: text("survey_number").notNull(),
  subdivision: text("subdivision"),
  pattaNumber: text("patta_number"),
  area: real("area"), // in acres
  cropType: text("crop_type"),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertFieldLocationSchema = createInsertSchema(fieldLocations).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true 
});
export type InsertFieldLocation = z.infer<typeof insertFieldLocationSchema>;
export type FieldLocation = typeof fieldLocations.$inferSelect;

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  customerId: text("customer_id").notNull().references(() => users.id),
  distributorId: text("distributor_id").references(() => users.id),
  productId: integer("product_id").notNull().references(() => products.id),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull().default("kg"),
  totalPrice: real("total_price").notNull(),
  status: text("status").notNull().default("pending"), // "pending", "processing", "dispatched", "delivered", "cancelled"
  deliveryAddress: text("delivery_address"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertOrderSchema = createInsertSchema(orders).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true 
});
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

export const priceHistory = sqliteTable("price_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id").notNull().references(() => products.id),
  price: real("price").notNull(),
  recordedAt: integer("recorded_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertPriceHistorySchema = createInsertSchema(priceHistory).omit({ 
  id: true, 
  recordedAt: true 
});
export type InsertPriceHistory = z.infer<typeof insertPriceHistorySchema>;
export type PriceHistory = typeof priceHistory.$inferSelect;

// Farmer Products - Products listed by farmers for sale
export const farmerProducts = sqliteTable("farmer_products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  farmerId: text("farmer_id").notNull().references(() => users.id),
  productName: text("product_name").notNull(),
  category: text("category").notNull(), // "grain", "vegetable", "fruit", "pulse"
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull().default("kg"),
  pricePerUnit: real("price_per_unit").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  isActive: integer("is_active", { mode: "boolean" }).default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertFarmerProductSchema = createInsertSchema(farmerProducts).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true 
});
export type InsertFarmerProduct = z.infer<typeof insertFarmerProductSchema>;
export type FarmerProduct = typeof farmerProducts.$inferSelect;

// Distributor Orders - Orders placed by distributors to farmers
export const distributorOrders = sqliteTable("distributor_orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  distributorId: text("distributor_id").notNull().references(() => users.id),
  farmerId: text("farmer_id").notNull().references(() => users.id),
  farmerProductId: integer("farmer_product_id").notNull().references(() => farmerProducts.id),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull().default("kg"),
  pricePerUnit: real("price_per_unit").notNull(),
  totalPrice: real("total_price").notNull(),
  status: text("status").notNull().default("pending"), // "pending", "accepted", "rejected", "completed"
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertDistributorOrderSchema = createInsertSchema(distributorOrders).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true 
});
export type InsertDistributorOrder = z.infer<typeof insertDistributorOrderSchema>;
export type DistributorOrder = typeof distributorOrders.$inferSelect;

// Distributor Inventory - Products distributors have in stock
export const distributorInventory = sqliteTable("distributor_inventory", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  distributorId: text("distributor_id").notNull().references(() => users.id),
  productName: text("product_name").notNull(),
  category: text("category").notNull(),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull().default("kg"),
  costPrice: real("cost_price").notNull(), // What they paid to farmer
  sellingPrice: real("selling_price").notNull(), // What they sell to consumers
  isActive: integer("is_active", { mode: "boolean" }).default(true), // Available for consumers
  description: text("description"),
  imageUrl: text("image_url"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertDistributorInventorySchema = createInsertSchema(distributorInventory).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true 
});
export type InsertDistributorInventory = z.infer<typeof insertDistributorInventorySchema>;
export type DistributorInventory = typeof distributorInventory.$inferSelect;

// Consumer Orders - Orders placed by consumers to distributors
export const consumerOrders = sqliteTable("consumer_orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  consumerId: text("consumer_id").notNull().references(() => users.id),
  distributorId: text("distributor_id").notNull().references(() => users.id),
  distributorInventoryId: integer("distributor_inventory_id").notNull().references(() => distributorInventory.id),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull().default("kg"),
  pricePerUnit: real("price_per_unit").notNull(),
  totalPrice: real("total_price").notNull(),
  status: text("status").notNull().default("pending"), // "pending", "accepted", "rejected", "completed", "cancelled"
  deliveryAddress: text("delivery_address"),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).$defaultFn(() => new Date()),
});

export const insertConsumerOrderSchema = createInsertSchema(consumerOrders).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true 
});
export type InsertConsumerOrder = z.infer<typeof insertConsumerOrderSchema>;
export type ConsumerOrder = typeof consumerOrders.$inferSelect;

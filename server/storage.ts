import { 
  type User, 
  type InsertUser,
  type Product,
  type InsertProduct,
  type Inventory,
  type InsertInventory,
  type Crop,
  type InsertCrop,
  type FieldLocation,
  type InsertFieldLocation,
  type Order,
  type InsertOrder,
  users,
  products,
  inventory,
  crops,
  fieldLocations,
  orders,
  priceHistory,
} from "../shared/schema.ts";
import { db } from "./db.ts";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;
  
  // Product operations
  getAllProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProductPrice(id: number, price: string): Promise<Product | undefined>;
  
  // Inventory operations (Distributor)
  getDistributorInventory(distributorId: string): Promise<(Inventory & { product: Product })[]>;
  createInventory(inv: InsertInventory): Promise<Inventory>;
  updateInventory(id: number, quantity: string, status: string): Promise<Inventory | undefined>;
  
  // Crop operations (Farmer)
  getFarmerCrops(farmerId: string): Promise<Crop[]>;
  createCrop(crop: InsertCrop): Promise<Crop>;
  updateCrop(id: number, updates: Partial<InsertCrop>): Promise<Crop | undefined>;
  deleteCrop(id: number): Promise<boolean>;
  
  // Field location operations (Farmer)
  getFarmerFieldLocations(farmerId: string): Promise<FieldLocation[]>;
  createFieldLocation(field: InsertFieldLocation): Promise<FieldLocation>;
  updateFieldLocation(id: number, updates: Partial<InsertFieldLocation>): Promise<FieldLocation | undefined>;
  deleteFieldLocation(id: number): Promise<boolean>;
  
  // Order operations
  getCustomerOrders(customerId: string): Promise<(Order & { product: Product })[]>;
  getDistributorOrders(distributorId: string): Promise<(Order & { product: Product })[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(id: number, status: string): Promise<Order | undefined>;
  
  // Price history
  getProductPriceHistory(productId: number, limit?: number): Promise<any[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  // Product operations
  async getAllProducts(): Promise<Product[]> {
    return await db.select().from(products).orderBy(products.name);
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db
      .insert(products)
      .values(product)
      .returning();
    return newProduct;
  }

  async updateProductPrice(id: number, price: string): Promise<Product | undefined> {
    const [updated] = await db
      .update(products)
      .set({ currentPrice: price, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return updated || undefined;
  }

  // Inventory operations
  async getDistributorInventory(distributorId: string): Promise<(Inventory & { product: Product })[]> {
    const result = await db
      .select()
      .from(inventory)
      .leftJoin(products, eq(inventory.productId, products.id))
      .where(eq(inventory.distributorId, distributorId));
    
    return result.map(row => ({
      ...row.inventory,
      product: row.products!
    }));
  }

  async createInventory(inv: InsertInventory): Promise<Inventory> {
    const [newInv] = await db
      .insert(inventory)
      .values(inv)
      .returning();
    return newInv;
  }

  async updateInventory(id: number, quantity: string, status: string): Promise<Inventory | undefined> {
    const [updated] = await db
      .update(inventory)
      .set({ quantity, status, updatedAt: new Date() })
      .where(eq(inventory.id, id))
      .returning();
    return updated || undefined;
  }

  // Crop operations
  async getFarmerCrops(farmerId: string): Promise<Crop[]> {
    return await db
      .select()
      .from(crops)
      .where(eq(crops.farmerId, farmerId))
      .orderBy(desc(crops.createdAt));
  }

  async createCrop(crop: InsertCrop): Promise<Crop> {
    const [newCrop] = await db
      .insert(crops)
      .values(crop)
      .returning();
    return newCrop;
  }

  async updateCrop(id: number, updates: Partial<InsertCrop>): Promise<Crop | undefined> {
    const [updated] = await db
      .update(crops)
      .set(updates)
      .where(eq(crops.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteCrop(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(crops)
      .where(eq(crops.id, id))
      .returning();
    return !!deleted;
  }

  // Field location operations
  async getFarmerFieldLocations(farmerId: string): Promise<FieldLocation[]> {
    return await db
      .select()
      .from(fieldLocations)
      .where(eq(fieldLocations.farmerId, farmerId))
      .orderBy(desc(fieldLocations.createdAt));
  }

  async createFieldLocation(field: InsertFieldLocation): Promise<FieldLocation> {
    const [newField] = await db
      .insert(fieldLocations)
      .values(field)
      .returning();
    return newField;
  }

  async updateFieldLocation(id: number, updates: Partial<InsertFieldLocation>): Promise<FieldLocation | undefined> {
    const [updated] = await db
      .update(fieldLocations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(fieldLocations.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteFieldLocation(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(fieldLocations)
      .where(eq(fieldLocations.id, id))
      .returning();
    return !!deleted;
  }

  // Order operations
  async getCustomerOrders(customerId: string): Promise<(Order & { product: Product })[]> {
    const result = await db
      .select()
      .from(orders)
      .leftJoin(products, eq(orders.productId, products.id))
      .where(eq(orders.customerId, customerId))
      .orderBy(desc(orders.createdAt));
    
    return result.map(row => ({
      ...row.orders,
      product: row.products!
    }));
  }

  async getDistributorOrders(distributorId: string): Promise<(Order & { product: Product })[]> {
    const result = await db
      .select()
      .from(orders)
      .leftJoin(products, eq(orders.productId, products.id))
      .where(eq(orders.distributorId, distributorId))
      .orderBy(desc(orders.createdAt));
    
    return result.map(row => ({
      ...row.orders,
      product: row.products!
    }));
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db
      .insert(orders)
      .values(order)
      .returning();
    return newOrder;
  }

  async updateOrderStatus(id: number, status: string): Promise<Order | undefined> {
    const [updated] = await db
      .update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return updated || undefined;
  }

  // Price history
  async getProductPriceHistory(productId: number, limit: number = 6): Promise<any[]> {
    return await db
      .select()
      .from(priceHistory)
      .where(eq(priceHistory.productId, productId))
      .orderBy(desc(priceHistory.recordedAt))
      .limit(limit);
  }
}

export const storage = new DatabaseStorage();

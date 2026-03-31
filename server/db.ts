import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzleSqlite } from "drizzle-orm/better-sqlite3";
import pg from "pg";
import Database from "better-sqlite3";
import * as schema from "../shared/schema.ts";
import path from "path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const databaseUrl = process.env.DATABASE_URL;

// Check if using SQLite or PostgreSQL
let db: any;
let pool: any = null;

if (databaseUrl.startsWith('file:') || databaseUrl.startsWith('sqlite:')) {
  // Use SQLite
  const dbPath = databaseUrl.replace(/^(file:|sqlite:\/?\/?)+/, '');
  const resolvedPath = path.isAbsolute(dbPath) ? dbPath : path.resolve(process.cwd(), dbPath);
  
  console.log(`Using SQLite database at: ${resolvedPath}`);
  const sqlite = new Database(resolvedPath);
  sqlite.pragma('journal_mode = WAL');
  db = drizzleSqlite(sqlite, { schema });
  
  // Initialize tables
  initializeSQLiteTables(sqlite);
} else {
  // Use PostgreSQL
  console.log(`Using PostgreSQL database`);
  pool = new Pool({ connectionString: databaseUrl });
  db = drizzlePg(pool, { schema });
}

function initializeSQLiteTables(sqlite: Database.Database) {
  try {
    // Create users table
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        phone TEXT,
        location TEXT,
        created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
      )
    `);

    // Create products table
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        current_price REAL NOT NULL,
        unit TEXT NOT NULL DEFAULT 'kg',
        trending INTEGER DEFAULT 0,
        seasonal_peak TEXT,
        image_url TEXT,
        updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
      )
    `);

    // Create inventory table
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS inventory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        distributor_id TEXT NOT NULL,
        product_id INTEGER NOT NULL,
        quantity REAL NOT NULL,
        unit TEXT NOT NULL DEFAULT 'kg',
        location TEXT,
        status TEXT NOT NULL DEFAULT 'in_stock',
        updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
        FOREIGN KEY (distributor_id) REFERENCES users(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `);

    // Create crops table
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS crops (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        farmer_id TEXT NOT NULL,
        crop_name TEXT NOT NULL,
        area_planted REAL,
        planting_date INTEGER,
        expected_harvest INTEGER,
        status TEXT NOT NULL DEFAULT 'growing',
        yield_estimate REAL,
        notes TEXT,
        created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
        FOREIGN KEY (farmer_id) REFERENCES users(id)
      )
    `);

    // Create field_locations table
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS field_locations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        farmer_id TEXT NOT NULL,
        state TEXT NOT NULL,
        district TEXT NOT NULL,
        taluk TEXT NOT NULL,
        village TEXT NOT NULL,
        survey_number TEXT NOT NULL,
        subdivision TEXT,
        patta_number TEXT,
        area REAL,
        crop_type TEXT,
        notes TEXT,
        created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
        updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
        FOREIGN KEY (farmer_id) REFERENCES users(id)
      )
    `);

    // Create orders table
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id TEXT NOT NULL,
        distributor_id TEXT,
        product_id INTEGER NOT NULL,
        quantity REAL NOT NULL,
        unit TEXT NOT NULL DEFAULT 'kg',
        total_price REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        delivery_address TEXT,
        created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
        updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
        FOREIGN KEY (customer_id) REFERENCES users(id),
        FOREIGN KEY (distributor_id) REFERENCES users(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `);

    // Create price_history table
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS price_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        price REAL NOT NULL,
        recorded_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `);

    console.log("SQLite tables initialized successfully");
  } catch (error) {
    console.error("Error initializing SQLite tables:", error);
    throw error;
  }
}

export { db, pool };

"""
Initialize marketplace tables in the database
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'instance', 'agriconnect.db')

def init_marketplace_tables():
    """Create marketplace tables if they don't exist"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        print("Creating marketplace tables...")
        
        # Farmer Products table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS farmer_products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                farmer_id TEXT NOT NULL,
                product_name TEXT NOT NULL,
                category TEXT NOT NULL,
                quantity REAL NOT NULL,
                unit TEXT NOT NULL DEFAULT 'kg',
                price_per_unit REAL NOT NULL,
                description TEXT,
                image_url TEXT,
                is_active INTEGER DEFAULT 1,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                FOREIGN KEY (farmer_id) REFERENCES users(id)
            )
        ''')
        print("✓ Created farmer_products table")
        
        # Distributor Orders table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS distributor_orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                distributor_id TEXT NOT NULL,
                farmer_id TEXT NOT NULL,
                farmer_product_id INTEGER NOT NULL,
                quantity REAL NOT NULL,
                unit TEXT NOT NULL DEFAULT 'kg',
                price_per_unit REAL NOT NULL,
                total_price REAL NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                notes TEXT,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                FOREIGN KEY (distributor_id) REFERENCES users(id),
                FOREIGN KEY (farmer_id) REFERENCES users(id),
                FOREIGN KEY (farmer_product_id) REFERENCES farmer_products(id)
            )
        ''')
        print("✓ Created distributor_orders table")
        
        # Distributor Inventory table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS distributor_inventory (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                distributor_id TEXT NOT NULL,
                product_name TEXT NOT NULL,
                category TEXT NOT NULL,
                quantity REAL NOT NULL,
                unit TEXT NOT NULL DEFAULT 'kg',
                cost_price REAL NOT NULL,
                selling_price REAL NOT NULL,
                is_active INTEGER DEFAULT 1,
                description TEXT,
                image_url TEXT,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                FOREIGN KEY (distributor_id) REFERENCES users(id)
            )
        ''')
        print("✓ Created distributor_inventory table")
        
        # Consumer Orders table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS consumer_orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                consumer_id TEXT NOT NULL,
                distributor_id TEXT NOT NULL,
                distributor_inventory_id INTEGER NOT NULL,
                quantity REAL NOT NULL,
                unit TEXT NOT NULL DEFAULT 'kg',
                price_per_unit REAL NOT NULL,
                total_price REAL NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                delivery_address TEXT,
                notes TEXT,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                FOREIGN KEY (consumer_id) REFERENCES users(id),
                FOREIGN KEY (distributor_id) REFERENCES users(id),
                FOREIGN KEY (distributor_inventory_id) REFERENCES distributor_inventory(id)
            )
        ''')
        print("✓ Created consumer_orders table")
        
        conn.commit()
        print("\n✅ All marketplace tables created successfully!")
        
    except Exception as e:
        conn.rollback()
        print(f"\n❌ Error creating tables: {e}")
    finally:
        conn.close()

if __name__ == '__main__':
    print("="*60)
    print("MARKETPLACE DATABASE INITIALIZATION")
    print("="*60)
    print()
    init_marketplace_tables()

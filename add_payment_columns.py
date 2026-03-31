"""
Add payment-related columns to consumer_orders table
"""
import sqlite3
import os

DB_PATH = 'instance/agriconnect.db'

def add_payment_columns():
    """Add payment columns to consumer_orders table"""
    if not os.path.exists(DB_PATH):
        print(f"❌ Database not found at {DB_PATH}")
        return False
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        print("Adding payment columns to consumer_orders table...")
        
        # Check if columns already exist
        cursor.execute("PRAGMA table_info(consumer_orders)")
        columns = [col[1] for col in cursor.fetchall()]
        
        # Add payment_status column if it doesn't exist
        if 'payment_status' not in columns:
            cursor.execute('''
                ALTER TABLE consumer_orders 
                ADD COLUMN payment_status TEXT DEFAULT 'pending'
            ''')
            print("✓ Added payment_status column")
        else:
            print("⚠ payment_status column already exists")
        
        # Add payment_id column if it doesn't exist
        if 'payment_id' not in columns:
            cursor.execute('''
                ALTER TABLE consumer_orders 
                ADD COLUMN payment_id TEXT
            ''')
            print("✓ Added payment_id column")
        else:
            print("⚠ payment_id column already exists")
        
        # Add payment_method column if it doesn't exist
        if 'payment_method' not in columns:
            cursor.execute('''
                ALTER TABLE consumer_orders 
                ADD COLUMN payment_method TEXT
            ''')
            print("✓ Added payment_method column")
        else:
            print("⚠ payment_method column already exists")
        
        # Add payment_timestamp column if it doesn't exist
        if 'payment_timestamp' not in columns:
            cursor.execute('''
                ALTER TABLE consumer_orders 
                ADD COLUMN payment_timestamp INTEGER
            ''')
            print("✓ Added payment_timestamp column")
        else:
            print("⚠ payment_timestamp column already exists")
        
        conn.commit()
        
        # Verify the changes
        cursor.execute("PRAGMA table_info(consumer_orders)")
        all_columns = cursor.fetchall()
        print("\n✅ Updated consumer_orders table structure:")
        for col in all_columns:
            print(f"  - {col[1]}: {col[2]}")
        
        return True
        
    except Exception as e:
        print(f"❌ Error adding columns: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()

if __name__ == '__main__':
    add_payment_columns()

"""Migration script: Add seller_type column to consumer_orders table"""
import sqlite3
import os

# Find database - check all possible locations
db_candidates = [
    os.path.join(os.getcwd(), 'farmpulse.db'),
    os.path.join(os.getcwd(), 'instance', 'farmpulse.db'),
    os.path.join(os.getcwd(), 'instance', 'agriconnect.db'),
    os.path.join(os.getcwd(), 'instance', 'farm_pulse.db'),
    os.path.join(os.getcwd(), 'farm_pulse.db'),
]

for db_path in db_candidates:
    if os.path.exists(db_path):
        print(f'\nMigrating: {db_path}')
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Check if consumer_orders table exists
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='consumer_orders'")
        if not cursor.fetchone():
            print(f'  consumer_orders table not found in {db_path} - skipping')
            conn.close()
            continue
        
        # Check if seller_type column exists
        cursor.execute('PRAGMA table_info(consumer_orders)')
        columns = [col[1] for col in cursor.fetchall()]
        
        if 'seller_type' not in columns:
            cursor.execute("ALTER TABLE consumer_orders ADD COLUMN seller_type VARCHAR(50) DEFAULT 'distributor'")
            conn.commit()
            print(f'  SUCCESS: Added seller_type column')
        else:
            print(f'  seller_type column already exists')
        
        conn.close()

print('\nMigration complete!')

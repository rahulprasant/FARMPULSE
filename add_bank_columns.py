"""Add bank account fields to users table for Razorpay payouts"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'instance', 'agriconnect.db')

columns = [
    ("razorpay_account_id", "VARCHAR(255)"),
    ("bank_account_name", "VARCHAR(255)"),
    ("bank_account_number", "VARCHAR(50)"),
    ("bank_ifsc", "VARCHAR(20)"),
]

def migrate():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Get existing columns
    cursor.execute("PRAGMA table_info(users)")
    existing = {row[1] for row in cursor.fetchall()}
    
    added = 0
    for col_name, col_type in columns:
        if col_name not in existing:
            cursor.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_type}")
            print(f"  + Added column: users.{col_name} ({col_type})")
            added += 1
        else:
            print(f"  = Column already exists: users.{col_name}")
    
    conn.commit()
    conn.close()
    print(f"\nDone. {added} columns added to users table.")

if __name__ == "__main__":
    migrate()

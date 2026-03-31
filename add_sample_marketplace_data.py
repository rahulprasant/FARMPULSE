"""
Add sample marketplace data for testing
"""
import sqlite3
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'instance', 'agriconnect.db')

def add_sample_data():
    """Add sample farmer products for testing"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        # Get a farmer user
        cursor.execute("SELECT id, name FROM users WHERE role = 'farmer' LIMIT 1")
        farmer = cursor.fetchone()
        
        if not farmer:
            print("❌ No farmer user found. Please create a farmer account first.")
            return
        
        farmer_id = farmer[0]
        farmer_name = farmer[1]
        
        print(f"Adding sample products for farmer: {farmer_name}")
        
        # Sample products
        products = [
            ('Organic Wheat', 'grain', 500, 'kg', 25, 'High quality organic wheat from Tamil Nadu'),
            ('Fresh Tomatoes', 'vegetable', 200, 'kg', 40, 'Freshly harvested red tomatoes'),
            ('Basmati Rice', 'grain', 1000, 'kg', 60, 'Premium basmati rice'),
            ('Red Onions', 'vegetable', 300, 'kg', 30, 'Fresh red onions'),
            ('Green Chillies', 'vegetable', 50, 'kg', 80, 'Spicy green chillies'),
        ]
        
        timestamp = datetime.now().timestamp() * 1000
        
        for name, category, qty, unit, price, desc in products:
            cursor.execute('''
                INSERT INTO farmer_products 
                (farmer_id, product_name, category, quantity, unit, price_per_unit, description, is_active, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
            ''', (farmer_id, name, category, qty, unit, price, desc, timestamp, timestamp))
            print(f"  ✓ Added: {name} ({qty} {unit} @ ₹{price}/{unit})")
        
        conn.commit()
        print("\n✅ Sample data added successfully!")
        print("\nYou can now:")
        print("  1. Login as a distributor")
        print("  2. Go to /marketplace/farmer to browse these products")
        print("  3. Place orders and test the workflow")
        
    except Exception as e:
        conn.rollback()
        print(f"\n❌ Error adding sample data: {e}")
    finally:
        conn.close()

if __name__ == '__main__':
    print("="*60)
    print("ADD SAMPLE MARKETPLACE DATA")
    print("="*60)
    print()
    add_sample_data()

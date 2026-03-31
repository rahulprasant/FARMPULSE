"""
Add comprehensive sample data for all overview pages testing
Creates data for Farmer, Distributor, and Consumer dashboards
"""

import sqlite3
import json
import os
from datetime import datetime, timedelta
import random
from werkzeug.security import generate_password_hash
import uuid

DB_PATH = "instance/farmpulse.db"
USER_DATA_PATH = "user_data"

def get_or_create_user(cursor, email, name, role, password="test123"):
    """Get existing user or create new one"""
    cursor.execute("SELECT id FROM user WHERE email = ?", (email,))
    existing = cursor.fetchone()
    
    if existing:
        user_id = existing[0]
        print(f"✅ Using existing user: {email}")
    else:
        user_id = str(uuid.uuid4())
        hashed = generate_password_hash(password)
        cursor.execute("""
            INSERT INTO user (id, email, password, name, role, phone, location, created_at, last_login)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (user_id, email, hashed, name, role, "+1234567890", "Test Location", datetime.now(), datetime.now()))
        print(f"✅ Created user: {email}")
    
    return user_id

def create_farmer_data(cursor, farmer_id):
    """Create sample data for farmer dashboard overview"""
    print("\n📦 Creating Farmer Dashboard Data...")
    
    # Create user data folder structure
    user_folder = os.path.join(USER_DATA_PATH, farmer_id)
    os.makedirs(os.path.join(user_folder, 'profile'), exist_ok=True)
    
    # Create farmer profile data
    farmer_data = {
        "name": "Test Farmer",
        "email": "test_farmer@test.com",
        "phone": "+1234567890",
        "location": "Test Farm, Rural Area",
        "farmSize": "25.5 acres",
        "farmType": "Mixed Farming",
        "crops": [],
        "tasks": []
    }
    
    # Add sample crops
    crops = [
        {"name": "Rice", "area": 10.0, "status": "Growing", "plantingDate": (datetime.now() - timedelta(days=60)).isoformat(), "expectedHarvest": (datetime.now() + timedelta(days=30)).isoformat(), "expectedYield": 40},
        {"name": "Wheat", "area": 8.5, "status": "Growing", "plantingDate": (datetime.now() - timedelta(days=45)).isoformat(), "expectedHarvest": (datetime.now() + timedelta(days=45)).isoformat(), "expectedYield": 25},
        {"name": "Tomatoes", "area": 4.0, "status": "Growing", "plantingDate": (datetime.now() - timedelta(days=30)).isoformat(), "expectedHarvest": (datetime.now() + timedelta(days=20)).isoformat(), "expectedYield": 15},
        {"name": "Onions", "area": 3.0, "status": "Harvested", "plantingDate": (datetime.now() - timedelta(days=120)).isoformat(), "expectedHarvest": (datetime.now() - timedelta(days=10)).isoformat(), "expectedYield": 12},
    ]
    
    for i, crop in enumerate(crops, 1):
        crop['id'] = i
        farmer_data['crops'].append(crop)
    
    # Add sample tasks
    tasks = [
        {"id": 1, "task": "Irrigation for Rice field", "date": (datetime.now() + timedelta(days=2)).isoformat(), "status": "pending"},
        {"id": 2, "task": "Fertilizer application - Wheat", "date": (datetime.now() + timedelta(days=5)).isoformat(), "status": "pending"},
        {"id": 3, "task": "Pest inspection - Tomatoes", "date": (datetime.now() + timedelta(days=7)).isoformat(), "status": "pending"},
        {"id": 4, "task": "Harvest Tomatoes", "date": (datetime.now() + timedelta(days=20)).isoformat(), "status": "scheduled"},
    ]
    farmer_data['tasks'] = tasks
    
    # Save farmer data
    with open(os.path.join(user_folder, 'profile', 'farmer_data.json'), 'w') as f:
        json.dump(farmer_data, f, indent=2)
    
    print(f"  ✅ Created {len(crops)} crops")
    print(f"  ✅ Created {len(tasks)} tasks")
    print(f"  ✅ Saved farmer profile data")

def create_distributor_data(cursor, conn, distributor_id):
    """Create sample data for distributor dashboard overview"""
    print("\n📦 Creating Distributor Dashboard Data...")
    
    # Create inventory items
    cursor.execute("SELECT id, name FROM product LIMIT 5")
    products = cursor.fetchall()
    
    if not products:
        # Create sample products if none exist
        sample_products = [
            ("Rice", "Grains", 45.00),
            ("Wheat", "Grains", 30.00),
            ("Tomatoes", "Vegetables", 25.00),
            ("Onions", "Vegetables", 20.00),
            ("Potatoes", "Vegetables", 18.00),
        ]
        
        products = []
        for name, category, price in sample_products:
            product_id = random.randint(1000, 9999)
            cursor.execute("""
                INSERT OR IGNORE INTO product (id, name, category, current_price, created_at)
                VALUES (?, ?, ?, ?, ?)
            """, (product_id, name, category, price, datetime.now()))
            products.append((product_id, name))
        conn.commit()
        print(f"  ✅ Created {len(sample_products)} products")
    
    # Create inventory entries
    inventory_created = 0
    for product_id, product_name in products[:5]:
        quantity = random.randint(50, 500)
        status = 'in_stock' if quantity > 100 else ('low_stock' if quantity > 0 else 'out_of_stock')
        
        cursor.execute("""
            INSERT OR IGNORE INTO inventory (distributor_id, product_id, quantity, status, last_updated)
            VALUES (?, ?, ?, ?, ?)
        """, (distributor_id, product_id, quantity, status, datetime.now()))
        inventory_created += 1
    
    conn.commit()
    print(f"  ✅ Created {inventory_created} inventory items")
    
    # Create sample orders
    cursor.execute("SELECT id FROM user WHERE role = 'consumer' LIMIT 1")
    consumer = cursor.fetchone()
    
    if consumer:
        consumer_id = consumer[0]
        orders_created = 0
        
        for product_id, product_name in products[:3]:
            for status in ['pending', 'processing', 'delivered']:
                order_id = random.randint(1000, 99999)
                quantity = random.randint(5, 50)
                total_price = quantity * random.uniform(20, 50)
                
                cursor.execute("""
                    INSERT OR IGNORE INTO "order" (id, customer_id, distributor_id, product_id, 
                                                   quantity, total_price, status, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (order_id, consumer_id, distributor_id, product_id, quantity, 
                      total_price, status, datetime.now() - timedelta(days=random.randint(0, 30))))
                orders_created += 1
        
        conn.commit()
        print(f"  ✅ Created {orders_created} sample orders")

def create_consumer_data(cursor, conn, consumer_id):
    """Create sample data for consumer dashboard overview"""
    print("\n📦 Creating Consumer Dashboard Data...")
    
    # Create user data folder
    user_folder = os.path.join(USER_DATA_PATH, consumer_id)
    os.makedirs(os.path.join(user_folder, 'profile'), exist_ok=True)
    
    # Create consumer profile
    consumer_data = {
        "name": "Test Consumer",
        "email": "test_consumer@test.com",
        "phone": "+1234567892",
        "location": "Test City",
        "savedAddresses": [
            {"id": 1, "label": "Home", "address": "123 Main St, Test City, 12345"},
            {"id": 2, "label": "Office", "address": "456 Business Ave, Test City, 12346"}
        ],
        "wishlist": [],
        "orderHistory": []
    }
    
    # Save consumer data
    with open(os.path.join(user_folder, 'profile', 'consumer_data.json'), 'w') as f:
        json.dump(consumer_data, f, indent=2)
    
    print("  ✅ Created consumer profile data")
    
    # Add marketplace listing if farmer exists
    cursor.execute("SELECT id FROM user WHERE role = 'farmer' LIMIT 1")
    farmer = cursor.fetchone()
    
    if farmer:
        farmer_id = farmer[0]
        
        # Create a sample marketplace listing
        listing_id = random.randint(1000, 9999)
        cursor.execute("""
            INSERT OR IGNORE INTO farmer_product_listing 
            (id, farmer_id, product_name, category, quantity, unit, price_per_kg,
             mandi_price_per_kg, min_allowed_price, max_allowed_price,
             location, harvest_date, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (listing_id, farmer_id, "Fresh Organic Tomatoes", "Vegetables", 500, "kg",
              25.00, 23.00, 20.70, 25.30, "Farm Location", 
              (datetime.now() + timedelta(days=5)).date(), "available",
              datetime.now(), datetime.now()))
        
        conn.commit()
        print("  ✅ Created sample marketplace listing")

def main():
    """Main function to create all sample data"""
    print("="*70)
    print("CREATING COMPREHENSIVE OVERVIEW PAGE SAMPLE DATA")
    print("="*70)
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        # Create test users
        farmer_id = get_or_create_user(cursor, "test_farmer@test.com", "Test Farmer", "farmer")
        distributor_id = get_or_create_user(cursor, "test_distributor@test.com", "Test Distributor", "distributor")
        consumer_id = get_or_create_user(cursor, "test_consumer@test.com", "Test Consumer", "consumer")
        
        conn.commit()
        
        # Create data for each role
        create_farmer_data(cursor, farmer_id)
        create_distributor_data(cursor, conn, distributor_id)
        create_consumer_data(cursor, conn, consumer_id)
        
        print("\n" + "="*70)
        print("✅ ALL SAMPLE DATA CREATED SUCCESSFULLY!")
        print("="*70)
        print("\nTest Credentials:")
        print("  Farmer:      test_farmer@test.com      / test123")
        print("  Distributor: test_distributor@test.com / test123")
        print("  Consumer:    test_consumer@test.com    / test123")
        print("="*70)
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
        conn.rollback()
        raise
    finally:
        conn.close()

if __name__ == "__main__":
    main()

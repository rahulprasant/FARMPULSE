"""
Test script for Distributor viewing Farmer products
"""
import requests
import json

BASE_URL = "http://localhost:5000"

# First, login as farmer and create a product
print("="*60)
print("STEP 1: Login as Farmer and Create Product")
print("="*60)

farmer_session = requests.Session()
farmer_login = farmer_session.post(
    f"{BASE_URL}/api/auth/login",
    json={"email": "farmer@test.com", "password": "test123"}
)

if farmer_login.status_code == 200:
    print("[PASS] Farmer login successful")
    farmer_user = farmer_login.json()
    print(f"  Farmer: {farmer_user.get('name')} (ID: {farmer_user.get('id')})")
else:
    print(f"[FAIL] Farmer login failed: {farmer_login.status_code}")
    exit(1)

# Create a test product
product_data = {
    "productName": "Tomato",
    "category": "Vegetables",
    "quantity": 200,
    "unit": "kg",
    "pricePerKg": 25,
    "harvestDate": "2026-01-05",
    "imageUrl": ""
}

create_response = farmer_session.post(
    f"{BASE_URL}/api/farmer/listings",
    json=product_data
)

if create_response.status_code in [200, 201]:
    print("[PASS] Product created successfully")
    product = create_response.json()
    listing = product.get('listing', product)
    print(f"  Product: {listing.get('productName')} (ID: {listing.get('id')})")
else:
    print(f"[FAIL] Product creation failed: {create_response.status_code}")
    print(f"  Response: {create_response.text}")

# Now login as distributor
print("\n" + "="*60)
print("STEP 2: Login as Distributor")
print("="*60)

dist_session = requests.Session()

# First check if distributor exists
check_response = requests.post(
    f"{BASE_URL}/api/auth/login",
    json={"email": "distributor@test.com", "password": "test123"}
)

if check_response.status_code != 200:
    # Create distributor user
    print("Creating distributor test user...")
    import sys
    import os
    sys.path.insert(0, os.path.dirname(__file__))
    from app import app, db, User
    from werkzeug.security import generate_password_hash
    from datetime import datetime, timezone
    
    with app.app_context():
        dist_user = User(
            email='distributor@test.com',
            password=generate_password_hash('test123'),
            name='Test Distributor',
            role='distributor',
            phone='+91 98765 43211',
            location='Test City, Test State',
            created_at=datetime.now(timezone.utc)
        )
        db.session.add(dist_user)
        db.session.commit()
        print(f"  Created distributor: {dist_user.id}")

dist_login = dist_session.post(
    f"{BASE_URL}/api/auth/login",
    json={"email": "distributor@test.com", "password": "test123"}
)

if dist_login.status_code == 200:
    print("[PASS] Distributor login successful")
    dist_user = dist_login.json()
    print(f"  Distributor: {dist_user.get('name')} (ID: {dist_user.get('id')})")
else:
    print(f"[FAIL] Distributor login failed: {dist_login.status_code}")
    exit(1)

# Fetch marketplace products
print("\n" + "="*60)
print("STEP 3: Distributor Fetches Marketplace Products")
print("="*60)

marketplace_response = dist_session.get(f"{BASE_URL}/api/marketplace/products")

if marketplace_response.status_code == 200:
    products = marketplace_response.json()
    print(f"[PASS] Fetched {len(products)} products from marketplace")
    
    if len(products) > 0:
        print("\nAvailable Products:")
        for p in products[:5]:  # Show first 5
            print(f"  - {p.get('productName')} ({p.get('category')})")
            print(f"    Quantity: {p.get('quantity')} {p.get('unit')}")
            print(f"    Price: ₹{p.get('pricePerKg')}/kg")
            print(f"    Status: {p.get('status')}")
            if p.get('farmerName'):
                print(f"    Farmer: {p.get('farmerName')}")
            print()
    else:
        print("[WARN] No products found in marketplace")
        print("  This might be because:")
        print("  1. No farmers have listed products")
        print("  2. All products are sold out or inactive")
else:
    print(f"[FAIL] Failed to fetch marketplace products: {marketplace_response.status_code}")
    print(f"  Response: {marketplace_response.text}")

# Test placing an order
if len(products) > 0:
    print("\n" + "="*60)
    print("STEP 4: Distributor Places Order")
    print("="*60)
    
    test_product = products[0]
    order_data = {
        "listingId": test_product['id'],
        "quantity": 10,
        "message": "Test order from distributor"
    }
    
    order_response = dist_session.post(
        f"{BASE_URL}/api/marketplace/orders",
        json=order_data
    )
    
    if order_response.status_code in [200, 201]:
        print("[PASS] Order placed successfully")
        order = order_response.json()
        print(f"  Order ID: {order.get('id')}")
        print(f"  Product: {test_product['productName']}")
        print(f"  Quantity: {order_data['quantity']} kg")
        print(f"  Total: ₹{10 * test_product['pricePerKg']}")
    else:
        print(f"[FAIL] Order placement failed: {order_response.status_code}")
        print(f"  Response: {order_response.text}")

print("\n" + "="*60)
print("TEST COMPLETED")
print("="*60)

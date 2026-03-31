"""
Automated test script for Sell Products functionality
Tests the marketplace API endpoints and database
"""
import requests
import json
from datetime import datetime

BASE_URL = "http://localhost:5000"
TEST_USER = {
    "email": "farmer@test.com",
    "password": "test123"
}

def print_header(text):
    print("\n" + "="*60)
    print(f"  {text}")
    print("="*60)

def print_result(test_name, success, message=""):
    status = "[PASS]" if success else "[FAIL]"
    print(f"{status} - {test_name}")
    if message:
        print(f"    -> {message}")

def test_login():
    """Test login functionality"""
    print_header("TEST 1: Login Authentication")
    
    try:
        session = requests.Session()
        response = session.post(
            f"{BASE_URL}/api/auth/login",
            json=TEST_USER,
            headers={"Content-Type": "application/json"}
        )
        
        print(f"    Response Status: {response.status_code}")
        print(f"    Cookies: {session.cookies.get_dict()}")
        
        if response.status_code == 200:
            data = response.json()
            user_name = data.get('name', 'Unknown')
            user_id = data.get('id', 'Unknown')
            print_result("Login", True, f"User: {user_name} (ID: {user_id})")
            return session, data
        else:
            print_result("Login", False, f"Status: {response.status_code}, Response: {response.text}")
            return None, None
    except Exception as e:
        print_result("Login", False, str(e))
        return None, None

def test_get_farmer_listings(session):
    """Test getting farmer's product listings"""
    print_header("TEST 2: Get Farmer Listings")
    
    try:
        response = session.get(f"{BASE_URL}/api/farmer/listings")
        
        if response.status_code == 200:
            products = response.json()
            print_result("Get Listings", True, f"Found {len(products)} products")
            return products
        else:
            print_result("Get Listings", False, f"Status: {response.status_code}, Response: {response.text}")
            return None
    except Exception as e:
        print_result("Get Listings", False, str(e))
        return None

def test_create_farmer_listing(session):
    """Test creating a new product listing"""
    print_header("TEST 3: Create New Product Listing")
    
    test_product = {
        "productName": "Tomato",
        "category": "Vegetables",
        "quantity": 100,
        "unit": "kg",
        "pricePerKg": 25,
        "harvestDate": "2026-01-01",
        "imageUrl": ""
    }
    
    try:
        response = session.post(
            f"{BASE_URL}/api/farmer/listings",
            json=test_product,
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code in [200, 201]:
            data = response.json()
            listing = data.get('listing', data)  # Handle nested or direct response
            product_id = listing.get('id')
            product_name = listing.get('productName')
            print_result("Create Listing", True, f"Product ID: {product_id}, Name: {product_name}")
            return product_id
        else:
            print_result("Create Listing", False, f"Status: {response.status_code}, Response: {response.text}")
            return None
    except Exception as e:
        print_result("Create Listing", False, str(e))
        return None

def test_update_farmer_listing(session, product_id):
    """Test updating a product listing"""
    print_header("TEST 4: Update Product Listing")
    
    update_data = {
        "quantity": 150,
        "pricePerKg": 28  # Within allowed range of 20-30
    }
    
    try:
        response = session.patch(
            f"{BASE_URL}/api/farmer/listings/{product_id}",
            json=update_data,
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code == 200:
            print_result("Update Listing", True, "Product updated successfully")
            return True
        else:
            print_result("Update Listing", False, f"Status: {response.status_code}, Response: {response.text}")
            return False
    except Exception as e:
        print_result("Update Listing", False, str(e))
        return False

def test_delete_farmer_listing(session, product_id):
    """Test deleting a product listing"""
    print_header("TEST 5: Delete Product Listing")
    
    try:
        response = session.delete(f"{BASE_URL}/api/farmer/listings/{product_id}")
        
        if response.status_code == 200:
            print_result("Delete Listing", True, "Product deleted successfully")
            return True
        else:
            print_result("Delete Listing", False, f"Status: {response.status_code}, Response: {response.text}")
            return False
    except Exception as e:
        print_result("Delete Listing", False, str(e))
        return False

def test_database_tables():
    """Test if database tables exist"""
    print_header("TEST 6: Database Tables Check")
    
    import sqlite3
    import os
    
    db_path = os.path.join(os.path.dirname(__file__), 'instance', 'agriconnect.db')
    
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Check farmer_products table
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='farmer_products'")
        if cursor.fetchone():
            print_result("farmer_products table", True, "Table exists")
        else:
            print_result("farmer_products table", False, "Table missing")
        
        # Check distributor_orders table
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='distributor_orders'")
        if cursor.fetchone():
            print_result("distributor_orders table", True, "Table exists")
        else:
            print_result("distributor_orders table", False, "Table missing")
        
        # Check table structure
        cursor.execute("PRAGMA table_info(farmer_products)")
        columns = cursor.fetchall()
        print(f"\n    farmer_products columns: {len(columns)}")
        for col in columns:
            print(f"      - {col[1]} ({col[2]})")
        
        conn.close()
        return True
    except Exception as e:
        print_result("Database Check", False, str(e))
        return False

def test_api_endpoint_registration():
    """Test if API endpoints are registered"""
    print_header("TEST 7: API Endpoint Registration")
    
    session = requests.Session()
    
    endpoints = [
        ("/api/farmer/listings", "GET"),
        ("/api/farmer/listings", "POST"),
    ]
    
    for endpoint, method in endpoints:
        try:
            if method == "GET":
                response = session.get(f"{BASE_URL}{endpoint}")
            elif method == "POST":
                response = session.post(f"{BASE_URL}{endpoint}", json={})
            
            # We expect 401 (Unauthorized) or 400 (Bad Request), not 404 (Not Found)
            if response.status_code != 404:
                print_result(f"{method} {endpoint}", True, f"Endpoint registered (Status: {response.status_code})")
            else:
                print_result(f"{method} {endpoint}", False, "Endpoint not found (404)")
        except Exception as e:
            print_result(f"{method} {endpoint}", False, str(e))

def main():
    print("\n" + "="*60)
    print("   AUTOMATED TEST SUITE: Sell Products Functionality")
    print("="*60)
    
    # Test 1: Login
    session, user = test_login()
    if not session:
        print("\n❌ Cannot proceed without successful login")
        return
    
    # Test 2: Get listings
    products = test_get_farmer_listings(session)
    
    # Test 3: Create listing
    product_id = test_create_farmer_listing(session)
    
    # Test 4: Update listing (if creation succeeded)
    if product_id:
        test_update_farmer_listing(session, product_id)
    
    # Test 5: Delete listing (if creation succeeded)
    if product_id:
        test_delete_farmer_listing(session, product_id)
    
    # Test 6: Database tables
    test_database_tables()
    
    # Test 7: Endpoint registration
    test_api_endpoint_registration()
    
    print("\n" + "="*60)
    print("   TEST SUITE COMPLETED")
    print("="*60 + "\n")

if __name__ == "__main__":
    main()

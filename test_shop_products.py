"""
Automated test for Consumer Shop Products feature
"""
import sys
import requests
import sqlite3
from app import app, db, DistributorInventory, User

print("=" * 80)
print("AUTOMATED TEST: CONSUMER SHOP PRODUCTS")
print("=" * 80)

# Test 1: Check database for products
print("\n[TEST 1] Checking database for distributor products...")
with app.app_context():
    products = DistributorInventory.query.filter_by(status='available').all()
    print(f"✓ Found {len(products)} available products in database")
    if len(products) > 0:
        for p in products:
            distributor = User.query.get(p.distributor_id)
            print(f"  - {p.product_name}: ₹{p.selling_price_per_kg}/kg by {distributor.name if distributor else 'Unknown'}")
    else:
        print("  ⚠️  No products found! Add products via distributor dashboard first.")
        sys.exit(1)

# Test 2: Check Flask routes
print("\n[TEST 2] Checking Flask route registration...")
with app.app_context():
    from flask import url_for
    routes = []
    for rule in app.url_map.iter_rules():
        if 'consumer' in rule.rule and 'distributor-products' in rule.rule:
            routes.append(rule.rule)
            print(f"✓ Route found: {rule.rule}")
    
    if not routes:
        print("✗ Route /api/consumer/distributor-products NOT FOUND")
        sys.exit(1)

# Test 3: Test API endpoint with authentication
print("\n[TEST 3] Testing API endpoint...")
try:
    # Create a test session
    session = requests.Session()
    
    # Test without auth (should fail or return 401)
    response = session.get('http://127.0.0.1:5000/api/consumer/distributor-products')
    print(f"  Response status (no auth): {response.status_code}")
    
    if response.status_code == 404:
        print("  ✗ FAILED: Endpoint returns 404 - Flask server not running or route not loaded")
        print("  → Solution: Restart Flask server with: npm run dev")
        sys.exit(1)
    elif response.status_code == 401:
        print("  ✓ Endpoint exists (requires authentication)")
    elif response.status_code == 200:
        data = response.json()
        print(f"  ✓ Endpoint working! Returned {len(data)} products")
        for p in data:
            print(f"    - {p['productName']}: ₹{p['sellingPricePerKg']}/kg")
    else:
        print(f"  ⚠️  Unexpected status code: {response.status_code}")
        print(f"  Response: {response.text[:200]}")
        
except requests.exceptions.ConnectionError:
    print("  ✗ FAILED: Cannot connect to Flask server on port 5000")
    print("  → Solution: Start Flask server with: npm run dev")
    sys.exit(1)
except Exception as e:
    print(f"  ✗ FAILED: {e}")
    sys.exit(1)

# Test 4: Test test endpoint
print("\n[TEST 4] Testing unauthenticated test endpoint...")
try:
    response = requests.get('http://127.0.0.1:5000/api/test/distributor-products')
    if response.status_code == 200:
        data = response.json()
        print(f"  ✓ Test endpoint working! {data.get('count', 0)} products available")
    elif response.status_code == 404:
        print("  ⚠️  Test endpoint not found (may not be loaded yet)")
    else:
        print(f"  Status: {response.status_code}")
except Exception as e:
    print(f"  Error: {e}")

# Test 5: Verify table structure
print("\n[TEST 5] Verifying database table structure...")
conn = sqlite3.connect('farmpulse.db')
cursor = conn.cursor()

cursor.execute("PRAGMA table_info(distributor_inventory)")
columns = cursor.fetchall()
required_columns = ['product_name', 'selling_price_per_kg', 'status', 'distributor_id']
found_columns = [col[1] for col in columns]

print(f"  Columns in distributor_inventory: {found_columns}")
missing = [col for col in required_columns if col not in found_columns]
if missing:
    print(f"  ✗ Missing columns: {missing}")
    sys.exit(1)
else:
    print(f"  ✓ All required columns present")

conn.close()

# Summary
print("\n" + "=" * 80)
print("TEST SUMMARY")
print("=" * 80)
print("✓ Database has products")
print("✓ Flask route is registered")
print("✓ API endpoint responds (may need auth)")
print("✓ Database structure is correct")
print("\nIf products still not visible in frontend:")
print("1. Ensure Flask server is running (check terminal)")
print("2. Restart both servers: Ctrl+C then run 'npm run dev'")
print("3. Clear browser cache and refresh")
print("4. Check browser console (F12) for errors")
print("=" * 80)

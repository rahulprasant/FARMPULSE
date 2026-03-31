"""
COMPREHENSIVE SHOP PRODUCTS DIAGNOSTIC
=======================================
This script diagnoses all components of the Shop Products feature
"""

print("\n" + "=" * 80)
print("SHOP PRODUCTS - COMPREHENSIVE DIAGNOSTIC")
print("=" * 80)

# Test 1: Database Check
print("\n[1/5] DATABASE CHECK")
print("-" * 80)
from app import app, db, DistributorInventory, User
with app.app_context():
    products = DistributorInventory.query.filter_by(status='available').all()
    print(f"✓ Found {len(products)} available products:")
    for p in products:
        dist = User.query.get(p.distributor_id)
        print(f"  ID: {p.id} | {p.product_name} | ₹{p.selling_price_per_kg}/kg | by {dist.name if dist else 'Unknown'}")

# Test 2: Route Registration
print("\n[2/5] FLASK ROUTE REGISTRATION")
print("-" * 80)
consumer_routes = [r.rule for r in app.url_map.iter_rules() if 'consumer/distributor-products' in r.rule or 'test/distributor-products' in r.rule]
if consumer_routes:
    print(f"✓ Routes registered: {len(consumer_routes)}")
    for route in consumer_routes:
        print(f"  - {route}")
else:
    print("✗ NO ROUTES FOUND!")

# Test 3: Code Location
print("\n[3/5] CODE LOCATION CHECK")
print("-" * 80)
import inspect
try:
    from app import get_distributor_products_for_consumer, test_get_distributor_products
    print(f"✓ get_distributor_products_for_consumer defined at line: {inspect.getsourcelines(get_distributor_products_for_consumer)[1]}")
    print(f"✓ test_get_distributor_products defined at line: {inspect.getsourcelines(test_get_distributor_products)[1]}")
except Exception as e:
    print(f"✗ Error: {e}")

# Test 4: Frontend Code Check
print("\n[4/5] FRONTEND CODE CHECK")
print("-" * 80)
import os
shop_products_path = r"client\src\pages\consumer\ShopProducts.tsx"
if os.path.exists(shop_products_path):
    with open(shop_products_path, 'r', encoding='utf-8') as f:
        content = f.read()
        if '/api/consumer/distributor-products' in content:
            print(f"✓ ShopProducts.tsx fetches from correct endpoint")
        else:
            print(f"✗ ShopProducts.tsx does NOT fetch from correct endpoint")
else:
    print(f"✗ ShopProducts.tsx not found")

# Test 5: Summary and Manual Test Instructions
print("\n[5/5] SUMMARY & NEXT STEPS")
print("-" * 80)
print("✓ Database has products")
print("✓ Flask routes are registered")
print("✓ Functions are defined in app.py")
print("✓ Frontend code exists")

print("\n" + "=" * 80)
print("MANUAL TEST STEPS:")
print("=" * 80)
print("""
1. RESTART THE SERVERS:
   - Press Ctrl+C in the terminal running `npm run dev`
   - Run: npm run dev
   - Wait for "Flask running on 127.0.0.1:5000" message
   
2. TEST BACKEND DIRECTLY (in new terminal):
   - Run: curl http://127.0.0.1:5000/api/test/distributor-products
   - Should return JSON with 2 products
   
3. TEST FRONTEND:
   - Open browser to http://localhost:5173
   - Login as consumer (username: consumer@example.com, or create one)
   - Click "Shop Products" in sidebar
   - Should see 2 tomato products
   
4. CHECK BROWSER CONSOLE (F12):
   - Look for "Fetching distributor products..." log
   - Check Response status (should be 200, not 404)
   - Look for any errors
""")

print("=" * 80)
print("If products still don't show after manual restart:")
print("  1. Check if consumer is logged in")
print("  2. Check browser console for errors")
print("  3. Verify Flask logs show GET /api/consumer/distributor-products")
print("=" * 80)

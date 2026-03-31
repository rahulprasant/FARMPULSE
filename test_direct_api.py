"""Direct test of the consumer API endpoint"""
import requests

# Test 1: Test endpoint (no auth)
print("Test 1: Testing /api/test/distributor-products (no auth required)")
try:
    resp = requests.get('http://127.0.0.1:5000/api/test/distributor-products')
    print(f"Status: {resp.status_code}")
    if resp.status_code == 200:
        data = resp.json()
        print(f"Products: {len(data)}")
        for p in data[:2]:
            print(f"  - {p['productName']}: ₹{p['sellingPricePerKg']}/kg")
    else:
        print(f"Response: {resp.text}")
except Exception as e:
    print(f"Error: {e}")

# Test 2: Consumer endpoint (needs auth)
print("\nTest 2: Testing /api/consumer/distributor-products (needs consumer auth)")
try:
    resp = requests.get('http://127.0.0.1:5000/api/consumer/distributor-products')
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.text[:200]}")
except Exception as e:
    print(f"Error: {e}")

# Test 3: Check all routes
print("\nTest 3: Checking if routes are registered")
from app import app
consumer_routes = [r.rule for r in app.url_map.iter_rules() if 'consumer/distributor-products' in r.rule or 'test/distributor-products' in r.rule]
print(f"Found routes: {consumer_routes}")

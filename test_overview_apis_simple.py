"""
Simple script to directly test overview pages API endpoints assuming we're already logged in
"""
import requests
import json

BASE_URL = "http://localhost:5000"

def test_endpoint(name, url):
    """Test an API endpoint"""
    try:
        response = requests.get(f"{BASE_URL}{url}")
        print(f"\n{'='*70}")
        print(f"Testing: {name}")
        print(f"URL: {url}")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ SUCCESS")
            print(f"Response type: {type(data)}")
            if isinstance(data, dict):
                print(f"Keys: {list(data.keys())[:10]}")  # First 10 keys
            elif isinstance(data, list):
                print(f"Items count: {len(data)}")
                if len(data) > 0:
                    print(f"First item keys: {list(data[0].keys()) if isinstance(data[0], dict) else 'N/A'}")
        elif response.status_code == 401:
            print(f"⚠️ UNAUTHORIZED - Need to login first")
        else:
            print(f"❌ FAILED")
            print(f"Response: {response.text[:200]}")
            
    except Exception as e:
        print(f"❌ EXCEPTION: {str(e)}")

print("="*70)
print("OVERVIEW PAGES API ENDPOINT TEST")
print("="*70)

# Test Farmer endpoints
print("\n\n>>> FARMER OVERVIEW ENDPOINTS <<<")
test_endpoint("Farmer Stats", "/api/farmer/stats")
test_endpoint("Farmer Tasks", "/api/farmer/tasks?limit=5")
test_endpoint("Farmer Crops", "/api/farmer/crops")

# Test Distributor endpoints  
print("\n\n>>> DISTRIBUTOR OVERVIEW ENDPOINTS <<<")
test_endpoint("Distributor Inventory", "/api/distributor/inventory")
test_endpoint("Distributor Orders", "/api/distributor/orders")
test_endpoint("Distributor Products", "/api/distributor/products")

# Test Consumer endpoints
print("\n\n>>> CONSUMER OVERVIEW ENDPOINTS <<<")
test_endpoint("Marketplace Products", "/api/marketplace/products")
test_endpoint("Consumer Orders", "/api/consumer/orders")

print("\n" + "="*70)
print("Test Complete - All endpoints checked")
print("="*70)

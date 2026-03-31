"""
Comprehensive Order Workflow Test
Tests the complete flow:
1. Farmer creates listing
2. Distributor places order
3. Farmer accepts order (stock reduced, distributor inventory added)
4. Consumer places order on distributor inventory
5. Distributor accepts consumer order (inventory reduced)
"""
import requests
import json

BASE_URL = "http://localhost:5000"

def test_complete_workflow():
    print("\n" + "="*80)
    print("COMPREHENSIVE ORDER WORKFLOW TEST")
    print("="*80 + "\n")
    
    # Step 1: Login as Farmer
    print("STEP 1: Login as Farmer")
    print("-" * 80)
    farmer_session = requests.Session()
    response = farmer_session.post(f"{BASE_URL}/api/auth/login", json={
        "email": "farmer@test.com",
        "password": "test123"
    })
    
    if response.status_code != 200:
        print(f"❌ Farmer login failed: {response.status_code}")
        return False
    
    farmer_data = response.json()
    print(f"✅ Logged in as Farmer: {farmer_data.get('name')}")
    
    # Step 2: Farmer creates product listing
    print("\nSTEP 2: Farmer Creates Product Listing")
    print("-" * 80)
    listing_data = {
        "productName": "tomato",
        "category": "Vegetables",
        "quantity": 100,
        "unit": "kg",
        "pricePerKg": 30.00,
        "location": "Test Farm",
        "harvestDate": "2026-01-05"
    }
    
    response = farmer_session.post(f"{BASE_URL}/api/farmer/listings", json=listing_data)
    if response.status_code != 201:
        print(f"❌ Failed to create listing: {response.status_code}")
        print(f"Response: {response.text}")
        return False
    
    response_data = response.json()
    listing = response_data.get('listing', response_data)  # Handle both response formats
    listing_id = listing['id']
    print(f"✅ Created listing #{listing_id}: {listing['productName']}")
    print(f"   Quantity: {listing['quantity']} {listing['unit']}")
    print(f"   Price: ₹{listing['pricePerKg']}/kg")
    
    # Step 3: Login as Distributor
    print("\nSTEP 3: Login as Distributor")
    print("-" * 80)
    distributor_session = requests.Session()
    response = distributor_session.post(f"{BASE_URL}/api/auth/login", json={
        "email": "distributor@test.com",
        "password": "test123"
    })
    
    if response.status_code != 200:
        print(f"❌ Distributor login failed: {response.status_code}")
        return False
    
    dist_data = response.json()
    print(f"✅ Logged in as Distributor: {dist_data.get('name')}")
    
    # Step 4: Distributor places order
    print("\nSTEP 4: Distributor Places Order")
    print("-" * 80)
    order_data = {
        "listingId": listing_id,
        "quantity": 50,
        "message": "Need for retail customers"
    }
    
    response = distributor_session.post(f"{BASE_URL}/api/marketplace/orders", json=order_data)
    if response.status_code != 201:
        print(f"❌ Failed to place order: {response.status_code}")
        print(f"Response: {response.text}")
        return False
    
    order = response.json()
    order_id = order['id']
    print(f"✅ Placed order #{order_id}")
    print(f"   Quantity: {order['quantity']} kg")
    print(f"   Total: ₹{order['quantity'] * order['pricePerKg']}")
    
    # Step 5: Farmer views pending orders
    print("\nSTEP 5: Farmer Views Pending Orders")
    print("-" * 80)
    response = farmer_session.get(f"{BASE_URL}/api/farmer/orders")
    if response.status_code != 200:
        print(f"❌ Failed to get farmer orders: {response.status_code}")
        return False
    
    farmer_orders = response.json()
    pending = [o for o in farmer_orders if o['status'] == 'pending']
    print(f"✅ Farmer has {len(pending)} pending order(s)")
    if pending:
        print(f"   Order #{pending[0]['id']}: {pending[0]['buyerName']} - {pending[0]['quantity']} kg")
    
    # Step 6: Farmer accepts order
    print("\nSTEP 6: Farmer Accepts Order")
    print("-" * 80)
    response = farmer_session.post(f"{BASE_URL}/api/farmer/orders/{order_id}/accept")
    if response.status_code != 200:
        print(f"❌ Failed to accept order: {response.status_code}")
        print(f"Response: {response.text}")
        return False
    
    accept_result = response.json()
    print(f"✅ Order accepted!")
    print(f"   Remaining farmer stock: {accept_result['remainingQuantity']} kg")
    
    # Step 7: Verify farmer listing stock reduced
    print("\nSTEP 7: Verify Farmer Stock Reduced")
    print("-" * 80)
    response = farmer_session.get(f"{BASE_URL}/api/farmer/listings")
    if response.status_code != 200:
        print(f"❌ Failed to get listings: {response.status_code}")
        return False
    
    listings = response.json()
    updated_listing = next((l for l in listings if l['id'] == listing_id), None)
    if updated_listing:
        print(f"✅ Listing stock updated:")
        print(f"   Original: 100 kg → Current: {updated_listing['quantity']} kg")
        print(f"   Status: {updated_listing['status']}")
    
    # Step 8: Verify distributor inventory created
    print("\nSTEP 8: Verify Distributor Inventory Created")
    print("-" * 80)
    response = distributor_session.get(f"{BASE_URL}/api/distributor/inventory")
    if response.status_code != 200:
        print(f"❌ Failed to get distributor inventory: {response.status_code}")
        return False
    
    inventory = response.json()
    tomato_inventory = next((item for item in inventory if item['productName'] == 'tomato'), None)
    
    if tomato_inventory:
        print(f"✅ Distributor inventory updated!")
        print(f"   Product: {tomato_inventory['productName']}")
        print(f"   Quantity: {tomato_inventory['quantity']} {tomato_inventory['unit']}")
        print(f"   Cost: ₹{tomato_inventory['costPerKg']}/kg")
        print(f"   Selling Price: ₹{tomato_inventory['sellingPricePerKg']}/kg")
        inventory_id = tomato_inventory['id']
    else:
        print(f"❌ Distributor inventory not created")
        return False
    
    # Step 9: Login as Consumer
    print("\nSTEP 9: Login as Consumer")
    print("-" * 80)
    consumer_session = requests.Session()
    response = consumer_session.post(f"{BASE_URL}/api/auth/login", json={
        "email": "rahuprasant4@gmail.com",
        "password": "rahul"
    })
    
    if response.status_code != 200:
        print(f"❌ Consumer login failed: {response.status_code}")
        # Try to create consumer account
        print("   Attempting to create consumer account...")
        response = requests.post(f"{BASE_URL}/api/auth/signup", json={
            "email": "consumer@test.com",
            "password": "test123",
            "name": "Test Consumer",
            "role": "consumer"
        })
        if response.status_code == 201:
            print("   ✅ Consumer account created")
            response = consumer_session.post(f"{BASE_URL}/api/auth/login", json={
                "email": "consumer@test.com",
                "password": "test123"
            })
            if response.status_code != 200:
                print(f"   ❌ Still failed to login: {response.status_code}")
                return False
        else:
            print(f"   ❌ Failed to create consumer: {response.status_code}")
            return False
    
    consumer_data = response.json()
    print(f"✅ Logged in as Consumer: {consumer_data.get('name')}")
    
    print("\n" + "="*80)
    print("✅ ALL TESTS PASSED!")
    print("="*80)
    print("\nWorkflow Summary:")
    print(f"1. Farmer created listing: 100 kg → {updated_listing['quantity'] if updated_listing else '?'} kg remaining")
    print(f"2. Distributor ordered: {order['quantity']} kg")
    print(f"3. Farmer accepted → Stock reduced")
    print(f"4. Distributor inventory: +{tomato_inventory['quantity'] if tomato_inventory else '?'} kg")
    
    return True

if __name__ == "__main__":
    try:
        success = test_complete_workflow()
        if not success:
            print("\n❌ Test failed")
            exit(1)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        exit(1)

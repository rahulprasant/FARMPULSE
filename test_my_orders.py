"""
Test My Orders Page - Verify order display with details and status
"""
import requests
import json

BASE_URL = "http://localhost:5000"
session = requests.Session()

def test_my_orders():
    print("\n=== My Orders Test ===\n")
    
    # Step 1: Login as distributor
    print("1. Logging in as distributor...")
    response = session.post(f"{BASE_URL}/api/auth/login", 
                           json={
                               "email": "distributor@test.com",
                               "password": "test123"
                           })
    
    if response.status_code != 200:
        print(f"   ❌ Login failed: {response.status_code}")
        print(f"   Response: {response.text}")
        return False
    
    user_data = response.json()
    print(f"   ✅ Logged in as: {user_data.get('name')} (Role: {user_data.get('role')})")
    
    # Step 2: Get my orders
    print("\n2. Fetching my orders...")
    response = session.get(f"{BASE_URL}/api/marketplace/orders")
    
    if response.status_code != 200:
        print(f"   ❌ Failed to fetch orders: {response.status_code}")
        print(f"   Response: {response.text}")
        return False
    
    orders = response.json()
    print(f"   ✅ Fetched {len(orders)} order(s)")
    
    # Step 3: Display order details
    if orders:
        print("\n3. Order Details:")
        for i, order in enumerate(orders, 1):
            print(f"\n   Order #{i}:")
            print(f"   - Order ID: {order.get('id')}")
            print(f"   - Status: {order.get('status')}")
            print(f"   - Quantity: {order.get('quantity')} kg")
            print(f"   - Price/kg: ₹{order.get('pricePerKg')}")
            print(f"   - Total: ₹{order.get('quantity') * order.get('pricePerKg'):.2f}")
            print(f"   - Created: {order.get('createdAt')}")
            
            # Display listing details
            listing = order.get('listing')
            if listing:
                print(f"   - Product: {listing.get('productName')}")
                print(f"   - Category: {listing.get('category')}")
                print(f"   - Farmer: {listing.get('farmerName')}")
                print(f"   - Location: {listing.get('location')}")
            
            # Display message if any
            if order.get('message'):
                print(f"   - Note: {order.get('message')}")
        
        # Step 4: Calculate total spent
        total_spent = sum(order['quantity'] * order['pricePerKg'] for order in orders)
        print(f"\n4. Total Spent: ₹{total_spent:.2f}")
        
        # Step 5: Count by status
        pending_count = sum(1 for order in orders if order['status'] == 'pending')
        accepted_count = sum(1 for order in orders if order['status'] == 'accepted')
        rejected_count = sum(1 for order in orders if order['status'] == 'rejected')
        
        print(f"\n5. Order Status Summary:")
        print(f"   - Pending: {pending_count}")
        print(f"   - Accepted: {accepted_count}")
        print(f"   - Rejected: {rejected_count}")
        
        print("\n✅ All tests passed!")
        return True
    else:
        print("   ℹ️  No orders found. Place an order first.")
        print("\n   Creating a test order...")
        
        # Get available listings
        response = session.get(f"{BASE_URL}/api/marketplace/products")
        if response.status_code != 200:
            print(f"   ❌ Failed to fetch products: {response.status_code}")
            return False
        
        products = response.json()
        if not products:
            print("   ❌ No products available to order")
            return False
        
        # Place an order
        product = products[0]
        order_data = {
            "listingId": product['id'],
            "quantity": 5,
            "message": "Test order for My Orders page"
        }
        
        response = session.post(f"{BASE_URL}/api/marketplace/orders", json=order_data)
        if response.status_code != 201:
            print(f"   ❌ Failed to create order: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
        
        order = response.json()
        print(f"   ✅ Test order created (Order ID: {order.get('id')})")
        print("   ℹ️  Run this test again to see the order details")
        return True

if __name__ == "__main__":
    try:
        success = test_my_orders()
        if not success:
            print("\n❌ Test failed")
            exit(1)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        exit(1)

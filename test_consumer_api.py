import requests

# Test the consumer distributor products endpoint
try:
    response = requests.get('http://localhost:5000/api/consumer/distributor-products')
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.text}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"\nProducts found: {len(data)}")
        for product in data:
            print(f"  - {product['productName']}: ₹{product['sellingPricePerKg']}/kg")
    elif response.status_code == 401:
        print("\n⚠️  Authentication required. This endpoint requires login.")
        print("This is expected - the endpoint needs a logged-in consumer user.")
    else:
        print(f"\n❌ Error: {response.status_code}")
        
except requests.exceptions.ConnectionError:
    print("❌ Could not connect to Flask server on port 5000")
    print("Make sure the Flask server is running!")
except Exception as e:
    print(f"❌ Error: {e}")

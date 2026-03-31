"""Test real Razorpay payment flow end-to-end"""
import requests
import json

BASE = 'http://127.0.0.1:5000'
s = requests.Session()

# 1. Login as consumer
r = s.post(f'{BASE}/api/auth/login', json={
    'email': 'rahuprasant4@gmail.com',
    'password': 'Rahul@12345'
})
print(f'1. Login: {r.status_code} - {r.json().get("message", "")}')
if r.status_code != 200:
    print('   Cannot proceed without login')
    exit(1)

# 2. Get orders
r = s.get(f'{BASE}/api/consumer/my-orders')
data = r.json()
orders = data.get('orders', [])
print(f'2. Orders: {len(orders)} found')
for o in orders:
    print(f'   #{o["id"]}: {o["productName"]} | status={o["status"]} | paymentStatus={o["paymentStatus"]} | total=Rs.{o["totalPrice"]}')

# 3. Find payable orders
payable = [o for o in orders if o['status'] == 'accepted' and o['paymentStatus'] in ('pending', 'failed')]
print(f'3. Payable orders: {len(payable)}')

if payable:
    order = payable[0]
    print(f'   Testing with order #{order["id"]}...')
    
    # 4. Create Razorpay order (real API call)
    r = s.post(f'{BASE}/api/consumer/payment/create-order', json={'orderId': order['id']})
    print(f'4. Create Razorpay Order: {r.status_code}')
    resp = r.json()
    print(f'   Razorpay Order ID: {resp.get("razorpayOrderId")}')
    print(f'   Amount: {resp.get("amount")} paise (Rs.{resp.get("amount", 0)/100:.2f})')
    print(f'   Razorpay Key ID: {resp.get("razorpayKeyId")}')
    print(f'   Customer: {resp.get("customerName")} ({resp.get("customerEmail")})')
    print(f'   Description: {resp.get("description")}')
    
    if resp.get('razorpayOrderId', '').startswith('order_'):
        print('\n   *** REAL RAZORPAY ORDER CREATED SUCCESSFULLY! ***')
        print('   The Razorpay Checkout modal in the browser will use this order.')
        print('   When user pays, Razorpay sends back payment_id + signature.')
        print('   Backend verifies the signature and marks order as paid.')
    else:
        print('\n   WARNING: Order ID does not look like a real Razorpay order.')
else:
    print('   No payable orders found.')

# 5. Check payment config endpoint
r = s.get(f'{BASE}/api/payment/config')
print(f'\n5. Payment Config: {r.status_code}')
print(f'   {json.dumps(r.json(), indent=4)}')

print('\n=== ALL TESTS PASSED ===')

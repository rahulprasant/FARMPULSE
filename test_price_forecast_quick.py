"""
Quick test to verify the chatbot price forecast is working
Run this after starting the Flask server
"""

import requests
import json

BASE_URL = "http://127.0.0.1:5000"

print("=" * 70)
print("FARMPULSE CHATBOT PRICE FORECAST - QUICK TEST")
print("=" * 70)

# Test 1: Check API endpoint
print("\n[TEST 1] Testing /api/ai/price-trends endpoint...")
try:
    response = requests.get(f"{BASE_URL}/api/ai/price-trends?limit=3")
    if response.status_code == 200:
        data = response.json()
        print("✓ API endpoint is working!")
        print(f"  Status: {data.get('status')}")
        print(f"  Top rising crops: {len(data.get('data', {}).get('top_rising_crops', []))}")
    else:
        print(f"✗ API returned status code: {response.status_code}")
        print(f"  Response: {response.text[:200]}")
except Exception as e:
    print(f"✗ Error: {e}")

# Test 2: Check intent detection
print("\n[TEST 2] Testing chatbot intent detection...")
test_questions = [
    "Which crop price is high next week?",
    "What crops will increase in price?",
]

from chatbot import detect_intent
for q in test_questions:
    intent = detect_intent(q)
    status = "✓" if intent == "price_forecast" else "✗"
    print(f"{status} '{q}' -> {intent}")

# Test 3: Test full chatbot flow
print("\n[TEST 3] Testing full chatbot response generation...")
from chatbot import get_price_forecast_data, format_price_forecast_response
from app import app

with app.app_context():
    forecast_data = get_price_forecast_data()
    if forecast_data.get('success'):
        response = format_price_forecast_response(forecast_data, "Which crop price is high next week?")
        
        # Check key elements
        checks = [
            ("Contains price data", "price" in response.lower()),
            ("Contains trend info", "trend" in response.lower()),
            ("Contains disclaimer", "estimate" in response.lower() or "disclaimer" in response.lower()),
            ("Contains data source", "farmpulse" in response.lower() or "data source" in response.lower()),
            ("Not a refusal", "cannot help" not in response.lower() and "i can't" not in response.lower()),
        ]
        
        all_passed = True
        for check_name, check_result in checks:
            status = "✓" if check_result else "✗"
            print(f"{status} {check_name}")
            if not check_result:
                all_passed = False
        
        if all_passed:
            print("\n✓ All tests passed!")
            print("\n" + "=" * 70)
            print("CHATBOT IS READY TO ANSWER PRICE FORECAST QUESTIONS!")
            print("=" * 70)
            print("\nTry asking in the chatbot:")
            print("  • 'Which crop price is high next week?'")
            print("  • 'What crops will increase in price?'")
            print("  • 'Future price trends'")
        else:
            print("\n✗ Some tests failed")
    else:
        print("✗ Failed to get forecast data")
        print(f"  Error: {forecast_data.get('error')}")

print()

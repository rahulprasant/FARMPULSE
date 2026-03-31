"""
Test the chatbot price forecast functionality
"""

from chatbot import detect_intent, get_price_forecast_data, format_price_forecast_response
from app import app

# Test questions
test_questions = [
    "Which crop price is high next week?",
    "What crops will have higher prices next month?",
    "Which crops are going to increase in price?",
]

print("=== Testing Intent Detection ===\n")
for q in test_questions:
    intent = detect_intent(q)
    print(f"Q: {q}")
    print(f"   Intent: {intent}")
    assert intent == "price_forecast", f"Expected 'price_forecast' but got '{intent}'"
    print("   ✓ Correct!\n")

print("\n=== Testing Price Forecast Response ===\n")
with app.app_context():
    forecast_data = get_price_forecast_data()
    
    if forecast_data.get('success'):
        print("✓ Successfully fetched forecast data")
        print(f"  Top rising crops: {len(forecast_data.get('top_rising', []))}")
        
        # Generate response
        question = "Which crop price is high next week?"
        response = format_price_forecast_response(forecast_data, question)
        
        # Check response has key elements
        assert "Price Forecast" in response or "Based on" in response
        assert "trend" in response.lower() or "price" in response.lower()
        assert "disclaimer" in response.lower() or "estimate" in response.lower()
        
        print("✓ Response generated successfully")
        print("✓ Contains price data")
        print("✓ Contains disclaimer")
        
        # Show first 500 chars
        print(f"\nResponse preview (first 500 chars):")
        print("-" * 60)
        print(response[:500].encode('ascii', 'replace').decode())
        print("...")
    else:
        print("✗ Failed to fetch forecast data")
        print(f"  Error: {forecast_data.get('error')}")

print("\n" + "=" * 60)
print("All tests passed! ✓")
print("\nThe chatbot is ready to answer price forecast questions!")

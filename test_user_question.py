"""
Quick test for the specific user question
"""

from chatbot import detect_intent, generate_strict_response

# Test the exact question the user asked
message = "how can i buy the product"
user_role = "distributor"

print("="*80)
print("Testing User's Question")
print("="*80)
print(f"\nQuestion: '{message}'")
print(f"Role: {user_role}")

intent = detect_intent(message, user_role)
print(f"\nDetected Intent: {intent}")

user_profile = {
    "location": "Karnataka",
    "company_name": "Test Distribution Co"
}

response = generate_strict_response(message, intent, user_profile, user_role)

print(f"\nBot Response Preview:")
print("="*80)
print(response[:800] if len(response) > 800 else response)
print("="*80)

if intent == "distributor_buying":
    print("\n✅ SUCCESS! Question properly detected as buying from farmers query")
else:
    print(f"\n❌ FAILED! Expected 'distributor_buying' but got '{intent}'")

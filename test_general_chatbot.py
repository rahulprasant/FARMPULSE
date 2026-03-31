"""
Test General Questions Functionality in Chatbot
Tests that chatbot can now answer both agriculture and general questions
"""

from chatbot import (
    detect_intent, 
    is_agriculture_question
)

def test_general_questions():
    """Test if general questions are accepted"""
    print("\n" + "="*80)
    print("TESTING GENERAL QUESTIONS ACCEPTANCE")
    print("="*80)
    
    test_cases = [
        # General questions
        ("What is 2+2?", "farmer", True, "general_question"),
        ("Who is the president?", "farmer", True, "general_question"),
        ("What's the weather today?", "farmer", True, "general_question"),
        ("Explain photosynthesis", "farmer", True, "general_question"),
        ("Calculate 15% of 100", "distributor", True, "general_question"),
        
        # Agriculture questions (should still work)
        ("How to grow tomato?", "farmer", True, "crop_growth"),
        ("Market price for onions?", "farmer", True, "market_advice"),
        ("Which crops will have high price next week?", "farmer", True, "price_forecast"),
        
        # Distributor questions (should still work)
        ("How to buy from farmers?", "distributor", True, "distributor_buying"),
        ("Best selling strategies?", "distributor", True, "distributor_selling"),
    ]
    
    passed = 0
    failed = 0
    
    for message, role, should_accept, expected_intent in test_cases:
        is_accepted = is_agriculture_question(message, role)
        detected_intent = detect_intent(message, role)
        
        if is_accepted == should_accept and detected_intent == expected_intent:
            status = "✓ PASS"
            passed += 1
        else:
            status = "✗ FAIL"
            failed += 1
        
        print(f"\n{status}")
        print(f"Message: {message}")
        print(f"Role: {role}")
        print(f"Accepted: {is_accepted} (expected: {should_accept})")
        print(f"Intent: {detected_intent} (expected: {expected_intent})")
    
    print("\n" + "="*80)
    print(f"RESULTS: {passed} passed, {failed} failed")
    print("="*80)
    
    return failed == 0


def main():
    """Run all tests"""
    print("\n" + "="*80)
    print("GENERAL QUESTIONS CHATBOT TEST SUITE")
    print("="*80)
    
    try:
        success = test_general_questions()
        
        if success:
            print("\n✅ ALL TESTS PASSED!")
            print("\nThe chatbot now accepts:")
            print("  ✓ Agriculture questions (specialized responses)")
            print("  ✓ Distributor business questions (specialized responses)")
            print("  ✓ General knowledge questions (general responses)")
            print("  ✓ Math/calculations")
            print("  ✓ Explanations and definitions")
            print("  ✓ Any other questions users might ask")
        else:
            print("\n⚠️ SOME TESTS FAILED - Review results above")
        
        print("\n" + "="*80)
        
    except Exception as e:
        print(f"\n✗ TEST FAILED WITH ERROR: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()

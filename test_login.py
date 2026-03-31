#!/usr/bin/env python3
import requests
import json
import sys

# Test the login endpoint
url = "http://127.0.0.1:5000/api/auth/login"
test_data = {
    "email": "test@example.com",
    "password": "password123"
}

try:
    response = requests.post(url, json=test_data)
    print(f"Status Code: {response.status_code}")
    print(f"Response Headers: {dict(response.headers)}")
    print(f"Response Body: {response.text}")
    try:
        json_data = response.json()
        print(f"JSON Response: {json.dumps(json_data, indent=2)}")
    except:
        pass
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()

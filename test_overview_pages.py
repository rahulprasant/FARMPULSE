"""
Test script to verify all overview/dashboard pages are working properly with data.
Tests Farmer, Distributor, and Consumer overview pages.
"""

import requests
from requests import Session
import json
import sys

BASE_URL = "http://localhost:5000"

class OverviewTester:
    def __init__(self):
        self.session = Session()
        self.results = []
    
    def log(self, message, status="INFO"):
        """Log messages with status"""
        symbol = {"INFO": "ℹ️", "SUCCESS": "✅", "ERROR": "❌", "WARNING": "⚠️"}
        print(f"{symbol.get(status, 'ℹ️')} {message}")
        
    def test_endpoint(self, name, url, expected_keys=None, role=""):
        """Test an API endpoint and verify response structure"""
        try:
            response = self.session.get(f"{BASE_URL}{url}")
            
            if response.status_code == 200:
                data = response.json()
                
                # Check for expected keys if provided
                if expected_keys:
                    missing_keys = [key for key in expected_keys if key not in data]
                    if missing_keys:
                        self.log(f"{role} {name}: Missing keys: {missing_keys}", "WARNING")
                        return False
                    
                self.log(f"{role} {name}: OK - {len(data)} items" if isinstance(data, list) else f"{role} {name}: OK", "SUCCESS")
                return True
            elif response.status_code == 401:
                self.log(f"{role} {name}: Not authenticated", "WARNING")
                return False
            else:
                self.log(f"{role} {name}: Failed with status {response.status_code}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"{role} {name}: Exception - {str(e)}", "ERROR")
            return False
    
    def login(self, role, email, password):
        """Login as specific role"""
        try:
            response = self.session.post(
                f"{BASE_URL}/api/auth/login",
                json={"email": email, "password": password}
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"Logged in as {role}: {data.get('user', {}).get('name', email)}", "SUCCESS")
                return True
            else:
                self.log(f"Login failed for {role}: {response.text}", "ERROR")
                return False
        except Exception as e:
            self.log(f"Login exception for {role}: {str(e)}", "ERROR")
            return False
    
    def logout(self):
        """Logout current user"""
        try:
            self.session.post(f"{BASE_URL}/api/auth/logout")
            self.log("Logged out", "INFO")
        except:
            pass
    
    def test_farmer_overview(self):
        """Test Farmer Dashboard Overview"""
        self.log("\n=== TESTING FARMER OVERVIEW PAGE ===", "INFO")
        
        # Test farmer stats endpoint
        stats_ok = self.test_endpoint(
            "Stats API",
            "/api/farmer/stats",
            expected_keys=['totalArea', 'totalCrops', 'growingCrops', 'harvestedCrops'],
            role="FARMER"
        )
        
        # Test tasks endpoint
        tasks_ok = self.test_endpoint(
            "Tasks API",
            "/api/farmer/tasks?limit=5",
            role="FARMER"
        )
        
        # Test crops endpoint
        crops_ok = self.test_endpoint(
            "Crops API",
            "/api/farmer/crops",
            role="FARMER"
        )
        
        return stats_ok and tasks_ok and crops_ok
    
    def test_distributor_overview(self):
        """Test Distributor Dashboard Overview"""
        self.log("\n=== TESTING DISTRIBUTOR OVERVIEW PAGE ===", "INFO")
        
        # Test inventory stats
        inventory_ok = self.test_endpoint(
            "Inventory API",
            "/api/distributor/inventory",
            role="DISTRIBUTOR"
        )
        
        # Test orders (consumer orders)
        orders_ok = self.test_endpoint(
            "Consumer Orders API",
            "/api/distributor/consumer-orders",
            role="DISTRIBUTOR"
        )
        
        # Test stats
        stats_ok = self.test_endpoint(
            "Stats API",
            "/api/distributor/stats",
            role="DISTRIBUTOR"
        )
        
        return inventory_ok and orders_ok and stats_ok
    
    def test_consumer_overview(self):
        """Test Consumer Dashboard Overview (Marketplace)"""
        self.log("\n=== TESTING CONSUMER OVERVIEW PAGE ===", "INFO")
        
        # Test marketplace products
        marketplace_ok = self.test_endpoint(
            "Marketplace API",
            "/api/marketplace/products",
            role="CONSUMER"
        )
        
        # Test distributor products
        products_ok = self.test_endpoint(
            "Distributor Products API",
            "/api/consumer/distributor-products",
            role="CONSUMER"
        )
        
        # Test consumer stats
        stats_ok = self.test_endpoint(
            "Stats API",
            "/api/consumer/stats",
            role="CONSUMER"
        )
        
        return marketplace_ok and products_ok and stats_ok
    
    def run_all_tests(self):
        """Run all overview page tests"""
        self.log("🚀 Starting Overview Pages Test Suite", "INFO")
        self.log(f"Testing against: {BASE_URL}\n", "INFO")
        
        all_passed = True
        
        # Test Farmer Overview
        self.log("Testing Farmer Role...", "INFO")
        if self.login("farmer", "farmer@test.com", "password123"):
            farmer_ok = self.test_farmer_overview()
            all_passed = all_passed and farmer_ok
            self.logout()
        else:
            self.log("Skipping farmer tests - login failed", "WARNING")
            all_passed = False
        
        # Test Distributor Overview
        self.log("\nTesting Distributor Role...", "INFO")
        if self.login("distributor", "distributor@test.com", "password123"):
            distributor_ok = self.test_distributor_overview()
            all_passed = all_passed and distributor_ok
            self.logout()
        else:
            self.log("Skipping distributor tests - login failed", "WARNING")
            all_passed = False
        
        # Test Consumer Overview
        self.log("\nTesting Consumer Role...", "INFO")
        if self.login("consumer", "rahuprasant4@gmail.com", "password123"):
            consumer_ok = self.test_consumer_overview()
            all_passed = all_passed and consumer_ok
            self.logout()
        else:
            self.log("Skipping consumer tests - login failed", "WARNING")
            all_passed = False
        
        # Summary
        self.log("\n" + "="*50, "INFO")
        if all_passed:
            self.log("✅ ALL OVERVIEW PAGES WORKING PROPERLY!", "SUCCESS")
            return 0
        else:
            self.log("❌ SOME OVERVIEW PAGES HAVE ISSUES", "ERROR")
            return 1


def main():
    """Main test runner"""
    tester = OverviewTester()
    exit_code = tester.run_all_tests()
    sys.exit(exit_code)


if __name__ == "__main__":
    main()

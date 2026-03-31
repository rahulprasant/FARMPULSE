#!/usr/bin/env python3
"""
FARM PULSE Support Console - System Verification Script
Tests backend API endpoints and database connectivity
"""
import requests
import sys
import json
from datetime import datetime

BACKEND_URL = 'http://localhost:5000'
API_BASE = f'{BACKEND_URL}/api'

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    RESET = '\033[0m'

def print_status(status, message):
    """Print formatted status message."""
    if status == 'OK':
        print(f"{Colors.GREEN}✓{Colors.RESET} {message}")
    elif status == 'ERROR':
        print(f"{Colors.RED}✗{Colors.RESET} {message}")
    elif status == 'WARNING':
        print(f"{Colors.YELLOW}⚠{Colors.RESET} {message}")
    else:
        print(f"{Colors.BLUE}ℹ{Colors.RESET} {message}")

def test_backend_connection():
    """Test if backend is running."""
    print("\n" + "=" * 60)
    print("1. Backend Connection")
    print("=" * 60)
    
    try:
        response = requests.get(f'{BACKEND_URL}/', timeout=3)
        print_status('OK', f"Backend is running on {BACKEND_URL}")
        return True
    except requests.exceptions.ConnectionError:
        print_status('ERROR', f"Cannot connect to backend at {BACKEND_URL}")
        print("  Make sure to run: start-backend.bat")
        return False
    except Exception as e:
        print_status('ERROR', f"Connection error: {e}")
        return False

def test_auth_endpoint():
    """Test authentication endpoint."""
    print("\n" + "=" * 60)
    print("2. Authentication API")
    print("=" * 60)
    
    try:
        response = requests.get(f'{API_BASE}/auth/me', timeout=5)
        if response.status_code == 401:
            print_status('OK', "Auth endpoint is working (401 = not authenticated)")
            return True
        elif response.status_code == 200:
            user = response.json()
            print_status('OK', f"Authenticated as: {user.get('name')} ({user.get('role')})")
            return True
        else:
            print_status('WARNING', f"Unexpected status: {response.status_code}")
            return False
    except Exception as e:
        print_status('ERROR', f"Auth endpoint failed: {e}")
        return False

def test_admin_tickets_endpoint():
    """Test admin tickets endpoint."""
    print("\n" + "=" * 60)
    print("3. Admin Tickets API")
    print("=" * 60)
    
    try:
        response = requests.get(f'{API_BASE}/admin/tickets', timeout=5)
        
        if response.status_code == 401:
            print_status('OK', "Tickets endpoint exists (401 = requires admin auth)")
            return True
        elif response.status_code == 403:
            print_status('WARNING', "Endpoint exists but requires admin role")
            return True
        elif response.status_code == 200:
            data = response.json()
            total = data.get('total', 0)
            print_status('OK', f"Tickets endpoint working ({total} tickets in system)")
            return True
        else:
            print_status('WARNING', f"Unexpected status: {response.status_code}")
            return False
    except Exception as e:
        print_status('ERROR', f"Tickets endpoint failed: {e}")
        return False

def test_database():
    """Test database connectivity."""
    print("\n" + "=" * 60)
    print("4. Database")
    print("=" * 60)
    
    try:
        import os
        db_path = "farmpulse.db"
        if os.path.exists(db_path):
            size_mb = os.path.getsize(db_path) / (1024 * 1024)
            print_status('OK', f"Database exists: {db_path} ({size_mb:.2f} MB)")
            return True
        else:
            print_status('ERROR', "Database not found: farmpulse.db")
            return False
    except Exception as e:
        print_status('ERROR', f"Database check failed: {e}")
        return False

def test_frontend_ports():
    """Test if frontend ports are available."""
    print("\n" + "=" * 60)
    print("5. Frontend Ports")
    print("=" * 60)
    
    ports = {
        5173: 'Main App',
        5174: 'Delivery App',
        5178: 'Admin Panel',
        5179: 'Support Console'
    }
    
    results = {}
    for port, name in ports.items():
        try:
            response = requests.get(f'http://localhost:{port}/', timeout=1)
            if response.status_code in [200, 304]:
                print_status('OK', f"Port {port}: {name} (running)")
                results[port] = True
            else:
                print_status('WARNING', f"Port {port}: {name} (responded with {response.status_code})")
                results[port] = False
        except:
            print_status('WARNING', f"Port {port}: {name} (not running)")
            results[port] = False
    
    return results[5179]  # Check if support console is running

def test_cors_configuration():
    """Test CORS configuration."""
    print("\n" + "=" * 60)
    print("6. CORS Configuration")
    print("=" * 60)
    
    try:
        # Test if CORS headers are present
        response = requests.options(
            f'{API_BASE}/admin/tickets',
            headers={'Origin': 'http://localhost:5179'},
            timeout=5
        )
        
        cors_origin = response.headers.get('Access-Control-Allow-Origin')
        cors_creds = response.headers.get('Access-Control-Allow-Credentials')
        
        if cors_origin:
            print_status('OK', f"CORS Origin: {cors_origin}")
            print_status('OK', f"CORS Credentials: {cors_creds}")
            return True
        else:
            print_status('WARNING', "CORS headers not detected")
            return False
    except Exception as e:
        print_status('WARNING', f"CORS check failed: {e}")
        return False

def check_admin_users():
    """Check if any admin users exist."""
    print("\n" + "=" * 60)
    print("7. Admin Users")
    print("=" * 60)
    
    try:
        # This is best checked via database
        import sqlite3
        conn = sqlite3.connect('farmpulse.db')
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM users WHERE role='admin'")
        count = cursor.fetchone()[0]
        conn.close()
        
        if count > 0:
            print_status('OK', f"Found {count} admin user(s) in database")
            return True
        else:
            print_status('ERROR', "No admin users found in database")
            print("  Create admin user with:")
            print("    python")
            print("    from app import db, User")
            print("    from werkzeug.security import generate_password_hash")
            print("    admin = User(email='admin@farmpulse.com', password=generate_password_hash('password123'), name='Admin', role='admin')")
            print("    db.session.add(admin); db.session.commit()")
            return False
    except Exception as e:
        print_status('WARNING', f"Could not check admin users: {e}")
        return False

def test_support_console():
    """Test if support console frontend is running."""
    print("\n" + "=" * 60)
    print("8. Support Console Frontend")
    print("=" * 60)
    
    try:
        response = requests.get('http://localhost:5179', timeout=2)
        if response.status_code == 200:
            print_status('OK', "Support Console is running on http://localhost:5179")
            return True
        else:
            print_status('WARNING', f"Support Console responded with {response.status_code}")
            return False
    except:
        print_status('WARNING', "Support Console is not running")
        print("  Start it with: cd support-console && start.bat")
        return False

def print_summary(results):
    """Print summary of all tests."""
    print("\n" + "=" * 60)
    print("SUMMARY")
    print("=" * 60)
    
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    print(f"\nTests Passed: {passed}/{total}")
    
    if passed == total:
        print_status('OK', "All systems operational! ✓")
        print("\nNext steps:")
        print("  1. Go to http://localhost:5179")
        print("  2. Login with admin credentials")
        print("  3. Manage support tickets")
    else:
        print_status('WARNING', "Some systems need attention")
        print("\nFailed checks:")
        for name, result in results.items():
            if not result:
                print(f"  - {name}")

def main():
    """Run all tests."""
    print("\n")
    print(f"{Colors.BLUE}{'=' * 60}{Colors.RESET}")
    print(f"{Colors.BLUE}FARM PULSE - Support Console System Check{Colors.RESET}")
    print(f"{Colors.BLUE}{'=' * 60}{Colors.RESET}")
    print(f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    results = {
        'Backend Connection': test_backend_connection(),
        'Auth Endpoint': test_auth_endpoint(),
        'Admin Tickets API': test_admin_tickets_endpoint(),
        'Database': test_database(),
        'Admin Users': check_admin_users(),
        'CORS Config': test_cors_configuration(),
        'Support Console': test_support_console(),
    }
    
    print_summary(results)
    
    print("\n" + "=" * 60)
    print(f"{Colors.BLUE}Documentation:{Colors.RESET}")
    print("  - README: SUPPORT_CONSOLE_README.md")
    print("  - Setup Guide: SUPPORT_CONSOLE_COMPLETE_GUIDE.md")
    print("  - API Reference: In README.md")
    print("=" * 60 + "\n")

if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n[INTERRUPTED] System check cancelled")
        sys.exit(0)
    except Exception as e:
        print(f"\n[FATAL ERROR] {e}")
        sys.exit(1)

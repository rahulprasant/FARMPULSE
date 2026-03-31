#!/usr/bin/env python3
"""
Quick Start Check - Verify support console is ready to run
"""
import os
import sys
from pathlib import Path

def check(condition, message, fix=""):
    status = "✅" if condition else "❌"
    print(f"{status} {message}")
    if not condition and fix:
        print(f"   FIX: {fix}")
    return condition

def main():
    print("\n" + "="*60)
    print("🔍 FARM PULSE SUPPORT CONSOLE - QUICK START CHECK")
    print("="*60 + "\n")
    
    all_good = True
    
    # 1. Check Python
    print("📦 Python Environment:")
    try:
        from app import app, db
        check(True, "app.py imports successfully")
    except Exception as e:
        check(False, f"Cannot import app.py: {e}", 
              "Run: pip install flask sqlalchemy flask-cors")
        all_good = False
    
    # 2. Check Node
    print("\n📦 Node/npm Environment:")
    support_console = Path("support-console")
    node_modules = support_console / "node_modules"
    check(node_modules.exists(), "Node modules installed", 
          "Run: cd support-console && npm install")
    
    if node_modules.exists():
        package_json = support_console / "package.json"
        check(package_json.exists(), "package.json exists")
    all_good = all_good and node_modules.exists()
    
    # 3. Check Frontend Files
    print("\n📁 Frontend Files:")
    required_files = [
        "support-console/src/App.tsx",
        "support-console/src/pages/LoginPage.tsx",
        "support-console/src/pages/DashboardPage.tsx",
        "support-console/src/lib/api.ts",
        "support-console/vite.config.ts",
    ]
    
    for file in required_files:
        exists = Path(file).exists()
        check(exists, f"{file}", f"File missing!")
        all_good = all_good and exists
    
    # 4. Check API Files
    print("\n🔌 Backend API Files:")
    required_apis = [
        "admin_api.py",
        "support_api.py",
        "app.py",
    ]
    
    for file in required_apis:
        exists = Path(file).exists()
        check(exists, f"{file}", f"File missing!")
        all_good = all_good and exists
    
    # 5. Check Startup Scripts
    print("\n🚀 Startup Scripts:")
    startup_scripts = [
        "simple_backend.py",
        "simple_frontend.js",
        "start-backend.bat",
    ]
    
    for script in startup_scripts:
        exists = Path(script).exists()
        check(exists, f"{script}", f"Run: create_file manually")
        all_good = all_good and exists
    
    # 6. Check Configuration
    print("\n⚙️  Configuration:")
    try:
        with open("support-console/vite.config.ts", "r") as f:
            vite_config = f.read()
            check("5179" in vite_config, "Vite configured for port 5179")
            check("strictPort" in vite_config, "strictPort setting added")
    except:
        print("   ❌ Could not check vite config")
        all_good = False
    
    try:
        with open("support-console/src/lib/api.ts", "r") as f:
            api_config = f.read()
            check("http://localhost:5000/api" in api_config, 
                  "API URL correctly set to http://localhost:5000/api")
            if "'/api'" in api_config:
                print("   ⚠️  WARNING: Relative API URL found! Should be absolute URL")
                all_good = False
    except:
        print("   ❌ Could not check API config")
        all_good = False
    
    # 7. Ports Check
    print("\n🔌 Port Status:")
    import socket
    
    def check_port(port):
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(1)
            result = sock.connect_ex(('127.0.0.1', port))
            sock.close()
            return result == 0
        except:
            return False
    
    port_5000_in_use = check_port(5000)
    port_5179_in_use = check_port(5179)
    
    if port_5000_in_use:
        print("⚠️  Port 5000 is already in use (Flask will fail)")
    else:
        check(True, "Port 5000 is available")
    
    if port_5179_in_use:
        print("⚠️  Port 5179 is already in use (npm dev will fail)")
    else:
        check(True, "Port 5179 is available")
    
    # Summary
    print("\n" + "="*60)
    if all_good and not port_5000_in_use and not port_5179_in_use:
        print("✅ READY TO START!")
        print("\n1. Run: python simple_backend.py")
        print("2. Run: node simple_frontend.js")
        print("3. Open: http://localhost:5179")
        return 0
    else:
        print("❌ Issues found above - please fix before starting")
        if port_5000_in_use or port_5179_in_use:
            print("\n   Kill existing processes:")
            print("   taskkill /F /IM python.exe")
            print("   taskkill /F /IM node.exe")
        return 1
    
if __name__ == "__main__":
    sys.exit(main())

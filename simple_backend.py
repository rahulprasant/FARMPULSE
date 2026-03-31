#!/usr/bin/env python3
"""
FARM PULSE Support Console - Simple Flask Server Only
Run this to start just the backend API on port 5000
"""
import os
import sys

# Change to the script directory
os.chdir(os.path.dirname(os.path.abspath(__file__)))

print("=" * 60)
print("FARM PULSE - Flask Backend Server")
print("=" * 60)
print("\n[INFO] Starting Flask server on http://localhost:5000\n")

try:
    # Import Flask app
    from app import app, db
    
    # Create tables if they don't exist
    with app.app_context():
        db.create_all()
        print("[INFO] Database initialized")
    
    # Start Flask development server
    app.run(
        host='127.0.0.1',
        port=5000,
        debug=True,
        use_reloader=False  # Disable reloader in simple mode
    )
    
except KeyboardInterrupt:
    print("\n\n[SHUTDOWN] Server stopped")
    sys.exit(0)
except Exception as e:
    print(f"\n[ERROR] {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

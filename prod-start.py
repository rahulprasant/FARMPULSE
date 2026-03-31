#!/usr/bin/env python
"""
Production Startup Script for Web-Canvas

This script:
1. Checks that the production build exists (dist/public/)
2. Sets FLASK_DEBUG=0 for production mode
3. Starts the Flask server
4. Serves both the React app and API from a single server on port 5000

Usage:
    python prod-start.py
    
Or with custom port:
    PORT=8000 python prod-start.py
"""

import os
import sys
import subprocess

def main():
    """Start Flask in production mode."""
    
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    os.chdir(BASE_DIR)
    
    print()
    print("=" * 60)
    print("  Web-Canvas Production Server")
    print("=" * 60)
    print()
    
    # Check that production build exists
    build_dir = os.path.join(BASE_DIR, 'dist', 'public')
    index_file = os.path.join(build_dir, 'index.html')
    
    if not os.path.isfile(index_file):
        print("ERROR: Production build not found!")
        print(f"Missing: {index_file}")
        print()
        print("Build the frontend first:")
        print("  npm run build")
        print()
        sys.exit(1)
    
    print("✓ Production build verified")
    print(f"  Location: {build_dir}")
    print()
    
    # Set environment for production
    os.environ['FLASK_DEBUG'] = '0'
    os.environ['FLASK_ENV'] = 'production'
    
    port = os.environ.get('PORT', '5000')
    host = os.environ.get('HOST', '127.0.0.1')
    
    print("Configuration:")
    print(f"  HOST: {host}")
    print(f"  PORT: {port}")
    print(f"  FLASK_DEBUG: 0 (production)")
    print()
    
    print("Starting Flask production server...")
    print()
    print(f"🚀 Server will be available at: http://{host}:{port}")
    print()
    print("Press Ctrl+C to stop")
    print("-" * 60)
    print()
    
    try:
        # Start Flask
        subprocess.run([sys.executable, 'app.py'])
    except KeyboardInterrupt:
        print("\n\nShutdown signal received. Closing server...")
        sys.exit(0)
    except Exception as e:
        print(f"\nError starting Flask: {e}")
        sys.exit(1)

if __name__ == '__main__':
    main()

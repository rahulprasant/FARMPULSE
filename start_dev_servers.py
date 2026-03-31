#!/usr/bin/env python3
"""
FARM PULSE Development Server Launcher
Starts all 5 servers (Flask + 4 React Vite apps) with proper logging.
"""
import os
import sys
import subprocess
import time
import threading
import requests
from pathlib import Path

# Configuration
BASE_DIR = Path(__file__).parent
FLASK_PORT = 5000
WEB_PORTS = [5173, 5174, 5178, 5179]
ALL_PORTS = [FLASK_PORT] + WEB_PORTS

SERVER_CONFIGS = {
    'flask': {
        'port': 5000,
        'cmd': [sys.executable, 'app.py'],
        'name': 'Flask Backend',
        'cwd': BASE_DIR,
        'env': {**os.environ, 'PYTHONUNBUFFERED': '1'}
    },
    'main-app': {
        'port': 5173,
        'cmd': ['npm', 'run', 'dev'],
        'name': 'Main App (Marketplace)',
        'cwd': BASE_DIR,
        'env': os.environ.copy()
    },
    'delivery-app': {
        'port': 5174,
        'cmd': ['npm', 'run', 'dev'],
        'name': 'Delivery App',
        'cwd': BASE_DIR / 'delivery-app',
        'env': os.environ.copy()
    },
    'admin-panel': {
        'port': 5178,
        'cmd': ['npm', 'run', 'dev'],
        'name': 'Admin Panel',
        'cwd': BASE_DIR / 'admin-panel',
        'env': os.environ.copy()
    },
    'support-console': {
        'port': 5179,
        'cmd': ['npm', 'run', 'dev'],
        'name': 'Support Console (Admin)',
        'cwd': BASE_DIR / 'support-console',
        'env': os.environ.copy()
    }
}

def is_port_open(port, timeout=2):
    """Check if a port is open and responding."""
    try:
        response = requests.get(f'http://127.0.0.1:{port}/', timeout=timeout)
        return True
    except:
        return False

def start_server(name, config):
    """Start a single server in a subprocess."""
    print(f"\n[{name}] Starting on port {config['port']}...")
    print(f"[{name}] Command: {' '.join(str(c) for c in config['cmd'])}")
    
    try:
        process = subprocess.Popen(
            config['cmd'],
            cwd=config['cwd'],
            env=config['env'],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            universal_newlines=True,
            bufsize=1
        )
        
        # Log output in a separate thread
        def log_output(pipe, prefix):
            for line in iter(pipe.readline, ''):
                if line:
                    print(f"[{prefix}] {line.rstrip()}")
        
        threading.Thread(target=log_output, args=(process.stdout, name), daemon=True).start()
        threading.Thread(target=log_output, args=(process.stderr, name), daemon=True).start()
        
        return process
    except Exception as e:
        print(f"[ERROR] Failed to start {name}: {e}")
        return None

def wait_for_server(name, port, max_attempts=30):
    """Wait for a server to be ready."""
    print(f"[{name}] Waiting for server to be ready...", end='', flush=True)
    
    for attempt in range(max_attempts):
        if is_port_open(port):
            print(f" ✓ UP (port {port})")
            return True
        print('.', end='', flush=True)
        time.sleep(1)
    
    print(f" ✗ TIMEOUT")
    return False

def main():
    print("=" * 60)
    print("FARM PULSE - Development Server Launcher")
    print("=" * 60)
    
    processes = {}
    
    try:
        # Start all servers
        for name, config in SERVER_CONFIGS.items():
            process = start_server(name, config)
            if process:
                processes[name] = process
                time.sleep(2)  # Stagger startup
            else:
                print(f"[ERROR] Failed to start {name}")
        
        # Wait for servers to be ready
        print("\n" + "=" * 60)
        print("Waiting for all servers to be ready...")
        print("=" * 60)
        
        all_ready = True
        for name, config in SERVER_CONFIGS.items():
            if not wait_for_server(name, config['port']):
                all_ready = False
        
        if all_ready:
            print("\n" + "=" * 60)
            print("✓ ALL SERVERS RUNNING")
            print("=" * 60)
            print("\nAccess the applications:")
            print("  Main App:        http://localhost:5173/")
            print("  Delivery App:    http://localhost:5174/")
            print("  Admin Panel:     http://localhost:5178/")
            print("  Support Console: http://localhost:5179/")
            print("  Flask Backend:   http://localhost:5000/")
            print("\n[SUPPORT CONSOLE]")
            print("  Login URL: http://localhost:5179/")
            print("  Backend API: http://localhost:5000/api/")
            print("\nPress Ctrl+C to stop all servers")
            print("=" * 60 + "\n")
        else:
            print("\n[WARNING] Some servers did not start properly")
        
        # Keep the processes running
        for process in processes.values():
            if process:
                process.wait()
    
    except KeyboardInterrupt:
        print("\n\n[SHUTDOWN] Stopping all servers...")
        for name, process in processes.items():
            if process and process.poll() is None:
                print(f"[SHUTDOWN] Stopping {name}...")
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()
        print("[SHUTDOWN] All servers stopped")
        sys.exit(0)
    
    except Exception as e:
        print(f"\n[ERROR] {e}")
        for process in processes.values():
            if process and process.poll() is None:
                process.kill()
        sys.exit(1)

if __name__ == '__main__':
    main()

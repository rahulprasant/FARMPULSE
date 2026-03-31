"""
Create test users for overview page testing
"""
import sqlite3
from werkzeug.security import generate_password_hash
import uuid
from datetime import datetime

DB_PATH = "instance/farmpulse.db"

def create_test_users():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Password hash for "test123"
    password = "test123"
    hashed = generate_password_hash(password)
    
    test_users = [
        {
            'id': str(uuid.uuid4()),
            'email': 'test_farmer@test.com',
            'password_hash': hashed,
            'name': 'Test Farmer User',
            'role': 'farmer',
            'phone': '+1234567890',
            'location': 'Test Farm Location'
        },
        {
            'id': str(uuid.uuid4()),
            'email': 'test_distributor@test.com',
            'password_hash': hashed,
            'name': 'Test Distributor User',
            'role': 'distributor',
            'phone': '+1234567891',
            'location': 'Test City'
        },
        {
            'id': str(uuid.uuid4()),
            'email': 'test_consumer@test.com',
            'password_hash': hashed,
            'name': 'Test Consumer User',
            'role': 'consumer',
            'phone': '+1234567892',
            'location': 'Test Location'
        }
    ]
    
    for user in test_users:
        # Check if user already exists
        cursor.execute("SELECT id FROM users WHERE email = ?", (user['email'],))
        existing = cursor.fetchone()
        
        if existing:
            print(f"✅ User {user['email']} already exists")
            # Update password
            cursor.execute(
                "UPDATE users SET password_hash = ? WHERE email = ?",
                (user['password_hash'], user['email'])
            )
        else:
            # Insert new user
            cursor.execute("""
                INSERT INTO users (id, email, password_hash, name, role, phone, location, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                user['id'], user['email'], user['password_hash'], user['name'],
                user['role'], user['phone'], user['location'], datetime.now()
            ))
            print(f"✅ Created user {user['email']}")
    
    conn.commit()
    conn.close()
    
    print("\n" + "="*60)
    print("Test users created/updated successfully!")
    print("="*60)
    print("Email: test_farmer@test.com | Password: test123 | Role: farmer")
    print("Email: test_distributor@test.com | Password: test123 | Role: distributor")
    print("Email: test_consumer@test.com | Password: test123 | Role: consumer")
    print("="*60)

if __name__ == "__main__":
    create_test_users()

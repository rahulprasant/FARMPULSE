"""Quick script to create a test farmer user"""
import os
import sys
from werkzeug.security import generate_password_hash
from datetime import datetime, timezone

# Add the project directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app, db, User

def create_test_user():
    with app.app_context():
        # Check if test user already exists
        existing = User.query.filter_by(email='farmer@test.com').first()
        if existing:
            print(f"Test user already exists: farmer@test.com (ID: {existing.id})")
            print(f"Role: {existing.role}")
            return existing
        
        # Create test farmer
        test_user = User(
            email='farmer@test.com',
            password=generate_password_hash('test123'),
            name='Test Farmer',
            role='farmer',
            phone='+91 98765 43210',
            location='Test Village, Test District, Test State',
            farm_size='5 acres',
            farm_type='Organic',
            created_at=datetime.now(timezone.utc),
            last_login=datetime.now(timezone.utc)
        )
        
        db.session.add(test_user)
        db.session.commit()
        
        print(f"✓ Test user created successfully!")
        print(f"  Email: farmer@test.com")
        print(f"  Password: test123")
        print(f"  Role: farmer")
        print(f"  ID: {test_user.id}")
        
        return test_user

if __name__ == '__main__':
    user = create_test_user()

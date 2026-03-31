"""
Check and update user role to 'farmer'
Run this script to fix the "Access denied. Farmers only." error
"""
from app import app, db, User
from flask_login import current_user

def check_and_fix_user_role(email_or_id=None):
    with app.app_context():
        if email_or_id:
            # Find specific user
            user = User.query.filter((User.email == email_or_id) | (User.id == email_or_id)).first()
        else:
            # Show all users
            users = User.query.all()
            print("\n=== ALL USERS ===")
            for u in users:
                print(f"ID: {u.id}")
                print(f"Email: {u.email}")
                print(f"Name: {u.name}")
                print(f"Role: {u.role}")
                print("-" * 50)
            return
        
        if not user:
            print(f"User not found: {email_or_id}")
            return
        
        print(f"\nCurrent user details:")
        print(f"ID: {user.id}")
        print(f"Email: {user.email}")
        print(f"Name: {user.name}")
        print(f"Current Role: {user.role}")
        
        if user.role != 'farmer':
            confirm = input(f"\nChange role from '{user.role}' to 'farmer'? (yes/no): ")
            if confirm.lower() == 'yes':
                user.role = 'farmer'
                db.session.commit()
                print(f"✅ Role updated to 'farmer' successfully!")
                print(f"\nYou can now publish products as a farmer.")
            else:
                print("No changes made.")
        else:
            print("\n✅ User already has 'farmer' role!")

if __name__ == '__main__':
    import sys
    if len(sys.argv) > 1:
        # Run with email/id: python check_user_role.py user@example.com
        check_and_fix_user_role(sys.argv[1])
    else:
        # Show all users: python check_user_role.py
        print("Usage:")
        print("  python check_user_role.py                    - List all users")
        print("  python check_user_role.py <email_or_id>      - Check/update specific user")
        print("\nShowing all users...")
        check_and_fix_user_role()

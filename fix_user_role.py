"""
Quick script to check and update user role to 'farmer'
"""
import sqlite3
import os

# Database path
DB_PATH = os.path.join(os.path.dirname(__file__), 'instance', 'farmpulse.db')

def show_all_users():
    """Display all users and their roles"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    cursor.execute("SELECT id, email, name, role FROM users")
    users = cursor.fetchall()
    
    print("\n" + "="*80)
    print("ALL USERS IN DATABASE")
    print("="*80)
    
    if not users:
        print("No users found in database!")
    else:
        for user in users:
            user_id, email, name, role = user
            print(f"\nID:    {user_id}")
            print(f"Email: {email}")
            print(f"Name:  {name}")
            print(f"Role:  {role} {'❌ NOT FARMER' if role != 'farmer' else '✅ IS FARMER'}")
            print("-" * 80)
    
    conn.close()
    return users

def update_user_role(email_or_id):
    """Update a specific user's role to 'farmer'"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Try to find user by email or ID
    cursor.execute("SELECT id, email, name, role FROM users WHERE email = ? OR id = ?", 
                   (email_or_id, email_or_id))
    user = cursor.fetchone()
    
    if not user:
        print(f"\n❌ User not found: {email_or_id}")
        conn.close()
        return False
    
    user_id, email, name, current_role = user
    
    print(f"\n{'='*80}")
    print(f"UPDATING USER")
    print(f"{'='*80}")
    print(f"ID:           {user_id}")
    print(f"Email:        {email}")
    print(f"Name:         {name}")
    print(f"Current Role: {current_role}")
    
    if current_role == 'farmer':
        print(f"\n✅ User already has 'farmer' role! No update needed.")
        conn.close()
        return True
    
    # Update the role
    cursor.execute("UPDATE users SET role = 'farmer' WHERE id = ?", (user_id,))
    conn.commit()
    
    print(f"New Role:     farmer ✅")
    print(f"\n{'='*80}")
    print("SUCCESS! User role updated to 'farmer'")
    print("You can now publish products!")
    print(f"{'='*80}\n")
    
    conn.close()
    return True

def main():
    import sys
    
    if not os.path.exists(DB_PATH):
        print(f"\n❌ Database not found at: {DB_PATH}")
        print("Make sure the Flask app has been run at least once to create the database.")
        return
    
    print("\n" + "="*80)
    print("FARM PULSE - USER ROLE FIX TOOL")
    print("="*80)
    
    if len(sys.argv) > 1:
        # Update specific user
        email_or_id = sys.argv[1]
        update_user_role(email_or_id)
    else:
        # Show all users
        users = show_all_users()
        
        if users:
            print("\n" + "="*80)
            print("To update a user's role to 'farmer', run:")
            print("python fix_user_role.py <email_or_id>")
            print("="*80 + "\n")

if __name__ == '__main__':
    main()

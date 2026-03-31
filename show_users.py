import sqlite3
from datetime import datetime
import os

# Connect to the database
db_path = os.path.join('instance', 'agriconnect.db')
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Query all users
cursor.execute("""
    SELECT id, email, name, role, phone, location, created_at 
    FROM users 
    ORDER BY created_at DESC
""")

users = cursor.fetchall()

print("\n" + "="*120)
print("ALL LOGIN ID DETAILS")
print("="*120)
print(f"\nTotal Users: {len(users)}\n")

if users:
    print(f"{'#':<5} {'Email':<35} {'Name':<25} {'Role':<15} {'Phone':<15} {'Location':<20}")
    print("-"*120)
    
    for idx, user in enumerate(users, 1):
        user_id, email, name, role, phone, location, created_at = user
        phone_str = phone if phone else "N/A"
        location_str = location if location else "N/A"
        
        print(f"{idx:<5} {email:<35} {name:<25} {role:<15} {phone_str:<15} {location_str:<20}")
    
    print("\n" + "="*120)
    print("\nDETAILED USER INFORMATION:")
    print("="*120)
    
    for idx, user in enumerate(users, 1):
        user_id, email, name, role, phone, location, created_at = user
        
        # Convert timestamp to readable date
        if created_at:
            try:
                # Try to convert if it's a number
                timestamp = float(created_at) if isinstance(created_at, str) else created_at
                created_date = datetime.fromtimestamp(timestamp / 1000).strftime('%Y-%m-%d %H:%M:%S')
            except (ValueError, TypeError):
                created_date = str(created_at)
        else:
            created_date = "N/A"
        
        print(f"\n[{idx}] USER DETAILS:")
        print(f"    ID:           {user_id}")
        print(f"    Email:        {email}")
        print(f"    Name:         {name}")
        print(f"    Role:         {role}")
        print(f"    Phone:        {phone if phone else 'N/A'}")
        print(f"    Location:     {location if location else 'N/A'}")
        print(f"    Created At:   {created_date}")
        print("-"*120)

else:
    print("No users found in the database.")

conn.close()

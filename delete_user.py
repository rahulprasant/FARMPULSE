import sqlite3
import os

# Connect to the database
db_path = os.path.join('instance', 'agriconnect.db')
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# User to delete
user_id = '4c00e173-bd82-4a3d-9e61-43211c5e222c'
email = 'rahul.s.agri.2022@snsct.org'

# First, get user details for confirmation
cursor.execute("SELECT id, email, name, role FROM users WHERE id = ?", (user_id,))
user = cursor.fetchone()

if user:
    print(f"\n{'='*80}")
    print(f"DELETING USER ACCOUNT")
    print(f"{'='*80}")
    print(f"ID:    {user[0]}")
    print(f"Email: {user[1]}")
    print(f"Name:  {user[2]}")
    print(f"Role:  {user[3]}")
    print(f"{'='*80}\n")
    
    # Check for related records - only check tables that exist
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
    existing_tables = [table[0] for table in cursor.fetchall()]
    
    deleted_records = []
    
    # Check and delete from crops table
    if 'crops' in existing_tables:
        cursor.execute("SELECT COUNT(*) FROM crops WHERE farmer_id = ?", (user_id,))
        crops_count = cursor.fetchone()[0]
        if crops_count > 0:
            cursor.execute("DELETE FROM crops WHERE farmer_id = ?", (user_id,))
            deleted_records.append(f"✓ Deleted {crops_count} crop record(s)")
    
    # Check and delete from field_locations table
    if 'field_locations' in existing_tables:
        cursor.execute("SELECT COUNT(*) FROM field_locations WHERE farmer_id = ?", (user_id,))
        fields_count = cursor.fetchone()[0]
        if fields_count > 0:
            cursor.execute("DELETE FROM field_locations WHERE farmer_id = ?", (user_id,))
            deleted_records.append(f"✓ Deleted {fields_count} field location record(s)")
    
    # Check and delete from inventory table
    if 'inventory' in existing_tables:
        cursor.execute("SELECT COUNT(*) FROM inventory WHERE distributor_id = ?", (user_id,))
        inventory_count = cursor.fetchone()[0]
        if inventory_count > 0:
            cursor.execute("DELETE FROM inventory WHERE distributor_id = ?", (user_id,))
            deleted_records.append(f"✓ Deleted {inventory_count} inventory record(s)")
    
    if deleted_records:
        print("Related records deleted:")
        for record in deleted_records:
            print(f"  {record}")
        print()
    else:
        print("No related records found.\n")
    
    # Delete the user
    cursor.execute("DELETE FROM users WHERE id = ?", (user_id,))
    print(f"✓ Deleted user account\n")
    
    # Commit the changes
    conn.commit()
    
    print(f"{'='*80}")
    print(f"USER SUCCESSFULLY DELETED")
    print(f"{'='*80}\n")
    
    # Show remaining users
    cursor.execute("SELECT email, name, role FROM users ORDER BY created_at DESC")
    remaining_users = cursor.fetchall()
    
    print(f"Remaining users in database: {len(remaining_users)}\n")
    if remaining_users:
        for idx, user in enumerate(remaining_users, 1):
            print(f"  {idx}. {user[1]} ({user[0]}) - {user[2]}")
    
else:
    print(f"\nUser with ID {user_id} not found in database.")

conn.close()

import sqlite3

conn = sqlite3.connect('farmpulse.db')
cursor = conn.cursor()

print("=" * 80)
print("DATABASE TABLES")
print("=" * 80)

# Get all tables
cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;")
tables = cursor.fetchall()

print("\nAll tables in database:")
for table in tables:
    print(f"  - {table[0]}")

# Check for inventory-related tables
inventory_tables = [t[0] for t in tables if 'inventory' in t[0].lower()]
print(f"\nInventory-related tables: {inventory_tables}")

# Check if distributor_inventory exists
if 'distributor_inventory' in [t[0] for t in tables]:
    cursor.execute("SELECT COUNT(*) FROM distributor_inventory WHERE status='available'")
    count = cursor.fetchone()[0]
    print(f"\n✅ distributor_inventory table EXISTS with {count} available products")
    
    if count > 0:
        cursor.execute("SELECT id, product_name, selling_price_per_kg FROM distributor_inventory WHERE status='available' LIMIT 5")
        products = cursor.fetchall()
        print("\nSample products:")
        for p in products:
            print(f"  - ID {p[0]}: {p[1]} - ₹{p[2]}/kg")
else:
    print("\n❌ distributor_inventory table DOES NOT EXIST")
    print("\nYou need to run database migration!")

conn.close()

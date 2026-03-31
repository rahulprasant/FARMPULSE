import sqlite3
conn = sqlite3.connect('instance/agriconnect.db')
c = conn.cursor()

print("=== DISTRIBUTORS (Sellers) ===")
c.execute("SELECT id, name, role, location, location_lat, location_lng, pickup_address, pickup_lat, pickup_lng FROM users WHERE role = 'distributor'")
for r in c.fetchall():
    print(f"ID={r[0]}, Name={r[1]}")
    print(f"  location='{r[3]}', location_lat={r[4]}, location_lng={r[5]}")
    print(f"  pickup_address='{r[6]}', pickup_lat={r[7]}, pickup_lng={r[8]}")
    print()

print("=== CONSUMERS (Buyers) ===")
c.execute("SELECT id, name, role, location, location_lat, location_lng, delivery_address, delivery_lat, delivery_lng FROM users WHERE role = 'consumer'")
for r in c.fetchall():
    print(f"ID={r[0]}, Name={r[1]}")
    print(f"  location='{r[3]}', location_lat={r[4]}, location_lng={r[5]}")
    print(f"  delivery_address='{r[6]}', delivery_lat={r[7]}, delivery_lng={r[8]}")
    print()

print("=== RECENT ORDERS (delivery_fee) ===")
c.execute("SELECT id, consumer_id, distributor_id, delivery_fee, status FROM consumer_orders ORDER BY id DESC LIMIT 5")
for r in c.fetchall():
    print(f"Order #{r[0]}: consumer={r[1]}, distributor={r[2]}, delivery_fee={r[3]}, status={r[4]}")

conn.close()

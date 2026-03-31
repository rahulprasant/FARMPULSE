"""Fix seller's pickup location (was set to test Bangalore coords instead of actual Coimbatore location)
and reset delivery fees on orders so they get recalculated with correct coords."""
import sqlite3

conn = sqlite3.connect('instance/agriconnect.db')
c = conn.cursor()

# Fix seller 'rahul' — pickup_lat/lng has test Bangalore coords (12.97, 77.59)
# but location_lat/lng has correct Coimbatore coords (11.098, 77.02)
# Update pickup to match actual location
seller_id = 'ab9b7460-e35c-4e5a-910f-b77095884c8a'

c.execute("SELECT location_lat, location_lng, pickup_lat, pickup_lng, pickup_address FROM users WHERE id = ?", (seller_id,))
row = c.fetchone()
print(f"BEFORE: location=({row[0]}, {row[1]}), pickup=({row[2]}, {row[3]}), pickup_address='{row[4]}'")

# Copy actual location coords to pickup coords, clear test pickup address
c.execute("""
    UPDATE users 
    SET pickup_lat = location_lat, 
        pickup_lng = location_lng,
        pickup_address = COALESCE(location, pickup_address)
    WHERE id = ? AND location_lat IS NOT NULL
""", (seller_id,))

c.execute("SELECT location_lat, location_lng, pickup_lat, pickup_lng, pickup_address FROM users WHERE id = ?", (seller_id,))
row = c.fetchone()
print(f"AFTER:  location=({row[0]}, {row[1]}), pickup=({row[2]}, {row[3]}), pickup_address='{row[4]}'")

# Reset delivery fees on all orders so they get recalculated with correct coords
c.execute("UPDATE consumer_orders SET delivery_fee = 0 WHERE distributor_id = ?", (seller_id,))
count = c.rowcount
print(f"\nReset delivery_fee to 0 on {count} orders (will be recalculated on next fetch)")

conn.commit()
conn.close()
print("Done!")

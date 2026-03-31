import sqlite3, os
conn = sqlite3.connect(os.path.join('instance', 'agriconnect.db'))
c = conn.cursor()
c.execute("PRAGMA table_info(users)")
cols = {r[1] for r in c.fetchall()}
if 'upi_id' not in cols:
    c.execute("ALTER TABLE users ADD COLUMN upi_id VARCHAR(255)")
    print("+ Added upi_id column")
else:
    print("= upi_id already exists")
conn.commit()
conn.close()
print("Done")

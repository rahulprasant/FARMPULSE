# ⚡ FASTEST START - Just Copy & Paste

## 🖥️ Terminal 1 - Backend

```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
py simple_backend.py
```

Wait for: `Running on http://127.0.0.1:5000`

---

## 🖥️ Terminal 2 - Frontend  

```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
node simple_frontend.js
```

Wait for: `Local: http://localhost:5179`

---

## 🌐 Browser

```
http://localhost:5179
```

---

## 🔐 Login

```
Email: admin@test.com
Password: admin123
```

**Don't have the admin account yet?**

Run in PowerShell (Terminal 3):
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
py
```

Then paste:
```python
from app import db, User
from werkzeug.security import generate_password_hash
admin = User(email='admin@test.com', password=generate_password_hash('admin123'), name='Admin', role='admin')
db.session.add(admin)
db.session.commit()
exit()
```

---

## ✅ You're Done!

Support console is now running at: http://localhost:5179

**See a page with login form = SUCCESS!**


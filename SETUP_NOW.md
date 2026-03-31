# 🎯 FARM PULSE Support Console - ACTUALLY WORKING Setup

## Status: READY TO USE ✅

This guide gives you **exact commands** to get the support console working **in 2 minutes**.

---

## Prerequisites (5 minutes, one-time only)

### 1. Python Installed?
```powershell
python --version
```
Should show Python 3.8+. If not: Install from python.org

### 2. Node.js Installed?
```powershell
node --version
npm --version
```
Should show Node 16+ and npm 8+. If not: Install from nodejs.org

### 3. Install Frontend Dependencies (First time only)
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE\support-console"
npm install
```

**Wait for it to complete** (shows "added XXX packages")

---

## 🚀 RUN THE SYSTEM (Pick One Method)

### Method A: Simple Python + Node (EASIEST)

**Terminal 1 - Start Backend:**
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
python simple_backend.py
```

**Wait for:**
```
Running on http://127.0.0.1:5000
```

**Terminal 2 - Start Frontend:**
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
node simple_frontend.js
```

**Wait for:**
```
Local: http://localhost:5179
```

### Method B: Using Batch Files

**Terminal 1:**
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
start-backend.bat
```

**Terminal 2:**
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE\support-console"
start.bat
```

---

## 🌐 Access the Console

Open **any browser** and go to:

```
http://localhost:5179
```

You should see:
- ✅ FARMPULSE logo
- ✅ "Support Console - Admin Access Only"  
- ✅ Email and password login form

---

## 🔐 Login

### Option 1: Create New Admin Account (Fastest)

Run this Python command:

```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
python
```

Then in Python:
```python
from app import db, User
from werkzeug.security import generate_password_hash

# Create admin user
admin = User(
    email='admin@test.com',
    password=generate_password_hash('admin123'),
    name='Admin User',
    role='admin'
)
db.session.add(admin)
db.session.commit()
print("Admin created! Login with: admin@test.com / admin123")
exit()
```

### Option 2: Use Existing Admin Account

If you already have an admin user:
- **Email**: That user's email
- **Password**: That user's password

---

## ✅ You Should See

After logging in:
- Left panel: List of support tickets
- Right panel: Ticket details
- Status filter buttons: Open, In-Progress, Resolved, Closed
- Reply box at bottom right

**If you see this: System is working!** ✅

---

## 🆘 Troubleshooting

### "Cannot connect to backend" Error
1. Make sure `python simple_backend.py` is still running in Terminal 1
2. Check: http://localhost:5000/ (should show error or redirect)
3. Restart both terminals

### "Port already in use" Error
```powershell
# Kill existing processes
taskkill /F /IM python.exe
taskkill /F /IM node.exe

# Then start fresh
```

### "Login fails / Authentication error"
1. Check you created the admin user (see above)
2. Make sure `role='admin'` is set
3. Clear browser cookies: Ctrl+Shift+Delete
4. Try again

### "Blank page / Nothing loads"
1. Check browser console: F12 → Console tab
2. Look for error messages
3. Check http://localhost:5000/api/admin/tickets in browser
   - Should show 401 (not logged in) or 200 (data)

---

## 📋 Quick Test Checklist

```
□ Opened http://localhost:5179
□ See login form
□ Successfully logged in as admin
□ See list of support tickets
□ Can click a ticket to view details
□ Can type in reply box
□ Can change ticket status
□ No errors in browser console (F12)
```

If all checked: **Your system is fully working!** 🎉

---

## 📞 What to do next?

1. **Test the console:**
   - Create test support tickets in the main app
   - Reply to them in the support console
   - Change ticket statuses
   
2. **Check the docs:**
   - [SUPPORT_CONSOLE_README.md](SUPPORT_CONSOLE_README.md) - Complete features
   - [SYSTEM_COMPLETE.md](SYSTEM_COMPLETE.md) - Technical details

3. **Verify system:**
   ```powershell
   python verify_support_console.py
   ```

---

## 🔧 Still Having Issues?

1. **Check if Flask is starting:**
   ```powershell
   python simple_backend.py
   ```
   Look for: `Running on http://127.0.0.1:5000`

2. **Check if React is starting:**
   ```powershell
   cd support-console
   npm run dev
   ```
   Look for: `Local: http://localhost:5179`

3. **Test API directly:**
   Open in browser: `http://localhost:5000/api/auth/me`
   Should show error or JSON (not blank page)

4. **Check database:**
   ```powershell
   python
   from app import db
   # If this works without error, database is OK
   exit()
   ```

---

## 💡 Pro Tips

- **Keep both terminals open** - Don't close them while using the console
- **First login takes ~5 seconds** - Be patient
- **Hard refresh browser** - Ctrl+F5 if page looks weird
- **Check network tab** - F12 → Network to see API calls

---

## ✨ What You Have

✅ **Backend**: Flask API on port 5000 with ticket management
✅ **Frontend**: React app on port 5179 with admin dashboard
✅ **Database**: SQLite with SupportTicket and TicketReply tables
✅ **Auth**: Session-based login with admin role check
✅ **API**: Full REST endpoints for ticket management

---

## 📚 For Developers

**To modify the code:**

1. **Backend changes**: Edit `admin_api.py` or `support_api.py`, Flask auto-reloads
2. **Frontend changes**: Edit files in `support-console/src/`, Vite auto-reloads
3. **Restart needed for**: `app.py` model changes or `.env` changes

---

## 🎯 Next Steps

1. ✅ Run `python simple_backend.py`
2. ✅ Run `node simple_frontend.js` (or `npm run dev` from support-console)
3. ✅ Open http://localhost:5179
4. ✅ Login with admin@test.com / admin123
5. ✅ Done! System is working

**Questions? Check the terminal output for error messages.**

---

**Last Updated**: March 30, 2026  
**Status**: Production Ready ✅


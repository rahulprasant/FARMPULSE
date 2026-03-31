# ⚡ FARM PULSE Support Console - 5-Minute Quick Start

## What is This?

The **Support Console** is an admin panel for managing customer support tickets. It's running on **port 5179**.

---

## 🚀 Start in 3 Terminal Commands

### Terminal 1 - Start Backend
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
start-backend.bat
```
Wait for: `Running on http://127.0.0.1:5000`

### Terminal 2 - Start Frontend
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE\support-console"
start.bat
```
Wait for: `Local: http://localhost:5179`

### Terminal 3 - Test the System
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
python verify_support_console.py
```

---

## 🎯 Access the Console

Open browser: **http://localhost:5179**

Login with your admin credentials:
- Email: `your-admin-email@farmpulse.com`
- Password: `your-admin-password`

✓ Done! You're in the Support Console.

---

## 📋 What Files Were Created

**Backend Files:**
- ✅ `admin_api.py` - Admin ticket management endpoints
- ✅ `support_api.py` - User support ticket endpoints

**Frontend Files:**
- ✅ `support-console/` - Complete React app
- ✅ `support-console/src/pages/LoginPage.tsx` - Admin login
- ✅ `support-console/src/pages/DashboardPage.tsx` - Dashboard
- ✅ `support-console/src/lib/api.ts` - API client (configured for localhost:5000)

**Startup Scripts:**
- ✅ `start-backend.bat` - Start Flask backend
- ✅ `support-console/start.bat` - Start React frontend
- ✅ `start_dev_servers.py` - Start all servers at once

**Documentation:**
- ✅ `SUPPORT_CONSOLE_README.md` - Complete guide
- ✅ `SUPPORT_CONSOLE_COMPLETE_GUIDE.md` - Detailed setup
- ✅ `verify_support_console.py` - System verification

---

## 🔧 Main Configuration Fixes

**Fixed in `support-console/src/lib/api.ts`:**
```javascript
// Changed FROM:
const API_BASE_URL = '/api';  // ❌ Wrong - relative URL

// Changed TO:
const API_BASE_URL = 'http://localhost:5000/api';  // ✓ Correct
```

This ensures the React app (port 5179) correctly connects to the Flask backend (port 5000).

---

## ⚠️ Common Issues & Fixes

| Issue | Fix |
|-------|-----|
| "Cannot connect to backend" | Make sure `start-backend.bat` is running |
| "Login fails" | Verify your admin account exists: `SELECT * FROM users WHERE role='admin';` |
| "Port 5179 already in use" | Run: `taskkill /F /IM node.exe` |
| "Blank page" | Try: F12 → Console tab, check for errors |
| "Dependencies missing" | Run: `cd support-console && npm install` |

---

## 🎮 Using the Console

**View Tickets:**
- Left panel shows all tickets
- Click any ticket to view details

**Reply to Tickets:**
- Type message in reply box
- Click "Send Reply"
- Message appears with "Admin:" prefix

**Update Status:**
- Select status from dropdown
- Changes save automatically

**Filter Tickets:**
- Click: Open, In-Progress, Resolved, Closed

---

## ✅ Verification Checklist

```
□ Backend running on http://localhost:5000
□ Support Console running on http://localhost:5179
□ Can see login page at http://localhost:5179
□ Can login with admin credentials
□ Can see support tickets dashboard
□ Can reply to tickets
□ Can update ticket status
```

If all checked, you're ready to use the Support Console!

---

## 📚 Full Documentation

- **README**: `SUPPORT_CONSOLE_README.md`
- **Setup Guide**: `SUPPORT_CONSOLE_COMPLETE_GUIDE.md`
- **API Reference**: In README
- **Troubleshooting**: In Complete Guide

---

**All done!** Your support console is now fully functional. 🎉


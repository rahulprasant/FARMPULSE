# 🚀 Web Canvas Application - Startup Guide

## Quick Start (Recommended)

### Option 1: Run Both Backend & Frontend Together

#### **Step 1: Open Terminal in the project root**
```bash
cd "c:\Users\RAHUL PRASANT S\Downloads\Web-Canvas (1)\Web-Canvas"
```

#### **Step 2: Install Node Dependencies (First time only)**
```bash
npm install
```

#### **Step 3: Start the Application**

**Windows PowerShell:**
```powershell
python app.py
```

This will:
- ✅ Start Flask backend on `http://localhost:5000`
- ✅ Automatically build and serve React frontend
- ✅ Open browser to `http://localhost:5000`

**For development (separate terminals):**

Terminal 1 - Flask Backend:
```powershell
python app.py
```

Terminal 2 - React Frontend (optional, for hot reload):
```powershell
npm run dev:client
```

---

## 🛑 Troubleshooting

### Problem: "Port 5000 already in use"

**Solution 1: Kill the existing process**
```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill the process (replace PID with actual number)
taskkill /PID <PID> /F
```

**Solution 2: Wait 30 seconds and try again**
The OS may need time to release the port after shutdown.

---

### Problem: "Module not found" or import errors

**Solution: Install Python dependencies**
```powershell
pip install -r requirements.txt
```

If no `requirements.txt`, install key packages:
```powershell
pip install flask flask-sqlalchemy flask-login flask-cors flask-compress python-dotenv
```

---

### Problem: "React not building / Page shows blank"

**Solution 1: Clear cache and rebuild**
```powershell
rm -r dist
npm run build
python app.py
```

**Solution 2: Run frontend separately**
```powershell
# Terminal 1
python app.py

# Terminal 2
npm run dev:client
```

Then open: `http://localhost:5173` (development) or `http://localhost:5000` (production)

---

## 📋 System Requirements

- **Node.js**: v18+ (for React/Vite frontend)
- **Python**: 3.9+ (for Flask backend)
- **npm**: 8+ (comes with Node.js)
- **Disk space**: ~500MB
- **RAM**: 2GB minimum

**Check your versions:**
```powershell
node --version
npm --version
python --version
pip --version
```

---

## 🔍 Application Structure

### **Backend (Flask - Python)**
- **Main file**: `app.py` (3200+ lines)
- **Port**: `5000`
- **Endpoints**: 
  - Authentication: `/api/auth/login`, `/api/auth/logout`
  - Farmer: `/api/farmer/*`
  - Distributor: `/api/distributor/*`
  - Consumer: `/api/consumer/*`
  - Market: `/api/market/*`

### **Frontend (React + TypeScript + Vite)**
- **Main file**: `client/src/main.tsx`
- **Config**: `vite.config.ts`
- **Port (dev)**: `5173`
- **Build output**: `dist/public`

### **Database**
- **Type**: SQLite (file-based, no setup needed)
- **Location**: `instance/database.db`
- **Auto-initialized** on first run

---

## 🔑 Test Credentials

After first run, use these test accounts:

### Farmer Account
- **Email**: `farmer-e2e@test.com`
- **Password**: `Test@123456`

### Distributor Account
- **Email**: `distributor-e2e@test.com`
- **Password**: `Test@123456`

### Consumer Account
- **Email**: `consumer-e2e@test.com`
- **Password**: `Test@123456`

---

## ✅ Verify Everything is Running

### Check Backend is Running
Open in browser: `http://localhost:5000/api/products`

Should return JSON with product data.

### Check Frontend is Running
Open in browser: `http://localhost:5000`

Should show the Web Canvas login page.

### Check All APIs are Accessible
```powershell
# Test login endpoint
curl -X POST http://localhost:5000/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"farmer-e2e@test.com\",\"password\":\"Test@123456\"}'
```

---

## 🚀 First-Time Setup Complete Checklist

- [ ] Python 3.9+ installed
- [ ] Node.js 18+ installed
- [ ] `npm install` run successfully
- [ ] Flask backend starts without errors
- [ ] React frontend builds/loads
- [ ] Can login with test account
- [ ] Can access `/api/products` endpoint

---

## 📚 Available Commands

```powershell
# Development
npm run dev           # Start Node.js dev server
npm run dev:client    # Start React dev server (Vite) on port 5173
python app.py         # Start Flask backend on port 5000

# Production
npm run build         # Build React for production (creates dist/)
npm start             # Run production build

# Utilities
npm run check         # TypeScript type checking
npm run db:push       # Database migrations (Drizzle ORM)
python app.py         # Flask server (handles both backend + serves frontend)
```

---

## 🔒 Security Notes

- First run creates database automatically
- Session cookies are httpOnly (secure against XSS)
- CORS configured for development
- Passwords hashed with bcrypt
- Role-based access control (RBAC) on all endpoints

---

## 📞 Common Issues & Fixes

| Issue | Cause | Solution |
|-------|-------|----------|
| Port 5000 in use | Previous run didn't cleanup | `taskkill /F /IM python.exe` or wait 30s |
| "Module not found" | Missing Python packages | `pip install -r requirements.txt` |
| React not loading | Frontend didn't build | `npm run build && python app.py` |
| Blank page after login | CORS issue | Check browser console for errors |
| Database locked | SQLite conflict | Restart app or delete `instance/database.db` |

---

## 🎯 Next Steps

1. **First run**: `python app.py`
2. **Login**: Use test credentials above
3. **Explore**: Check Farmer Dashboard, Market Prices, etc.
4. **Customize**: Edit components in `client/src/components/`
5. **Deploy**: Run `npm run build` then deploy `dist/` folder

---

## 📖 Full Documentation

- Frontend API reference: `docs/guides/QUICKSTART.md`
- Farmer Dashboard guide: `docs/farmer-dashboard/README_FARMER_DASHBOARD.md`
- RBAC details: `RBAC_STATUS_REPORT.md`
- API endpoints: `API_ENDPOINTS.md`

Happy coding! 🎉

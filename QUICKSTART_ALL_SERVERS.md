# Quick Start - All Development Servers

Run your entire FARM PULSE stack with one command!

## 📋 Files Created

- **`dev-start-all.bat`** - Starts all 4 development servers in separate terminal windows (⭐ **Recommended**)
- **`dev-start-all.ps1`** - PowerShell version that runs all servers in background jobs
- **`setup-all.bat`** - Installs all dependencies before running

## 🚀 Quick Start (Windows)

### Option 1: Using Batch File (Easiest)

1. First time only - Install all dependencies:
   ```
   setup-all.bat
   ```

2. Then start all servers:
   ```
   dev-start-all.bat
   ```

Each application will open in its own terminal window.

### Option 2: Using PowerShell

```powershell
.\dev-start-all.ps1
```

All servers run in background jobs. Use `Get-Job` to view them.

---

## 📱 Application URLs

Once started, access your apps here:

| App | Port | URL |
|-----|------|-----|
| 🎨 Main App (Marketplace) | 5173 | http://localhost:5173/ |
| 🚚 Delivery App | 5174 | http://localhost:5174/ |
| 👨‍💼 Admin Panel | 5178 | http://localhost:5178/ |
| 🛟 Support Console | 5179 | http://localhost:5179/ |
| 🔧 Flask Backend | 5000 | http://localhost:5000/ |

---

## 🛑 Stopping Servers

### Batch File (`.bat`)
- Each server runs in a separate terminal window
- Close the specific window to stop that server
- Or close all windows to stop everything

### PowerShell (`.ps1`)
- Stop a single server: `Stop-Job -Name flask-backend`
- Stop all: Close the PowerShell window
- View all running jobs: `Get-Job`

---

## ⚙️ What Gets Started

1. **Flask Backend** (port 5000)
   - Python virtual environment activated
   - Database initialization
   - API endpoints accessible

2. **Main App** (port 5173)
   - React + Vite
   - Marketplace, orders, crops

3. **Delivery App** (port 5174)
   - React + Vite
   - Delivery partner dashboard

4. **Admin Panel** (port 5178)
   - React + Vite
   - User & order management

5. **Support Console** (port 5179)
   - React + Vite
   - Support ticket management
   - Admin-only login

---

## 🔧 Troubleshooting

### "npm not found" or "npm: The term 'npm' is not recognized"
- Install Node.js from https://nodejs.org/
- Restart terminal after installation

### "python not found"
- Ensure Python virtual environment is activated
- `setup-all.bat` will verify this

### Port already in use
- A server is already running on that port
- Use `netstat -ano | findstr :5173` to find the process
- Or use a different port via `npm run dev -- --port 5180`

### Support console won't start
- Run `setup-all.bat` to install dependencies
- Check that `support-console/node_modules` exists
- Verify `support-console/package.json` is present

---

## 💡 Tips

- Check all servers are running before accessing URLs
- Each terminal window shows real-time logs for debugging
- Use Chrome DevTools for frontend debugging
- Flask error logs appear in the Flask terminal window

---

**Created:** March 30, 2026
**Apps:** 4 frontends + 1 backend = Complete stack ready to develop

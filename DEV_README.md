# Web-Canvas: Development & Production Guide

## 🚀 Quick Start (Development)

### Windows - One Click Start
```powershell
# PowerShell
.\dev-start.ps1

# Or Command Prompt
dev-start.bat
```

### Linux/Mac
```bash
# Terminal 1: Start Vite dev server
npm run dev

# Terminal 2: Start Flask API server (in project root)
python app.py

# Then access: http://127.0.0.1:5173
```

---

## 📋 System Architecture

### Development Mode
```
Your Browser
    ↓
Vite Dev Server (Port 5173)
├── Serves React/CSS/JS with hot reload
└── Proxy: /api/* → Flask (Port 5000)
    ↓
Flask API Server (Port 5000)
└── Returns JSON responses
```

**Key Features:**
- ✅ Hot Module Replacement (HMR) - see changes instantly
- ✅ API proxy from Vite → Flask
- ✅ No build step needed for frontend changes
- ✅ Development-only debug tools enabled

### Production Mode
```
Your Browser
    ↓
Flask Server (Port 5000)
├── Serves built React app (dist/public/)
├── Serves API routes (/api/*)
└── Single unified server
```

**Key Features:**
- ✅ Single server for frontend + API
- ✅ Minified and optimized assets
- ✅ Proper cache headers
- ✅ No development debug tools

---

## 🛠️ Setup & Installation

### Prerequisites
- **Node.js 16+** ([Download](https://nodejs.org/))
- **Python 3.8+** ([Download](https://www.python.org/))
- **npm** (comes with Node.js)

### Initial Setup (One Time)

```bash
# 1. Navigate to project directory
cd "Web-Canvas"

# 2. Install Node dependencies
npm install

# 3. Verify Python packages
pip install -r requirements.txt

# 4. Verify setup
python verify_setup.py
```

---

## 🎯 Running the Application

### Option 1: Easy Start (Windows)
```powershell
# Start everything with one script
.\dev-start.ps1
# (or dev-start.bat if using Command Prompt)
```

This automatically:
- Kills existing processes on ports 5000 and 5173
- Starts Vite dev server (port 5173)
- Starts Flask API server (port 5000)
- Opens instructions

**Then open:** http://127.0.0.1:5173

### Option 2: Manual Start (All Platforms)

**Terminal 1 - Start Vite Dev Server:**
```bash
npm run dev
# Runs: vite dev --port 5173
```

**Terminal 2 - Start Flask API Server:**
```bash
python app.py
# Or: FLASK_DEBUG=1 python app.py
```

**Then open:** http://127.0.0.1:5173

### Option 3: Production Mode

**Build the frontend:**
```bash
npm run build
# Creates: dist/public/ with optimized assets
```

**Start production server:**
```bash
python prod-start.py
# Or: FLASK_DEBUG=0 python app.py
```

**Then open:** http://127.0.0.1:5000

---

## 📂 Project Structure

```
Web-Canvas/
├── app.py                    # Flask API server (3256 lines)
├── client/
│   ├── index.html            # React entry point (dev server)
│   ├── src/
│   │   ├── main.tsx          # React bootstrap
│   │   ├── App.tsx           # Main component
│   │   ├── index.css         # Global styles
│   │   ├── components/       # React components
│   │   └── pages/            # Page components
│   └── public/               # Static assets
├── dist/
│   └── public/               # Production build (created by npm run build)
│       ├── index.html        # Built entry point
│       └── assets/           # Optimized assets with hashes
├── vite.config.ts            # Vite configuration
├── package.json              # Node dependencies & scripts
├── .env                      # Environment variables
├── dev-start.ps1             # Windows PowerShell startup
├── dev-start.bat             # Windows Command Prompt startup
├── prod-start.py             # Production startup script
├── verify_setup.py           # Setup verification
└── DEVELOPMENT_SETUP.md      # Detailed setup guide
```

---

## ⚙️ Environment Variables

Create or edit `.env` file:

```env
# Server Configuration
PORT=5000                         # Flask port (default: 5000)
HOST=127.0.0.1                    # Flask host (default: 127.0.0.1)
FLASK_DEBUG=1                     # 1 for dev, 0 for production

# Development
FLASK_ENV=development             # development or production
FRONTEND_DEV_URL=http://127.0.0.1:5173  # Vite server URL

# Database
DATABASE_URL=file:./instance/agriconnect.db

# Email (SMTP Configuration)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Session
SESSION_SECRET=your-secret-key
```

---

## 🔌 API Development

### Making API Calls in React

```typescript
// In development: Vite proxies /api/* to Flask automatically
// In production: Flask serves both /api/* and frontend

const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
});
```

**Vite Proxy Configuration** (vite.config.ts):
```typescript
proxy: {
    '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
    },
},
```

---

## 🧪 Development Workflow

### Making Changes

**Frontend Changes:**
```bash
# Edit files in client/src/
# Changes automatically reload in browser (HMR)
# No rebuild needed!
```

**Backend Changes:**
```bash
# Edit app.py or server files
# Restart Flask manually (Ctrl+C, then python app.py)
```

**CSS Changes:**
```bash
# Edit client/src/index.css or component styles
# Automatically hot-reload via Vite HMR
```

### Adding Packages

**Frontend Dependencies:**
```bash
npm install package-name
# Then restart Vite dev server
```

**Python Dependencies:**
```bash
pip install package-name
# Add to requirements.txt
pip freeze > requirements.txt
```

---

## 🐛 Troubleshooting

### "Cannot GET /" in browser
**Cause:** Accessing Flask port instead of Vite  
**Solution:** Go to `http://127.0.0.1:5173` not `http://127.0.0.1:5000`

### "Failed to load module script: Expected JavaScript but got HTML"
**Cause:** Browser got HTML from Flask instead of JS  
**Solution:** 
1. Ensure `FLASK_DEBUG=1` in `.env`
2. Restart Flask
3. Use `http://127.0.0.1:5173` not 5000

### Port already in use
**Windows:**
```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill the process
taskkill /PID <PID> /F
```

**Linux/Mac:**
```bash
# Find and kill process on port 5000
lsof -ti:5000 | xargs kill -9
```

### Vite dev server not connecting
**Check:**
1. Vite running? `npm run dev`
2. Port 5173 free? (check with netstat)
3. Firewall allowing localhost:5173?
4. Browser console shows connection errors?

### API calls failing (404)
**Check:**
1. Flask running? `python app.py`
2. Vite proxy configured? (check vite.config.ts)
3. API endpoint exists? (check app.py routes)
4. Network tab shows what URL was called?

### Changes not reflecting (need hard refresh)
**Solutions:**
1. Hard refresh: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
2. Clear browser cache: DevTools → Application → Clear site data
3. Kill and restart Vite: `Ctrl+C`, then `npm run dev`

---

## 🏗️ Building for Production

### Step 1: Build the Frontend
```bash
npm run build
# Creates optimized assets in dist/public/
# Includes:
# - Minified JavaScript
# - Minified CSS
# - Hashed filenames for cache busting
# - Asset optimization
```

**Verify the build:**
```bash
# Check that dist/public/ has:
# - index.html
# - assets/ folder with *.js and *.css files

ls dist/public/         # Linux/Mac
dir dist\public\        # Windows
```

### Step 2: Start Production Server
```bash
# Option A: Using script
python prod-start.py

# Option B: Manual
FLASK_DEBUG=0 python app.py

# Option C: With custom port
PORT=8000 FLASK_DEBUG=0 python app.py
```

### Step 3: Access the App
Open http://127.0.0.1:5000 in your browser

---

## 📊 npm Scripts Reference

```json
{
  "scripts": {
    "dev:frontend": "vite dev --port 5173",
    "dev": "vite dev --port 5173",           // Start Vite dev server
    "build": "vite build",                   // Build for production
    "preview": "vite preview",               // Preview production build
    "start": "python app.py",                // Start Flask
    "check": "tsc"                           // Check TypeScript
  }
}
```

---

## 🔒 Security Checklist

**Before Going to Production:**
- [ ] Set `FLASK_DEBUG=0` in `.env`
- [ ] Change `SESSION_SECRET` to a strong random value
- [ ] Update SMTP credentials (don't commit real ones)
- [ ] Use HTTPS (configure Flask with SSL)
- [ ] Set secure database URL (PostgreSQL recommended)
- [ ] Enable CORS only for trusted origins
- [ ] Review all API authentication routes
- [ ] Remove console.log debug statements
- [ ] Run `npm run build` and test

---

## 📚 Further Reading

- [Vite Documentation](https://vitejs.dev/)
- [React Documentation](https://react.dev/)
- [Flask Documentation](https://flask.palletsprojects.com/)
- [DEVELOPMENT_SETUP.md](./DEVELOPMENT_SETUP.md) - Detailed technical guide
- [API_ENDPOINTS.md](./API_ENDPOINTS.md) - Available API routes

---

## 🆘 Getting Help

### Check Logs
- **Flask logs**: Check terminal where Flask is running
- **Browser console**: Press F12 → Console tab
- **Network tab**: Press F12 → Network tab to see API calls

### Common Issues
1. Run `python verify_setup.py` to check setup
2. Ensure all dependencies: `npm install` && `pip install -r requirements.txt`
3. Kill old processes: `dev-start.ps1` does this automatically
4. Check `.env` file has required variables

### Getting More Details
Check [DEVELOPMENT_SETUP.md](./DEVELOPMENT_SETUP.md) for:
- Technical architecture details
- Environment variable reference
- Detailed troubleshooting
- How to run each mode

---

## 📝 License

MIT

---

**Ready to start?** Run:
```powershell
.\dev-start.ps1
```

Then open: http://127.0.0.1:5173

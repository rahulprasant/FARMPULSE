# Development & Production Setup Guide

## System Architecture

### Development Mode
- **Vite Dev Server**: Runs on `http://127.0.0.1:5173` with hot module replacement
- **Flask API Server**: Runs on `http://127.0.0.1:5000` (API only, NO HTML serving)
- **Auto-Redirect**: Flask redirects all frontend requests to Vite dev server in development

### Production Mode
- **Single Flask Server**: Runs on `http://127.0.0.1:5000`
- **Serves Both**: Frontend assets (from `dist/public/`) AND API routes
- **Built Assets**: React app is pre-built to `dist/public/` with hashed filenames

---

## 🚀 Development Mode

### Prerequisites
1. **Node.js & npm** installed (v16+)
2. **Python 3.8+** installed with required packages from `requirements.txt`
3. **Environment**: `.env` file with `FLASK_DEBUG=1`

### Step-by-Step Setup

#### 1. Install Frontend Dependencies
```bash
npm install
```

#### 2. Start Vite Development Server (Port 5173)
In your terminal:
```bash
npm run dev
```

This will:
- Start Vite dev server on `http://127.0.0.1:5173`
- Enable hot module replacement (HMR)
- Proxy API requests to Flask (`/api/` → `http://localhost:5000`)

#### 3. Start Flask API Server (Port 5000)
In a separate terminal:
```bash
python app.py
```

Or use the provided scripts:
- **Windows PowerShell**: `.\start-server.ps1`
- **Windows Cmd**: `start-server.bat`
- **Linux/Mac**: `bash start-server.sh`

### Development Workflow

**Your browser flow in development:**
```
Browser (http://127.0.0.1:5173)
├── Vite Dev Server (HMR enabled)
├── Routes frontend assets (React, CSS, JS)
└── Proxies `/api/*` requests → Flask (http://127.0.0.1:5000)

Flask Server (http://127.0.0.1:5000)
├── Receives API requests via `/api/*` routes
├── Processes database operations
└── Returns JSON responses
```

**Key Points:**
- DO NOT access `http://127.0.0.1:5000` directly in development (you'll get redirected to Vite)
- Always access the app via `http://127.0.0.1:5173`
- API calls from React automatically proxy to Flask via Vite's proxy configuration
- Changes to React files hot-reload instantly
- Changes to Flask files require manual server restart

### Environment Variables for Development
Set in `.env`:
```env
FLASK_DEBUG=1
FLASK_ENV=development
```

---

## 🏗️ Production Mode

### Build Production Assets

First, build the React app to `dist/public/`:
```bash
npm run build
```

This will:
- Bundle React, Vite, TailwindCSS
- Optimize and minify assets
- Add content hash to filenames (e.g., `index-BDEjtM3_.js`)
- Output to `dist/public/`

### Start Flask in Production Mode

Set environment variables and start Flask:

**Using `.env` file:**
```env
FLASK_DEBUG=0
FLASK_ENV=production
```

Then run:
```bash
python app.py
```

Or directly:
```bash
FLASK_DEBUG=0 FLASK_ENV=production python app.py
```

### Production Workflow

**Your browser flow in production:**
```
Browser (http://127.0.0.1:5000)
├── Flask Server (single server)
├── Serves index.html from dist/public/
├── Serves assets from dist/public/assets/
└── Receives API requests
    ├── Routes `/api/*` to Flask API handlers
    └── Returns JSON responses
```

**Key Points:**
- Access the app via `http://127.0.0.1:5000` in production
- Flask serves the built React app + API in a single server
- No Vite dev server running
- Assets are bundled and minified
- Cache headers set appropriately (assets cached for 1 year, index.html not cached)

### Environment Variables for Production
Set in `.env`:
```env
FLASK_DEBUG=0
FLASK_ENV=production
```

---

## 🔧 How It Works: The Technical Details

### Flask's serve_react() Function

The Flask route at `app.py` line ~3110 handles all non-API requests:

```python
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react(path):
    # Block API routes
    if path.startswith('api/'):
        return jsonify({'message': 'Not Found'}), 404

    # Check if development mode
    is_dev_mode = os.environ.get('FLASK_DEBUG', '1').lower() in ('1', 'true', 'yes')

    # In development: redirect to Vite dev server
    if is_dev_mode:
        if path:
            target = urljoin(FRONTEND_DEV_URL, path)
        else:
            target = FRONTEND_DEV_URL
        return redirect(target, code=307)
    
    # In production: serve from dist/public
    static_folder = os.path.join(BASE_DIR, 'dist', 'public')
    # ... serve files from dist/public
```

**How it decides:**
1. Check `FLASK_DEBUG` environment variable
2. If development (`FLASK_DEBUG=1`): Redirect to Vite dev server on port 5173
3. If production (`FLASK_DEBUG=0`): Serve from `dist/public/` directory

### Vite's Proxy Configuration

In `vite.config.ts` lines 68-72:

```typescript
server: {
  port: 5173,
  proxy: {
    '/api': {
      target: 'http://localhost:5000',
      changeOrigin: true,
    },
  },
},
```

This proxies all `/api/*` requests from React to Flask during development.

---

## 🐛 Troubleshooting

### Issue: "Cannot GET /" when accessing Flask directly
**Cause**: Flask is in development mode, redirects all frontend requests to Vite  
**Solution**: Access `http://127.0.0.1:5173` instead (the Vite dev server)

### Issue: "Failed to load module script: Expected a JavaScript module..."
**Cause**: Flask is serving HTML instead of JavaScript (MIME type error)  
**Solution**: 
1. Ensure `FLASK_DEBUG=1` is set in `.env`
2. Restart Flask
3. Access via `http://127.0.0.1:5173` (Vite dev server)

### Issue: API calls fail with "Cannot fetch /api/..."
**Cause**: Vite dev server not running or proxy misconfigured  
**Solution**:
1. Ensure Vite dev server is running on port 5173
2. Check vite.config.ts proxy configuration
3. Verify Flask API server is running on port 5000

### Issue: Port already in use (address already in use)
**Solutions**:
- **Port 5000**: Change `PORT` environment variable or kill the existing Flask process
- **Port 5173**: Change Vite's port in vite.config.ts or kill the Vite process

Windows:
```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill the process (replace PID)
taskkill /PID <PID> /F
```

### Issue: Changes not reflecting (need hard refresh)
**Cause**: Browser caching or Vite HMR not connecting  
**Solutions**:
1. Hard refresh: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
2. Check browser console for HMR connection errors
3. Verify Vite dev server is running: `http://127.0.0.1:5173/`

### Issue: CSS not loading or styles missing
**Cause**: CSS imports might be treating Leaflet CSS as module script  
**Solution**: Ensure CSS is imported in JavaScript:
```typescript
// In client/src/main.tsx
import "leaflet/dist/leaflet.css";  // ✅ Correct: CSS import
import "./index.css";                // ✅ Correct: CSS import
```

NOT as `<script type="module">` in HTML!

---

## 📋 Quick Reference

### Development
```bash
# Terminal 1: Start Vite dev server
npm run dev

# Terminal 2: Start Flask API server
python app.py

# Then open: http://127.0.0.1:5173
```

### Production
```bash
# Build React app
npm run build

# Start Flask in production mode
FLASK_DEBUG=0 python app.py

# Then open: http://127.0.0.1:5000
```

### Key Files
- **Flask Entry**: `app.py` (3256 lines)
- **Vite Config**: `vite.config.ts` (86 lines)
- **React Entry**: `client/src/main.tsx`
- **Production Build**: `dist/public/index.html`
- **Development Entry**: `client/index.html`

### Environment Variables
- `FLASK_DEBUG`: `1` for dev, `0` for prod (default: `1`)
- `FLASK_ENV`: `development` or `production` (optional)
- `PORT`: Flask port (default: `5000`)
- `HOST`: Flask host (default: `127.0.0.1`)
- `FRONTEND_DEV_URL`: Vite dev server URL (default: `http://127.0.0.1:5173`)

---

## 🎯 Common Tasks

### I want to develop locally with hot reload
```bash
npm run dev           # Terminal 1
python app.py         # Terminal 2
# Access http://127.0.0.1:5173
```

### I want to test production build locally
```bash
npm run build
FLASK_DEBUG=0 python app.py
# Access http://127.0.0.1:5000
```

### I want to debug API calls
1. Start both Vite and Flask
2. Open DevTools Network tab
3. Look for API calls to `http://localhost:5000/api/...`
4. Check Flask server logs for request/response details

### I want to check if my build is working
```bash
npm run build
# Check that dist/public/ has index.html and assets/ folder
```

---

## 🔒 Security Notes

- Development mode is NOT secure (HMR, hot reload, debug info exposed)
- Always set `FLASK_DEBUG=0` in production
- Never expose debug endpoints in production
- Verify all API routes are behind authentication
- Use HTTPS in production (not covered by this guide)

---

## 📚 Related Documentation

- [Vite Configuration](vite.config.ts)
- [Flask Configuration](app.py#L28-L42)
- [React Entry Point](client/src/main.tsx)
- [CSS Import Strategy](client/src/index.css)


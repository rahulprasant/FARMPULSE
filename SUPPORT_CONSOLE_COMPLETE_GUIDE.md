# FARM PULSE Support Console - Complete Setup & Troubleshooting Guide

## Quick Start

### 1. First Time Setup
```powershell
# Install all dependencies (one-time only)
./setup-all.bat
```

### 2. Start Development Servers (Choose One)

**Option A: Simple Startup (Recommended)**
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
python start_dev_servers.py
```

**Option B: Using Batch Script**
```powershell
cd "c:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
dev-start-all.bat
```

### 3. Access Support Console
Once all servers are running:
```
http://localhost:5179/
```

Login with **admin credentials**:
- Email: Any admin user email
- Password: Your admin password

---

## Complete Architecture

### Servers Running
| Server | Port | URL | Purpose |
|--------|------|-----|---------|
| Flask Backend | 5000 | http://localhost:5000/ | REST API |
| Main App | 5173 | http://localhost:5173/ | Marketplace |
| Delivery App | 5174 | http://localhost:5174/ | Delivery Partner Dashboard |
| Admin Panel | 5178 | http://localhost:5178/ | User/Order Management |
| **Support Console** | **5179** | **http://localhost:5179/** | **Support Ticket Management** |

### Support Console Features
- **Admin-Only Login**: Role verification (role="admin")
- **Ticket Dashboard**: View all customer support tickets
- **Status Filtering**: Open, In-Progress, Resolved, Closed
- **Ticket Details**: Customer info, full conversation history
- **Reply Management**: Send responses to customers (marked as admin)
- **Status Updates**: Change ticket status with one click

---

## Backend API Endpoints (http://localhost:5000)

### Authentication
```
POST   /api/auth/login              - Login user
POST   /api/auth/logout             - Logout user
GET    /api/auth/me                 - Get current user
```

### Admin Support Endpoints
```
GET    /api/admin/tickets           - List all tickets (admin only)
GET    /api/admin/tickets/:id       - Get ticket details
POST   /api/admin/tickets/:id/reply - Admin reply to ticket
PUT    /api/admin/tickets/:id/status - Update ticket status
```

### User Support Endpoints
```
GET    /api/support/tickets         - List user's own tickets
POST   /api/support/tickets         - Create new ticket
GET    /api/support/tickets/:id     - Get ticket details
POST   /api/support/tickets/:id/reply - User reply to ticket
POST   /api/support/tickets/:id/close - Close own ticket
GET    /api/support/categories      - Get ticket categories
GET    /api/support/stats           - Get user's ticket stats
```

---

## Frontend Architecture (Support Console)

### Technology Stack
- **Framework**: React 18 + TypeScript
- **Bundler**: Vite (hot reload on port 5179)
- **HTTP**: Axios with credentials
- **State**: React Context API + React Query
- **Routing**: Wouter (lightweight)
- **Styling**: TailwindCSS

### Key Components
```
support-console/src/
├── App.tsx                    - Main router, auth check
├── pages/
│   ├── LoginPage.tsx         - Admin login form
│   └── DashboardPage.tsx     - Ticket management dashboard
├── context/
│   └── AuthContext.tsx       - Auth state provider
├── lib/
│   └── api.ts               - Axios client configured for http://localhost:5000/api
└── components/
    └── LoadingSpinner.tsx    - Loading indicator
```

### API Configuration
Edit `src/lib/api.ts` to change backend URL:
```typescript
const API_BASE_URL = 'http://localhost:5000/api';
```

---

## Troubleshooting

### Support Console Shows Blank Page
1. Check browser console (F12) for errors
2. Verify Flask backend is running: `http://localhost:5000/`
3. Check that port 5179 is not in use: `netstat -ano | findstr :5179`

### Login Page Appears But Login Fails
1. Verify admin user exists in database
2. Ensure user has `role="admin"`
3. Check Flask logs for authentication errors
4. Verify CORS is configured in app.py (line ~130)

### "Port Already in Use" Error
```powershell
# Kill process using the port
Get-Process | Where-Object {$_.Id -eq (Get-NetTCPConnection -LocalPort 5179).OwningProcess} | Stop-Process -Force

# Or kill all node processes
taskkill /F /IM node.exe
```

### React App Not Starting
```powershell
# Clean rebuild
cd support-console
rm -r node_modules dist
npm install
npm run dev
```

### CORS Errors
Verify app.py line ~130 includes:
```python
CORS(app, supports_credentials=True, origins=[
    'http://localhost:5179',  # Support console
    'http://127.0.0.1:5179',
    ...
])
```

---

## Database Models

### SupportTicket Table
```python
- id: int (PK)
- user_id: str (FK Users)
- subject: str
- description: text
- category: str (general|order|payment|delivery|account)
- status: str (open|in_progress|resolved|closed)
- priority: str (low|medium|high|urgent)
- created_at: datetime
- updated_at: datetime
- resolved_at: datetime (nullable)
```

### TicketReply Table
```python
- id: int (PK)
- ticket_id: int (FK SupportTicket)
- user_id: str (FK Users)
- message: text
- is_admin: bool (True = admin reply)
- created_at: datetime
```

---

## Development Workflow

### Making Changes to Frontend
1. Edit files in `support-console/src/`
2. Vite automatically reloads (HMR)
3. No rebuild needed

### Making Changes to Backend
1. Edit `support_api.py` or `admin_api.py`
2. Flask will auto-reload if using `flask run --reload`
3. Refresh browser to see changes

### Adding New Features
1. **Backend**: Add route in admin_api.py
2. **Frontend**: Add method in src/lib/api.ts
3. **Component**: Use hook in React component
4. Test via browser/API client (Postman)

---

## Performance Optimization

### Frontend
- React Query handles caching
- Wouter uses code-splitting
- TailwindCSS prod build minified
- Built app: < 100KB gzipped

### Backend
- Session-based auth (cookie)
- CORS configured for cross-port
- SQLAlchemy ORM with indexing
- Response compression enabled

---

## Production Deployment

### Build Frontend
```powershell
cd support-console
npm run build      # Creates dist/ folder
npm run preview    # Preview built version
```

### Environment Variables
Set in `.env` file:
```
FRONTEND_DEV_URL=http://localhost:5173
DATABASE_URL=sqlite:///farmpulse.db
SECRET_KEY=your-secret-key
RAZORPAY_KEY_ID=your-key
RAZORPAY_KEY_SECRET=your-secret
```

### Deploy Backend
- Use Gunicorn with 4+ workers
- Enable SSL/TLS
- Set `SESSION_COOKIE_SECURE=True`
- Enable CSRF protection

---

## Support

For issues or questions:
1. Check logs in terminal windows
2. Verify database connection: `python check_database.py`
3. Test API directly: `curl http://localhost:5000/api/auth/me`
4. Check browser DevTools (F12) Network tab

---

**Last Updated**: March 30, 2026

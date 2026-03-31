# Support Console Quick Reference

## Overview
**Support Console** is a dedicated admin interface for managing customer support tickets. It runs on **Port 5179** independently from the main app.

## How to Start

### Step 1: Start All Servers
```bash
dev-start-all.bat
```
This opens 5 terminal windows:
- Flask backend (Port 5000)
- Main marketplace (Port 5173)
- Delivery app (Port 5174)
- Admin panel (Port 5178)
- Support console (Port 5179) ← NEW

### Step 2: Verify Servers Are Running
Option A - PowerShell:
```powershell
.\test-all-servers.ps1
```

Option B - Batch:
```bash
test-all-servers.bat
```

### Step 3: Access Support Console
Open browser and go to:
```
http://localhost:5179/
```

## Support Console Features

### Login Page
- **Email**: Use any admin user's email
- **Password**: Your admin password
- **Check**: System verifies user has `role="admin"`

Example admin login:
```
Email: admin@farmpulse.com
Password: [your admin password]
```

### Dashboard

#### Left Panel - Ticket List
- Shows all customer support tickets
- **Status Filter Buttons**:
  - `Open` - New/unresolved tickets
  - `In-Progress` - Currently being handled
  - `Resolved` - Completed tickets
  - `All Tickets` - Show everything

#### Right Panel - Ticket Details
- **Ticket Information**:
  - Customer name and email
  - Subject and description
  - Status and priority
  - Created date and last updated

- **Conversation Thread**:
  - Shows all customer messages
  - Shows admin replies with "Admin:" prefix

- **Reply Box**:
  - Type response to customer
  - Click "Send Reply" to post

- **Status Dropdown**:
  - Change ticket status: Open → In-Progress → Resolved
  - Updates immediately in list

## API Endpoints Used

### Admin Endpoints
```
GET    /api/admin/tickets              - List all tickets
GET    /api/admin/tickets/<ticket_id>  - Get ticket details
POST   /api/admin/tickets/<ticket_id>/reply - Add admin reply
PUT    /api/admin/tickets/<ticket_id>  - Update ticket status
```

### Authentication
- Session-based (uses Flask session)
- Login stores session cookie
- All admin endpoints require `role="admin"`

## Database Tables

### SupportTicket Table
```
- id
- user_id (who created it)
- subject
- description
- status (Open, In-Progress, Resolved)
- priority
- created_at
- updated_at
```

### TicketReply Table
```
- id
- ticket_id
- user_id (who replied)
- message
- is_admin (if true, reply came from admin)
- created_at
```

## Common Tasks

### View All Open Tickets
1. Click "Open" button in left panel
2. See only unresolved tickets
3. Click ticket to view details

### Reply to a Customer
1. Select ticket from list
2. View conversation in right panel
3. Type message in reply box at bottom
4. Click "Send Reply"
5. Admin reply appears with "Admin:" prefix

### Resolve a Ticket
1. Select ticket from list
2. Find "Status:" dropdown at bottom
3. Change to "Resolved"
4. Status updates in list immediately

### Logout
- Simply close the browser tab
- Or close the app window
- Session will expire after 24 hours (default Flask behavior)

## Port Information

| Component | Port | URL |
|-----------|------|-----|
| Flask Backend | 5000 | http://localhost:5000/ |
| Main App | 5173 | http://localhost:5173/ |
| Delivery App | 5174 | http://localhost:5174/ |
| Admin Panel | 5178 | http://localhost:5178/ |
| **Support Console** | **5179** | **http://localhost:5179/** |

## Troubleshooting

### Support Console Doesn't Load
- Check if Flask backend is running on port 5000
- Check if npm started successfully (look for "Local: http://localhost:5179" in terminal)
- Port 5179 might be in use: run `dev-start-all.bat` again

### Login Not Working
- Verify user account exists in database
- Check that user has `role="admin"` in users table
- Clear browser cookies and try again
- Check Flask logs for errors

### No Tickets Showing
- Customers must first create support tickets in the main app
- Check `support_tickets` table in database for entries
- Verify admin user is querying correct database

### Can't Reply to Tickets
- Ensure you're logged in as admin
- Check Flask backend is running (test with `test-all-servers.ps1`)
- Check browser console (F12) for API errors
- Verify ticket isn't already resolved

## Development Info

### Tech Stack
- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: TailwindCSS
- **State Management**: React Context API
- **HTTP Client**: Axios
- **Router**: Wouter (lightweight router)

### File Structure
```
support-console/
├── src/
│   ├── App.tsx              - Main router
│   ├── main.tsx             - Entry point
│   ├── index.css            - Tailwind styles
│   ├── context/
│   │   └── AuthContext.tsx  - Auth state provider
│   ├── lib/
│   │   └── api.ts           - Axios client
│   ├── components/
│   │   └── LoadingSpinner.tsx
│   └── pages/
│       ├── LoginPage.tsx    - Admin login
│       └── DashboardPage.tsx - Ticket management UI
├── vite.config.ts           - Port 5179, strictPort: true
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

### Running in Development
```bash
cd support-console
npm run dev              # Starts on port 5179
```

### Building for Production
```bash
cd support-console
npm run build           # Outputs to dist/
npm run preview         # Preview built version
```

## Next Steps

1. **Start servers**: `dev-start-all.bat`
2. **Verify running**: `.\test-all-servers.ps1`
3. **Access console**: http://localhost:5179/
4. **Login**: Use admin credentials
5. **Manage tickets**: View, reply, and update customer tickets

---

**For Questions or Issues**: Check logs in the terminal windows while servers are running.

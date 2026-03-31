# FARMPULSE Support Console

A dedicated support ticket management console for admin staff to handle all customer complaints and support requests.

## Features

- **Admin Login**: Secure login page for support staff (admin role only)
- **Ticket Management**: View all support tickets from customers
- **Ticket Details**: See full ticket information including user details and conversation history
- **Reply System**: Send responses to customers
- **Status Tracking**: Update ticket status (open, in_progress, resolved, closed)
- **Priority Levels**: View and manage tickets by priority (low, medium, high, urgent)
- **Filtering**: Filter tickets by status
- **Real-time Updates**: See all customer complaints and support requests

## Installation

```bash
# Install dependencies
npm install

# Start development server on port 5179
npm run dev

# Build for production
npm run build
```

## Development

Access the support console at: **http://localhost:5179**

### Requirements

- Admin user credentials (email & password with role="admin")
- Flask backend running at http://localhost:5000
- CORS enabled for port 5179

### Login

1. Navigate to http://localhost:5179
2. Enter admin email and password
3. Click "Access Support Console"
4. View and manage all support tickets

## API Integration

The console connects to the Flask backend API:

- `GET /api/admin/tickets` - List all support tickets
- `GET /api/admin/tickets/:id` - Get ticket details
- `POST /api/admin/tickets/:id/reply` - Reply to a ticket
- `PUT /api/admin/tickets/:id/status` - Update ticket status

## Architecture

- **Frontend**: React + TypeScript + Tailwind CSS
- **Build Tool**: Vite
- **State Management**: React Query (TanStack Query)
- **API Client**: Axios
- **Router**: Wouter

## Folder Structure

```
support-console/
├── public/              # Static assets
├── src/
│   ├── components/      # Reusable React components
│   ├── context/         # React context (Auth)
│   ├── lib/             # API client & utilities
│   ├── pages/           # Page components (Login, Dashboard)
│   ├── App.tsx          # Main app component
│   ├── main.tsx         # Entry point
│   └── index.css        # Global styles
├── index.html           # HTML template
├── vite.config.ts       # Vite configuration
├── tailwind.config.js   # Tailwind CSS config
└── tsconfig.json        # TypeScript config
```

## Notes

- Only users with `admin` role can access this console
- All support tickets are managed from this dedicated console
- The console runs on a separate port (5179) from the main app (5173)
- Admin panel (5178) has a different purpose (user/order/delivery management)

# AgriConnect - Smart Agricultural Ecosystem

## Overview

AgriConnect is a full-stack web application that connects farmers, distributors, and consumers in a unified agricultural marketplace. The platform provides role-based dashboards with features tailored to each user type:

- **Farmers**: Crop management, weather insights, market prices, AI-powered crop recommendations, and profit estimation tools
- **Distributors**: Inventory management, order tracking, retailer connections, and analytics
- **Consumers**: Product browsing, order placement, and delivery tracking

The application uses a modern React frontend with a Node.js/Express backend, PostgreSQL database, and implements session-based authentication.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **Styling**: Tailwind CSS with shadcn/ui component library
- **Build Tool**: Vite with custom plugins for Replit integration
- **Charts**: Recharts for data visualization

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript compiled with tsx
- **API Design**: RESTful endpoints under `/api/` prefix
- **Session Management**: express-session with passport.js for authentication
- **Password Hashing**: bcryptjs

### Database Layer
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Managed via `drizzle-kit push`

### Authentication System
- Passport.js with LocalStrategy for email/password authentication
- Session-based authentication stored server-side
- Role-based access control (farmer, distributor, consumer)
- Protected routes require `isAuthenticated` middleware

### Project Structure
```
├── client/           # React frontend
│   ├── src/
│   │   ├── components/   # UI components (shadcn/ui based)
│   │   ├── pages/        # Route pages and dashboards
│   │   ├── hooks/        # Custom React hooks
│   │   └── lib/          # Utilities and mock data
├── server/           # Express backend
│   ├── routes.ts     # API route definitions
│   ├── storage.ts    # Database operations interface
│   ├── auth.ts       # Passport authentication setup
│   └── db.ts         # Drizzle database connection
├── shared/           # Shared code between client/server
│   └── schema.ts     # Drizzle database schema
└── templates/        # Flask templates (legacy, not primary)
```

### Build and Development
- **Development**: `npm run dev` starts the Express server with Vite middleware
- **Production Build**: `npm run build` compiles both client (Vite) and server (esbuild)
- **Database Push**: `npm run db:push` syncs schema to PostgreSQL

## External Dependencies

### Database
- **PostgreSQL**: Primary database accessed via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database queries and schema management

### Authentication & Security
- **Passport.js**: Authentication middleware with LocalStrategy
- **bcryptjs**: Password hashing
- **express-session**: Server-side session storage

### UI Component Libraries
- **shadcn/ui**: Pre-built accessible components based on Radix UI primitives
- **Radix UI**: Low-level UI primitives for dialogs, dropdowns, tooltips, etc.
- **Lucide React**: Icon library

### Data Fetching & State
- **TanStack React Query**: Server state management and caching
- **Zod**: Schema validation for API requests and database operations

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret key for session encryption (optional, has default)

Note: The repository contains some Flask/Python files (`app.py`, `templates/`) which appear to be legacy code. The primary application stack is the Node.js/React implementation.
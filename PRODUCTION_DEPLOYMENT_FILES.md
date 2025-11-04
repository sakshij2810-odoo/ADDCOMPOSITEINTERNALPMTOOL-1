# Production Deployment Files - NOVE Platform

**Last Updated:** November 4, 2025

## Critical Files for Production Deployment

### 1. Core Deployment Files

#### `.replit` (Deployment Configuration)
- **Location:** Root directory
- **Purpose:** Tells Replit how to build and run the app in production
- **Key Sections:**
  - `[deployment]` - Specifies autoscale deployment target
  - `build = ["bash", "build-for-production.sh"]` - Build command
  - `run = ["node", "production-server.js"]` - Runtime command

#### `production-server.js` (Production Runtime)
- **Location:** Root directory
- **Purpose:** Main entry point for production deployment
- **What it does:**
  1. Starts Express server on port 5000 IMMEDIATELY
  2. Proxies `/api/v1` requests to backend (localhost:3000)
  3. Proxies `/socket.io` requests to backend
  4. Serves static frontend files from `dist/`
  5. Handles SPA routing (serves index.html for non-API routes)
  6. Starts all 10 backend microservices asynchronously
- **Critical Features:**
  - Middleware order: Proxy → Static → SPA fallback
  - SPA fallback explicitly skips `/api/` routes
  - 2-second stagger between backend service starts
  - Auto-restart crashed services

#### `build-for-production.sh` (Build Script)
- **Location:** Root directory
- **Purpose:** Runs during Replit's build phase
- **What it does:**
  1. Builds frontend to `dist/` directory
  2. Generates Prisma clients for all 5 microservices with correct binaries
- **Why it's critical:** Prisma clients MUST be generated with `debian-openssl-1.1.x` binary target for Replit

---

### 2. Frontend Files

#### `ADDCOMP PM TOOL/Nove_Frontend/package.json`
- **Scripts:**
  - `build:skip-ts` - Production build (used by build script)
  - `dev` - Development server (Vite)

#### `ADDCOMP PM TOOL/Nove_Frontend/vite.config.ts`
- **Purpose:** Vite build configuration
- **Key Settings:**
  - Development proxy: `/api/v1` → `http://localhost:3000`
  - Build output: `dist/` directory
  - Host: `0.0.0.0` (required for Replit)

#### `ADDCOMP PM TOOL/Nove_Frontend/dist/` (Generated at Build Time)
- **Contents:** Optimized production bundle
  - `index.html` - Main HTML file
  - `assets/` - JS, CSS, images
- **Note:** This directory is created during build phase, not committed to git

---

### 3. Backend Files

#### `ADDCOMP PM TOOL/Nove_Backend/simple-api-gateway-with-socket.js`
- **Port:** 3000 (internal)
- **Purpose:** API Gateway - routes requests to microservices
- **Used by:** production-server.js (proxies here)

#### Microservice Files (All in `ADDCOMP PM TOOL/Nove_Backend/microservices/`)

**Auth Service (Port 3001):**
- `auth-service/working-auth-server.js` - Main server
- `auth-service/prisma/schema.prisma` - Database schema
- **Critical:** Has `binaryTargets` configured

**User Service (Port 3002):**
- `user-service/working-user-server.js` - Main server
- `user-service/prisma/schema.prisma` - Database schema
- **Critical:** Has `binaryTargets` configured

**Project Service (Port 3003):**
- `project-service/project-api-server.js` - Main server
- `project-service/prisma/schema.prisma` - Database schema
- **Critical:** Has `binaryTargets` configured

**Task Service (Port 3004):**
- `task-service/working-task-server.js` - Main server
- `task-service/prisma/schema.prisma` - Database schema
- **Critical:** Has `binaryTargets` configured

**Company Service (Port 3005):**
- `company-information-service/enhanced-company-server.js` - Main server
- `company-information-service/prisma/schema.prisma` - Database schema
- **Critical:** Has `binaryTargets` configured

**Leads Service (Port 3006):**
- `leads-service/simple-server.js` - Main server

**Analytics Service (Port 3007):**
- `analytics-service/simple-server.js` - Main server

**Security Service (Port 3008):**
- `security-service/server.js` - Main server

**Conversation Service (Port 3009):**
- `conversation-service/server.js` - Main server

**Google Integration Service (Port 3010):**
- `google-integration-service/server.js` - Main server

---

### 4. Environment & Configuration Files

#### `.env` (Backend Environment Variables)
- **Location:** `ADDCOMP PM TOOL/Nove_Backend/.env`
- **Contains:**
  - `DATABASE_URL` - PostgreSQL connection string
  - `GOOGLE_CLIENT_ID` - Google OAuth client ID
  - `GOOGLE_CLIENT_SECRET` - Google OAuth secret
  - `GOOGLE_SERVICE_ACCOUNT_EMAIL` - Service account email
  - `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` - Service account key
  - Port configurations for each microservice

#### `package.json` Files
- **Root:** Not used in production
- **Frontend:** `ADDCOMP PM TOOL/Nove_Frontend/package.json`
- **Backend:** `ADDCOMP PM TOOL/Nove_Backend/package.json`
- **Microservices:** Each has own `package.json`

---

### 5. Documentation Files (Important Reference)

#### `DEPLOYMENT_FLOW.md`
- **Purpose:** Comprehensive guide to dev vs production deployment
- **Covers:** Architecture differences, common issues, debugging

#### `PRDV2/Deployement_PRD/REPLIT_DEPLOYMENT_CURRENT.md`
- **Purpose:** Current production deployment documentation
- **Covers:** Configuration, troubleshooting, best practices

#### `replit.md`
- **Purpose:** Project overview and architecture documentation
- **Auto-updated:** Agent maintains this as source of truth

---

## Production Deployment Flow

### Build Phase (2-3 minutes)

```
1. Replit runs: bash build-for-production.sh
   ├─ Frontend builds to dist/
   └─ All Prisma clients generate with correct binaries

2. Replit packages everything into deployment container
```

### Runtime Phase (30 seconds)

```
1. Replit runs: node production-server.js
   ├─ Express starts on port 5000 (IMMEDIATE - critical for timeout)
   ├─ Proxies configured
   ├─ Static files ready
   └─ SPA fallback configured

2. Backend services start asynchronously (background)
   ├─ 00s: API Gateway (port 3000)
   ├─ 02s: Auth Service (port 3001)
   ├─ 04s: User Service (port 3002)
   ├─ 06s: Project Service (port 3003)
   ├─ 08s: Task Service (port 3004)
   ├─ 10s: Company Service (port 3005)
   ├─ 12s: Leads Service (port 3006)
   ├─ 14s: Analytics Service (port 3007)
   ├─ 16s: Security Service (port 3008)
   ├─ 18s: Conversation Service (port 3009)
   └─ 20s: Google Integration Service (port 3010)

3. All services running ✅
```

---

## Critical Configuration Details

### Prisma Binary Targets (All 5 Services)

**Must have in every `schema.prisma`:**
```prisma
generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native", "debian-openssl-1.1.x", "debian-openssl-3.0.x"]
}
```

**Services with Prisma:**
1. `auth-service/prisma/schema.prisma`
2. `user-service/prisma/schema.prisma`
3. `project-service/prisma/schema.prisma`
4. `task-service/prisma/schema.prisma`
5. `company-information-service/prisma/schema.prisma`

### Express Middleware Order (production-server.js)

**Critical order to prevent API → HTML issues:**
```javascript
// 0. Request Logging (for debugging)
app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.originalUrl}`);
  next();
});

// 1. API Proxy (FIRST - intercepts /api/v1/*)
app.use('/api/v1', createProxyMiddleware({ 
  target: 'http://localhost:3000',
  logLevel: 'debug',
  onProxyReq: (proxyReq, req) => {
    console.log(`🔄 Proxying: ${req.originalUrl} to backend`);
  }
}));

// 2. Socket.IO Proxy
app.use('/socket.io', createProxyMiddleware({ 
  target: 'http://localhost:3000', 
  ws: true 
}));

// 3. Static Files (serves from dist/)
app.use(express.static('ADDCOMP PM TOOL/Nove_Frontend/dist'));

// 4. SPA Fallback (LAST - MUST use req.originalUrl!)
app.use((req, res) => {
  // CRITICAL: Use originalUrl, NOT path!
  // req.path strips the matched route prefix
  // req.originalUrl keeps the full URL path
  if (req.originalUrl.startsWith('/api/') || req.originalUrl.startsWith('/socket.io/')) {
    return res.status(503).json({
      success: false,
      error: {
        code: 'BACKEND_UNAVAILABLE',
        message: 'Backend service is starting up or unavailable.'
      }
    });
  }
  res.sendFile('index.html'); // Serve for all other routes
});
```

**Why `req.originalUrl` is Critical:**
- When `/api/v1/users` matches `app.use('/api/v1', ...)`:
  - `req.originalUrl` = `/api/v1/users` ✅ (full URL)
  - `req.path` = `/users` ❌ (stripped prefix)
- Using `req.path.startsWith('/api/')` returns `false` → serves HTML instead of JSON!

---

## Files NOT Used in Production

These files are for development only:

- ❌ `production-start.js` (deleted - old unused file)
- ❌ Any `.replit.nix` files (handled by modules)
- ❌ Development server files (Vite handles this in dev)
- ❌ Source maps in `dist/` (stripped during build)

---

## Quick Deployment Checklist

Before publishing:

- [ ] All Prisma schemas have `binaryTargets` configured
- [ ] `build-for-production.sh` is executable and tested
- [ ] `production-server.js` middleware order is correct
- [ ] Frontend builds successfully locally (`npm run build:skip-ts`)
- [ ] Development workspace works (test first!)
- [ ] Environment secrets are set in Replit
- [ ] No LSP errors

To deploy:

1. Click "Publish" button (🚀 icon)
2. Review configuration
3. Click "Publish" again to confirm
4. Wait 2-3 minutes for build
5. Verify at deployment URL

---

## Troubleshooting Production Issues

### Issue: APIs return HTML instead of JSON

**Cause:** SPA fallback catches API routes  
**Solution:** Ensure SPA fallback explicitly skips `/api/` routes (already fixed in current version)

### Issue: Deployment timeout

**Cause:** Port 5000 didn't open within 2 minutes  
**Solution:** Ensure `production-server.js` opens port 5000 FIRST, then starts backend async

### Issue: Prisma binary errors

**Cause:** Wrong OpenSSL version  
**Solution:** Ensure all schemas have `debian-openssl-1.1.x` in binaryTargets

### Issue: 304 Not Modified returns HTML

**Cause:** Browser cached the HTML response  
**Solution:** Hard refresh (Ctrl+Shift+R / Cmd+Shift+R) after republishing

---

## Summary

**Essential Production Files:**
1. `.replit` - Deployment config
2. `production-server.js` - Runtime entry point
3. `build-for-production.sh` - Build script
4. `ADDCOMP PM TOOL/Nove_Frontend/dist/` - Built frontend (generated)
5. All backend microservice files
6. 5 Prisma schemas with correct binaryTargets

**The deployment works by:**
1. Building frontend to `dist/`
2. Generating Prisma clients
3. Starting unified Express server on port 5000
4. Proxying APIs to backend microservices
5. Serving static files and handling SPA routing

# Current Deployment Configuration - NOVE Platform (Replit Autoscale)

**Version:** 2.1  
**Date:** November 2025  
**Platform:** Replit Autoscale  
**Status:** PRODUCTION ACTIVE

---

## 1. Executive Summary

The NOVE Platform is currently deployed on **Replit Autoscale**, which provides:
- **Single External Port (5000)**: All traffic goes through port 5000
- **Internal Microservices**: 10 backend services run on ports 3000-3010 (internal only)
- **Unified Express Server**: Handles static file serving + API proxying
- **Automatic Scaling**: Autoscale manages resource allocation
- **PostgreSQL Database**: Replit-managed Neon database

---

## 2. Architecture Overview

### 2.1 Production Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                    REPLIT AUTOSCALE DEPLOYMENT                    │
├──────────────────────────────────────────────────────────────────┤
│                                                                    │
│  EXTERNAL (Internet)                                              │
│       │                                                            │
│       ├─► https://<deployment-name>.replit.app                   │
│       │                                                            │
│       ▼                                                            │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │         production-server.js (Express + Proxy)               ││
│  │                    PORT 5000 (ONLY EXTERNAL)                 ││
│  ├─────────────────────────────────────────────────────────────┤│
│  │                                                               ││
│  │  Middleware Order (CRITICAL):                                ││
│  │  1. /api/v1/*     → Proxy to localhost:3000                 ││
│  │  2. /socket.io/*  → Proxy to localhost:3000 (WebSocket)     ││
│  │  3. Static files  → Serve from dist/                        ││
│  │  4. app.get('*')  → Serve index.html (SPA fallback)         ││
│  │                                                               ││
│  └─────────────────────┬───────────────────────────────────────┘│
│                        │                                          │
│                        ▼                                          │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │       INTERNAL MICROSERVICES (localhost only)                ││
│  │                                                               ││
│  │  Port 3000: API Gateway (routes to all services)            ││
│  │  Port 3001: Auth Service (Google OAuth, JWT)                ││
│  │  Port 3002: User Service (user management)                  ││
│  │  Port 3003: Project Service (project CRUD)                  ││
│  │  Port 3004: Task Service (task management)                  ││
│  │  Port 3005: Company Service (org settings)                  ││
│  │  Port 3006: Leads Service (sales leads)                     ││
│  │  Port 3007: Analytics Service (reporting)                   ││
│  │  Port 3008: Security Service (RBAC)                         ││
│  │  Port 3009: Conversation Service (messaging)                ││
│  │  Port 3010: Google Integration Service (Drive/Chat/Cal)     ││
│  │                                                               ││
│  │  (All services start asynchronously after port 5000 opens)  ││
│  └─────────────────────────────────────────────────────────────┘│
│                        │                                          │
│                        ▼                                          │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              PostgreSQL Database (Neon)                      ││
│  │              Accessed via DATABASE_URL                       ││
│  └─────────────────────────────────────────────────────────────┘│
│                                                                    │
└──────────────────────────────────────────────────────────────────┘
```

### 2.2 Development Architecture (Workspace)

```
┌──────────────────────────────────────────────────────────────────┐
│                    DEVELOPMENT WORKSPACE                          │
├──────────────────────────────────────────────────────────────────┤
│                                                                    │
│  ┌────────────────────┐         ┌──────────────────────────────┐│
│  │  Vite Dev Server   │         │    Backend Microservices     ││
│  │    Port 5000       │◄────────┤    Ports 3000-3010          ││
│  │                    │  Proxy  │                              ││
│  │  - Hot Reload      │         │  Started via concurrently    ││
│  │  - HMR             │         │  Each on own port            ││
│  │  - Source Maps     │         │                              ││
│  └────────────────────┘         └──────────────────────────────┘│
│                                                                    │
└──────────────────────────────────────────────────────────────────┘
```

---

## 3. Deployment Configuration Files

### 3.1 `.replit` Configuration

```toml
modules = ["nodejs-20", "web", "bash", "postgresql-16"]

[deployment]
deploymentTarget = "autoscale"
run = ["node", "production-server.js"]
build = ["bash", "build-for-production.sh"]

[workflows]
runButton = "Project"

[[workflows.workflow]]
name = "Frontend Dev Server"
[[workflows.workflow.tasks]]
task = "shell.exec"
args = "cd \"ADDCOMP PM TOOL/Nove_Frontend\" && npm run dev -- --port 5000 --host 0.0.0.0"
waitForPort = 5000

[workflows.workflow.metadata]
outputType = "webview"

[[workflows.workflow]]
name = "NOVE Platform"
[[workflows.workflow.tasks]]
task = "shell.exec"
args = "cd \"ADDCOMP PM TOOL/Nove_Backend\" && npm start"

[workflows.workflow.metadata]
outputType = "console"
```

### 3.2 Build Script (`build-for-production.sh`)

```bash
#!/bin/bash

echo "🏗️  Building NOVE Platform for Production..."

# 1. Build frontend
echo "📦 Building frontend..."
cd "ADDCOMP PM TOOL/Nove_Frontend" && npm run build:skip-ts
cd ../..

# 2. Generate all Prisma clients with correct binaries
echo "🔧 Generating Prisma clients for all microservices..."

cd "ADDCOMP PM TOOL/Nove_Backend/microservices/auth-service"
npx prisma generate
cd ../../../../..

cd "ADDCOMP PM TOOL/Nove_Backend/microservices/user-service"
npx prisma generate
cd ../../../../..

cd "ADDCOMP PM TOOL/Nove_Backend/microservices/project-service"
npx prisma generate
cd ../../../../..

cd "ADDCOMP PM TOOL/Nove_Backend/microservices/task-service"
npx prisma generate
cd ../../../../..

cd "ADDCOMP PM TOOL/Nove_Backend/microservices/company-information-service"
npx prisma generate
cd ../../../../..

echo "✅ Build complete!"
```

**Why Each Step:**
1. **Frontend Build**: Creates optimized production bundle in `dist/`
2. **Prisma Generation**: Generates database clients with correct binaries for Replit's OpenSSL version

### 3.3 Production Server (`production-server.js`)

**Key Design Decisions:**

1. **Port 5000 Opens IMMEDIATELY**: Critical for passing Replit's 2-minute timeout
2. **Express Middleware Order**: Proxies must come BEFORE static files
3. **Backend Starts Asynchronously**: Runs in background to not block port 5000
4. **2-Second Stagger**: Prevents port conflicts during startup

```javascript
// Simplified structure
const app = express();
const PORT = 5000;

// 1. API Proxy (MUST BE FIRST)
app.use('/api/v1', createProxyMiddleware({
  target: 'http://localhost:3000',
  changeOrigin: true
}));

// 2. Socket.IO Proxy
app.use('/socket.io', createProxyMiddleware({
  target: 'http://localhost:3000',
  ws: true
}));

// 3. Static Files
app.use(express.static('ADDCOMP PM TOOL/Nove_Frontend/dist'));

// 4. SPA Fallback (MUST BE LAST)
app.get('*', (req, res) => {
  res.sendFile('ADDCOMP PM TOOL/Nove_Frontend/dist/index.html');
});

// Start port 5000 IMMEDIATELY
server.listen(5000, '0.0.0.0', () => {
  console.log('✅ Port 5000 open');
  // Then start backend services asynchronously
  startBackendServicesAsync();
});
```

---

## 4. Database Configuration

### 4.1 Prisma Schema Configuration

**All 5 microservices with Prisma require:**

```prisma
generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native", "debian-openssl-1.1.x", "debian-openssl-3.0.x"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

**Why Multiple Binary Targets:**
- `native`: For local development
- `debian-openssl-1.1.x`: For Replit production (current version)
- `debian-openssl-3.0.x`: For future-proofing

**Services with Prisma:**
1. Auth Service
2. User Service
3. Project Service
4. Task Service
5. Company Information Service

### 4.2 Database Migrations

```bash
# Push schema changes to database
npm run db:push

# If data loss warning appears, force push
npm run db:push --force
```

**CRITICAL**: Never manually write SQL migrations. Always use Drizzle/Prisma push commands.

---

## 5. Deployment Process

### 5.1 Pre-Deployment Checklist

- [ ] All code changes committed
- [ ] Development workspace works correctly
- [ ] All Prisma schemas have `binaryTargets` configured
- [ ] Frontend builds successfully locally
- [ ] No LSP errors
- [ ] Environment secrets are set (GOOGLE_CLIENT_ID, etc.)

### 5.2 Deployment Steps

1. **Click "Publish" Button** (🚀 icon in Replit)
2. **Review Deployment Config** (shown in UI)
3. **Click "Publish" Again** to confirm

### 5.3 Deployment Timeline

```
00:00 - Build Phase Starts
  ├─ 00:05  Frontend build begins
  ├─ 01:20  Prisma clients generate (5 services)
  └─ 02:00  Build phase completes

02:00 - Runtime Phase Starts
  ├─ 02:01  production-server.js starts
  ├─ 02:02  Port 5000 opens ✅
  ├─ 02:03  Backend service 1 starts (API Gateway)
  ├─ 02:05  Backend service 2 starts (Auth)
  ├─ 02:07  Backend service 3 starts (User)
  └─ 02:30  All services running ✅

02:30 - Deployment Complete ✅
```

**Critical Timing:**
- Port 5000 MUST open within 2 minutes or deployment fails
- Backend services can take 5-10 minutes to fully start

### 5.4 Post-Deployment Verification

```bash
# 1. Check frontend loads
curl https://<deployment-name>.replit.app

# 2. Check API returns JSON (not HTML)
curl https://<deployment-name>.replit.app/api/v1/companyInformation/get-public-company-information

# Expected: JSON response with company data
# If HTML: Middleware order is wrong

# 3. Test Google OAuth
# Navigate to: https://<deployment-name>.replit.app/auth/jwt/sign-in
# Click "Continue with Google"
# Should redirect to Google login
```

---

## 6. Common Issues & Solutions

### 6.1 "Deployment Failed to Promote" Error

**Symptom:**
```
The deployment failed because the application failed to open a port in time.
```

**Cause:**
Port 5000 didn't open within 2 minutes.

**Solutions:**
1. ✅ Ensure `production-server.js` starts port 5000 FIRST
2. ✅ Backend services start ASYNCHRONOUSLY
3. ✅ Build script completes quickly (< 2 minutes)

### 6.2 APIs Return HTML Instead of JSON

**Symptom:**
- API request returns `200 OK`
- Response body contains HTML (the index.html)

**Cause:**
Express middleware order is wrong. SPA fallback catches API requests.

**Solution:**
```javascript
// ✅ CORRECT ORDER
app.use('/api/v1', proxyMiddleware);      // First
app.use(express.static(distPath));        // Second
app.get('*', (req, res) => sendHTML);     // Last

// ❌ WRONG ORDER
app.use(express.static(distPath));        // Catches /api/v1
app.get('*', (req, res) => sendHTML);     // Catches everything
app.use('/api/v1', proxyMiddleware);      // Never reached
```

### 6.3 Prisma Binary Errors

**Symptom:**
```
Prisma cannot find the required `libssl` system library
```

**Cause:**
Prisma client generated for wrong OpenSSL version.

**Solution:**
1. Add `binaryTargets` to ALL Prisma schemas
2. Regenerate clients in `build-for-production.sh`
3. Republish deployment

---

## 7. Monitoring & Debugging

### 7.1 Viewing Deployment Logs

**In Replit:**
1. Click "Publish" tab
2. Select your deployment
3. Click "Logs" button

**Look for:**
- ✅ "Frontend server running on port 5000"
- ✅ "Starting backend services..."
- ✅ All services start without errors
- ❌ Prisma errors
- ❌ Port conflicts (EADDRINUSE)

### 7.2 Browser DevTools

**Network Tab:**
- Check `/api/v1/*` requests
- Verify response is JSON, not HTML
- Check status codes (200 = success, 503 = service unavailable)

**Console Tab:**
- Look for CORS errors
- Check for failed fetch requests
- Verify auth flow works

---

## 8. Environment Variables

### 8.1 Required Secrets

```bash
# Google OAuth (Required)
GOOGLE_CLIENT_ID=<from Google Cloud Console>
GOOGLE_CLIENT_SECRET=<from Google Cloud Console>

# Google Service Account (For bot-level access)
GOOGLE_SERVICE_ACCOUNT_EMAIL=<service account email>
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY=<service account key>

# Database (Auto-provided by Replit)
DATABASE_URL=<auto-generated>
```

### 8.2 Setting Secrets

In Replit:
1. Click "Secrets" tab (lock icon)
2. Add key-value pairs
3. These become environment variables at runtime

---

## 9. Performance Optimization

### 9.1 Frontend Optimization

**Build Configuration:**
```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'mui-vendor': ['@mui/material', '@mui/icons-material'],
          'chart-vendor': ['chart.js', 'react-chartjs-2']
        }
      }
    },
    chunkSizeWarningLimit: 1000
  }
});
```

### 9.2 Backend Optimization

**Service Health Checks:**
- Each service restarts automatically if it crashes
- 10-second delay before restart to prevent crash loops

**Database Connection Pooling:**
```javascript
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

---

## 10. Rollback Strategy

### 10.1 Using Replit Checkpoints

1. Click "History" tab in Replit
2. Select previous checkpoint (before deployment)
3. Click "Restore"
4. Republish

### 10.2 Manual Rollback

If deployment is completely broken:
1. Stop the deployment in Replit
2. Fix the issue in workspace
3. Test in development first
4. Republish

---

## 11. Future Migration Path

When ready to migrate from Replit to GCP/AWS:

1. **Containerize**: Wrap `production-server.js` in Docker
2. **Database**: Migrate from Neon to Cloud SQL
3. **Static Assets**: Move to CDN (CloudFlare/AWS CloudFront)
4. **Load Balancer**: Add nginx/CloudFlare in front
5. **Kubernetes**: Deploy services to GKE/EKS

**Current deployment is optimized for Replit Autoscale.** The architecture is designed to be portable to any Node.js hosting platform.

---

## 12. Summary

| Aspect | Development | Production |
|--------|-------------|------------|
| **Platform** | Replit Workspace | Replit Autoscale |
| **Frontend Server** | Vite Dev Server (HMR) | Express Static Server |
| **Backend Services** | Parallel (concurrently) | Async Sequential (staggered) |
| **External Ports** | 5000 only | 5000 only |
| **API Proxying** | Vite proxy config | Express http-proxy-middleware |
| **Build** | No build needed | Frontend → dist/ + Prisma generation |
| **Startup Time** | ~30 seconds | ~2-5 minutes |
| **Hot Reload** | Yes | No |

**Key Takeaway:** Development uses Vite for fast iteration. Production uses a unified Express server for autoscale compatibility and simplicity.

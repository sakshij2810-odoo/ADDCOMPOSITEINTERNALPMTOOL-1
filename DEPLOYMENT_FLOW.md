# NOVE Platform - Development vs Production Deployment Flow

## Overview

The NOVE Platform uses **different architectures** for development and production environments to optimize for developer experience and production performance.

---

## 🔧 Development Environment (Workspace)

### Architecture
```
┌─────────────────────────────────────────────────────────────┐
│                     DEVELOPMENT SETUP                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────┐         ┌────────────────────────┐   │
│  │  Vite Dev Server │         │   Backend Services     │   │
│  │   Port 5000      │         │   Ports 3000-3010      │   │
│  │                  │         │                        │   │
│  │  - Hot Reload    │         │  Port 3000: Gateway    │   │
│  │  - HMR           │ ◄─────► │  Port 3001: Auth       │   │
│  │  - Fast Refresh  │  Proxy  │  Port 3002: User       │   │
│  │  - Source Maps   │         │  Port 3003: Project    │   │
│  │                  │         │  Port 3004: Task       │   │
│  │  Proxies:        │         │  Port 3005: Company    │   │
│  │  /api/v1 → 3000  │         │  Port 3006: Leads      │   │
│  │                  │         │  Port 3007: Analytics  │   │
│  └──────────────────┘         │  Port 3008: Security   │   │
│                                │  Port 3009: Conversation│  │
│                                │  Port 3010: Google     │   │
│                                └────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### How It Works

**Frontend (Vite Dev Server - Port 5000):**
- Runs `npm run dev` from `ADDCOMP PM TOOL/Nove_Frontend`
- Serves source code with hot module replacement (HMR)
- Proxies `/api/v1/*` requests to `localhost:3000` (configured in `vite.config.ts`)
- Accessible at: `https://<replit-domain>:5000`

**Backend (Microservices - Ports 3000-3010):**
- Runs `npm start` from `ADDCOMP PM TOOL/Nove_Backend`
- Uses `concurrently` to start all 11 services simultaneously
- Each service runs independently on its own port
- API Gateway (port 3000) routes requests to appropriate microservices

**Workflow Configuration (`.replit`):**
```toml
[[workflows.workflow]]
name = "Frontend Dev Server"
args = "cd \"ADDCOMP PM TOOL/Nove_Frontend\" && npm run dev -- --port 5000 --host 0.0.0.0"
waitForPort = 5000
outputType = "webview"

[[workflows.workflow]]
name = "NOVE Platform"
args = "cd \"ADDCOMP PM TOOL/Nove_Backend\" && npm start"
outputType = "console"
```

### Why This Works in Development

✅ **Vite's built-in proxy** handles `/api/v1` → `localhost:3000` seamlessly  
✅ **All services run on separate ports** - no conflicts  
✅ **Hot reload** makes development fast  
✅ **Source maps** make debugging easy  
✅ **CORS** is handled by Vite's proxy  

---

## 🚀 Production Environment (Replit Autoscale)

### Architecture
```
┌────────────────────────────────────────────────────────────────┐
│                   PRODUCTION DEPLOYMENT                         │
├────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │          production-server.js (Express)                   │  │
│  │                  Port 5000 (ONLY EXTERNAL PORT)           │  │
│  ├──────────────────────────────────────────────────────────┤  │
│  │                                                            │  │
│  │  1. /api/v1/*     ──►  Proxy to localhost:3000           │  │
│  │  2. /socket.io/*  ──►  Proxy to localhost:3000 (WS)      │  │
│  │  3. /assets/*     ──►  Serve static files from dist/     │  │
│  │  4. /*            ──►  Serve index.html (SPA fallback)   │  │
│  │                                                            │  │
│  └────────────────────────┬───────────────────────────────────┘  │
│                           │                                       │
│                           ▼                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │         Backend Microservices (Internal Ports)            │  │
│  │                                                            │  │
│  │  Port 3000: API Gateway      Port 3006: Leads            │  │
│  │  Port 3001: Auth             Port 3007: Analytics        │  │
│  │  Port 3002: User             Port 3008: Security         │  │
│  │  Port 3003: Project          Port 3009: Conversation     │  │
│  │  Port 3004: Task             Port 3010: Google           │  │
│  │  Port 3005: Company                                       │  │
│  │                                                            │  │
│  │  (Started asynchronously after port 5000 opens)          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                  │
└────────────────────────────────────────────────────────────────┘
```

### How It Works

**Build Phase (`build-for-production.sh`):**
1. **Build Frontend**: `cd ADDCOMP PM TOOL/Nove_Frontend && npm run build:skip-ts`
   - Creates optimized production bundle in `dist/`
   - Minifies JS, CSS, and assets
   - Removes source maps
   
2. **Generate Prisma Clients**: For all 5 microservices with Prisma
   - Auth Service
   - User Service
   - Project Service
   - Task Service
   - Company Information Service
   - **CRITICAL**: Generates binaries for both `debian-openssl-1.1.x` and `debian-openssl-3.0.x`

**Runtime Phase (`production-server.js`):**

**Step 1: Start Express Server on Port 5000 IMMEDIATELY**
- ⚡ **CRITICAL**: Port 5000 must open within 2 minutes or deployment fails
- Creates Express app with middleware in this EXACT order:
  1. `/api/v1` proxy middleware → forwards to `localhost:3000`
  2. `/socket.io` proxy middleware → forwards to `localhost:3000` (WebSocket)
  3. Static file middleware → serves files from `dist/`
  4. SPA fallback route (`app.get('*')`) → serves `index.html`

**Step 2: Start Backend Services Asynchronously**
- Backend services start in the **background** (2-second stagger between each)
- Order: API Gateway first, then all microservices
- Services restart automatically if they crash

### Deployment Configuration (`.replit`)

```toml
[deployment]
deploymentTarget = "autoscale"
build = ["bash", "build-for-production.sh"]
run = ["node", "production-server.js"]
```

### Why This Works in Production

✅ **Port 5000 opens immediately** - prevents Replit timeout  
✅ **Single Express server** handles both frontend serving and API proxying  
✅ **Middleware order is critical** - proxies intercept API calls before static files  
✅ **Backend runs internally** - not exposed to internet, only accessible via proxy  
✅ **Autoscale-compatible** - single external port (5000)  
✅ **Efficient** - no Vite dev server overhead  

---

## 🔍 Why Development Works But Production Doesn't (Common Issues)

### Issue 1: APIs Return HTML Instead of JSON

**Symptom:**
- Status: `200 OK` or `304 Not Modified`
- Response body: HTML content (the `index.html`)
- Network tab shows HTML instead of JSON

**Root Causes:**

**A) Wrong Middleware Order:**
```javascript
app.use(express.static(frontendDistPath));      // ❌ Catches /api/v1
app.use('/api/v1', createProxyMiddleware(...));  // ❌ Never reached
app.get('*', (req, res) => ...);                 // ❌ Catches everything
```

**B) Using `req.path` Instead of `req.originalUrl` (CRITICAL):**

When Express routes match `/api/v1`, the `req.path` is stripped:
- `req.originalUrl` = `/api/v1/companyInformation/get-public-company-information` ✅
- `req.path` = `/companyInformation/get-public-company-information` ❌

So checking `req.path.startsWith('/api/')` returns `false` and serves HTML!

**Correct Order + Correct URL Checking:**
```javascript
app.use('/api/v1', createProxyMiddleware(...));  // ✅ Intercepts first
app.use(express.static(frontendDistPath));       // ✅ Static files

// SPA fallback - MUST use req.originalUrl
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api/')) {     // ✅ Use originalUrl
    return res.status(503).json({...});
  }
  res.sendFile('index.html');
});
```

### Issue 2: Deployment Timeout

**Symptom:**
- "The deployment failed because the application failed to open a port in time"

**Root Cause:**
Port 5000 didn't open within 2 minutes.

**Causes:**
- Backend services started BEFORE frontend server
- Synchronous service startup blocks port 5000
- Build phase takes too long (Prisma generation)

**Solution:**
```javascript
// ✅ Start frontend server IMMEDIATELY
const server = app.listen(5000, '0.0.0.0', () => {
  console.log('✅ Port 5000 open');
  
  // ✅ Then start backend asynchronously
  startBackendServicesAsync();
});
```

### Issue 3: Prisma Binary Errors

**Symptom:**
```
Prisma cannot find the required `libssl` system library
```

**Root Cause:**
Prisma clients generated for wrong OpenSSL version.

**Solution:**
Add binary targets to ALL Prisma schemas:
```prisma
generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native", "debian-openssl-1.1.x", "debian-openssl-3.0.x"]
}
```

Then regenerate during build phase (not runtime).

---

## 📋 Deployment Checklist

Before publishing:

- [ ] All Prisma schemas have `binaryTargets` configured
- [ ] `build-for-production.sh` regenerates all Prisma clients
- [ ] `production-server.js` starts port 5000 first
- [ ] Express middleware order: proxy → static → SPA fallback
- [ ] Frontend built to `dist/` directory
- [ ] `.replit` deployment config is correct
- [ ] Development workspace works (test first!)

---

## 🐛 Debugging Production Issues

### 1. Check Deployment Logs
Look for:
- "✅ Frontend server running on port 5000" (should appear first)
- Prisma client generation success
- Backend services starting

### 2. Test API Endpoints
```bash
curl https://<your-domain>/api/v1/companyInformation/get-public-company-information
```

**Expected:** JSON response  
**If HTML:** Middleware order is wrong  

### 3. Verify Build Artifacts
```bash
ls -la "ADDCOMP PM TOOL/Nove_Frontend/dist"
```

Should contain: `index.html`, `assets/`, etc.

### 4. Check Prisma Clients
```bash
ls -la "ADDCOMP PM TOOL/Nove_Backend/microservices/*/node_modules/.prisma"
```

Should contain engine binaries for debian-openssl-1.1.x

---

## 📝 Summary

| Aspect | Development | Production |
|--------|-------------|------------|
| **Frontend** | Vite dev server (HMR) | Express static server |
| **Backend** | All services on separate ports | All services internal |
| **API Proxying** | Vite's built-in proxy | Express http-proxy-middleware |
| **External Ports** | Port 5000 (frontend) | Port 5000 (unified server) |
| **Startup Order** | Services start in parallel | Port 5000 first, backend async |
| **Build** | No build needed | Frontend built to dist/ |
| **Restart Speed** | Fast (HMR) | Slower (full rebuild) |

**Key Takeaway**: Development uses separate servers for flexibility. Production uses a unified Express server for autoscale compatibility and efficiency.

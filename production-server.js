#!/usr/bin/env node

// production-server.js ======================>
const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const path = require("path");
const { spawn } = require("child_process");

console.log("🚀 Starting NOVE Full-Stack Platform for Production...");

process.env.NODE_ENV = "production";

const processes = [];
let shutdownInitiated = false;

// Start Frontend Server FIRST (port 5000 must open immediately for Replit)
const app = express();
const PORT = 5000;

// CRITICAL: Middleware order matters!

// 0. Request logging and cache control
app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.originalUrl} - Path: ${req.path}`);

  // Prevent caching for API routes
  if (req.originalUrl.startsWith("/api/")) {
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.setHeader("Content-Type", "application/json");
  }

  next();
});

// 1. API Proxy FIRST - intercepts /api/v1/* before anything else
app.use(
  "/api/v1",
  createProxyMiddleware({
    target: "http://localhost:3000",
    changeOrigin: true,
    secure: false,
    logLevel: "debug",
    timeout: 10000,
    proxyTimeout: 10000,
    pathRewrite: function (path, req) {
      const newPath = '/api/v1' + path;
      console.log(`🔄 [PROXY] Path rewrite: ${path} -> ${newPath}`);
      return newPath;
    },
    onProxyReq: (proxyReq, req, res) => {
      console.log(
        `🔄 [PROXY] Proxying: ${req.method} ${req.originalUrl} to unified backend port 3000`,
      );
      console.log(`🔄 [PROXY] Target: http://localhost:3000${req.originalUrl}`);
    },
    onError: (err, req, res) => {
      console.error("❌ [PROXY] Proxy error occurred:");
      console.error(`❌ [PROXY] Error Type: ${err.name}`);
      console.error(`❌ [PROXY] Error Message: ${err.message}`);
      console.error(`❌ [PROXY] Error Code: ${err.code}`);
      console.error(`❌ [PROXY] Request: ${req.method} ${req.originalUrl}`);
      console.error(`❌ [PROXY] Target: http://localhost:3000${req.originalUrl}`);
      
      if (err.code === 'ECONNREFUSED') {
        console.error("🚨 [PROXY] CRITICAL: Unified Backend (port 3000) is not running!");
        console.error("🚨 [PROXY] This means the unified backend failed to start.");
      } else if (err.code === 'ETIMEDOUT') {
        console.error("🚨 [PROXY] CRITICAL: Unified Backend (port 3000) timed out!");
        console.error("🚨 [PROXY] Backend may be overloaded or crashed.");
      }
      
      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          error: {
            code: err.code || "PROXY_ERROR",
            message:
              "Cannot connect to backend services. They may be starting up.",
            details: err.message,
            timestamp: new Date().toISOString(),
            endpoint: req.originalUrl,
            target: "http://localhost:3000",
          },
        });
      }
    },
    onProxyRes: (proxyRes, req, res) => {
      console.log(
        `✅ [PROXY] Response: ${proxyRes.statusCode} for ${req.method} ${req.originalUrl}`,
      );
      console.log(`✅ [PROXY] Response Headers:`, proxyRes.headers);
    },
  }),
);

// 2. Socket.IO Proxy
app.use(
  "/socket.io",
  createProxyMiddleware({
    target: "http://localhost:3000",
    changeOrigin: true,
    secure: false,
    ws: true,
    logLevel: "error",
  }),
);

// 3. Catch-all for API routes that weren't handled by proxy (backend not ready)
app.use((req, res, next) => {
  if (req.originalUrl.startsWith("/api/")) {
    console.log(
      `❌ API route without backend service: ${req.method} ${req.originalUrl}`,
    );
    return res.status(503).json({
      success: false,
      error: {
        code: "BACKEND_SERVICE_UNAVAILABLE",
        message:
          "Backend services are starting up. Please wait a moment and refresh.",
        service: "API Gateway",
        timestamp: new Date().toISOString(),
      },
    });
  }
  next();
});

// 4. Serve static files from the built frontend
const frontendDistPath = path.join(
  __dirname,
  "ADDCOMP PM TOOL/Nove_Frontend/dist",
);
app.use(express.static(frontendDistPath));

// 5. SPA fallback - serves index.html for all non-API routes
app.use((req, res) => {
  // Double-check: Only serve HTML for non-API routes
  if (!req.originalUrl.startsWith("/api/")) {
    console.log(`🌐 Serving SPA for: ${req.originalUrl}`);
    res.sendFile(path.join(frontendDistPath, "index.html"));
  } else {
    // This should not happen with proper middleware order
    console.log(`❌ API route reached SPA fallback: ${req.originalUrl}`);
    res.status(404).json({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "API endpoint not found",
      },
    });
  }
});

// Start the frontend server immediately
const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Frontend server running on port ${PORT}`);
  console.log(
    `🌍 External URL: https://${process.env.REPLIT_DEV_DOMAIN || "localhost:5000"}`,
  );
  console.log(`🔧 Backend services will be accessible via /api/v1 proxy`);

  // Now start backend services in the background
  startBackendServicesAsync();
});

// Unified Backend Configuration
const unifiedBackend = {
  name: "Unified Backend",
  port: "3000",
  cwd: path.join(__dirname, "ADDCOMP PM TOOL/Nove_Backend_Unified"),
  command: "node",
  args: ["server.js"],
  env: { 
    PORT: "3000",
    NODE_ENV: "production"
  },
};

function startBackendServicesAsync() {
  console.log("🏗️  Starting unified backend...");
  startUnifiedBackend();
}

function startUnifiedBackend() {
  if (shutdownInitiated) return;

  const service = unifiedBackend;
  console.log(`🔄 [UNIFIED BACKEND] Starting on port ${service.port}...`);
  console.log(`🔄 [UNIFIED BACKEND] Working directory: ${service.cwd}`);
  console.log(`🔄 [UNIFIED BACKEND] Command: ${service.command} ${service.args.join(' ')}`);

  const serviceEnv = {
    ...process.env,
    ...service.env,
  };

  const proc = spawn(service.command, service.args, {
    cwd: service.cwd,
    env: serviceEnv,
    stdio: ["ignore", "pipe", "pipe"],
  });

  if (proc.stdout) {
    proc.stdout.on("data", (data) => {
      const output = data.toString().trim();
      console.log(`[UNIFIED BACKEND] ${output}`);
    });
  }

  if (proc.stderr) {
    proc.stderr.on("data", (data) => {
      const output = data.toString().trim();
      console.error(`[UNIFIED BACKEND] ERROR: ${output}`);
    });
  }

  proc.on("error", (err) => {
    console.error(`❌ [UNIFIED BACKEND] Failed to start:`, err.message);
    console.error(`❌ [UNIFIED BACKEND] Error Code:`, err.code);
    console.error(`❌ [UNIFIED BACKEND] Error Type:`, err.name);
    console.error(`🚨 [UNIFIED BACKEND] CRITICAL: Backend could not be spawned!`);
  });

  proc.on("exit", (code, signal) => {
    console.log(
      `🛑 [UNIFIED BACKEND] Exited - Code: ${code}, Signal: ${signal}`,
    );
    
    if (code !== 0 && !shutdownInitiated) {
      console.error(`❌ [UNIFIED BACKEND] Crashed with exit code ${code}!`);
      console.error(`🚨 [UNIFIED BACKEND] CRITICAL: Backend is NOT running!`);
      console.error(`🔄 [UNIFIED BACKEND] Attempting to restart in 10s...`);
      setTimeout(() => startUnifiedBackend(), 10000);
    } else if (code === 0) {
      console.log(`✅ [UNIFIED BACKEND] Stopped cleanly.`);
    }
  });

  processes.push({ name: service.name, process: proc });
  console.log(`✅ [UNIFIED BACKEND] Process spawned successfully`);
}

const shutdown = () => {
  shutdownInitiated = true;
  console.log("\n🛑 Shutting down all services...");

  // Close the frontend server
  server.close();

  // Kill all backend processes
  processes.forEach(({ name, process }) => {
    console.log(`🛑 Stopping ${name}...`);
    try {
      process.kill("SIGTERM");
    } catch (err) {
      // Already stopped
    }
  });

  setTimeout(() => {
    processes.forEach(({ name, process }) => {
      try {
        process.kill("SIGKILL");
      } catch (err) {
        // Already dead
      }
    });
    console.log("✅ All services stopped");
    process.exit(0);
  }, 5000);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

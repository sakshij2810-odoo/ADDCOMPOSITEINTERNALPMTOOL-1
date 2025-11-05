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
      console.error(`❌ [PROXY] Target: http://localhost:3100${req.originalUrl}`);
      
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

// Backend services configuration
const backendServices = [
  {
    name: "API Gateway",
    port: "3100",
    cwd: path.join(__dirname, "ADDCOMP PM TOOL/Nove_Backend"),
    command: "node",
    args: ["-r", "dotenv/config", "simple-api-gateway-with-socket.js"],
    env: { PORT: "3100", DOTENV_CONFIG_PATH: ".env" },
  },
  {
    name: "Auth Service",
    port: "3001",
    cwd: path.join(
      __dirname,
      "ADDCOMP PM TOOL/Nove_Backend/microservices/auth-service",
    ),
    command: "node",
    args: ["-r", "dotenv/config", "working-auth-server.js"],
    env: { AUTH_SERVICE_PORT: "3001", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "User Service",
    port: "3002",
    cwd: path.join(
      __dirname,
      "ADDCOMP PM TOOL/Nove_Backend/microservices/user-service",
    ),
    command: "node",
    args: ["-r", "dotenv/config", "working-user-server.js"],
    env: { USER_SERVICE_PORT: "3002", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Project Service",
    port: "3003",
    cwd: path.join(
      __dirname,
      "ADDCOMP PM TOOL/Nove_Backend/microservices/project-service",
    ),
    command: "node",
    args: ["-r", "dotenv/config", "project-api-server.js"],
    env: { PROJECT_SERVICE_PORT: "3003", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Task Service",
    port: "3004",
    cwd: path.join(
      __dirname,
      "ADDCOMP PM TOOL/Nove_Backend/microservices/task-service",
    ),
    command: "node",
    args: ["-r", "dotenv/config", "working-task-server.js"],
    env: { TASK_SERVICE_PORT: "3004", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Company Service",
    port: "3005",
    cwd: path.join(
      __dirname,
      "ADDCOMP PM TOOL/Nove_Backend/microservices/company-information-service",
    ),
    command: "node",
    args: ["-r", "dotenv/config", "enhanced-company-server.js"],
    env: { COMPANY_SERVICE_PORT: "3005", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Leads Service",
    port: "3006",
    cwd: path.join(
      __dirname,
      "ADDCOMP PM TOOL/Nove_Backend/microservices/leads-service",
    ),
    command: "node",
    args: ["-r", "dotenv/config", "simple-server.js"],
    env: { LEADS_SERVICE_PORT: "3006", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Analytics Service",
    port: "3007",
    cwd: path.join(
      __dirname,
      "ADDCOMP PM TOOL/Nove_Backend/microservices/analytics-service",
    ),
    command: "node",
    args: ["-r", "dotenv/config", "simple-server.js"],
    env: { ANALYTICS_SERVICE_PORT: "3007", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Security Service",
    port: "3008",
    cwd: path.join(
      __dirname,
      "ADDCOMP PM TOOL/Nove_Backend/microservices/security-service",
    ),
    command: "node",
    args: ["-r", "dotenv/config", "server.js"],
    env: { SECURITY_SERVICE_PORT: "3008", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Conversation Service",
    port: "3009",
    cwd: path.join(
      __dirname,
      "ADDCOMP PM TOOL/Nove_Backend/microservices/conversation-service",
    ),
    command: "node",
    args: ["-r", "dotenv/config", "server.js"],
    env: { PORT: "3009", DOTENV_CONFIG_PATH: "../../.env" },
  },
];

function startBackendServicesAsync() {
  console.log("🏗️  Starting backend services in the background...");

  backendServices.forEach((service, index) => {
    // Stagger service starts to avoid port conflicts
    setTimeout(() => {
      startBackendService(service);
    }, index * 2000);
  });
}

function startBackendService(service) {
  if (shutdownInitiated) return;

  console.log(`🔄 [BACKEND] Starting ${service.name} on port ${service.port}...`);
  console.log(`🔄 [BACKEND] Working directory: ${service.cwd}`);
  console.log(`🔄 [BACKEND] Command: ${service.command} ${service.args.join(' ')}`);

  const serviceEnv = {
    ...process.env,
    ...service.env,
  };

  const proc = spawn(service.command, service.args, {
    cwd: service.cwd,
    env: serviceEnv,
    stdio: ["ignore", "pipe", "pipe"], // Capture stdout and stderr
  });

  // Log stdout from service
  if (proc.stdout) {
    proc.stdout.on("data", (data) => {
      const output = data.toString().trim();
      console.log(`[${service.name}] ${output}`);
    });
  }

  // Log stderr from service
  if (proc.stderr) {
    proc.stderr.on("data", (data) => {
      const output = data.toString().trim();
      console.error(`[${service.name}] ERROR: ${output}`);
    });
  }

  proc.on("error", (err) => {
    console.error(`❌ [BACKEND] Failed to start ${service.name}:`, err.message);
    console.error(`❌ [BACKEND] Error Code:`, err.code);
    console.error(`❌ [BACKEND] Error Type:`, err.name);
    console.error(`🚨 [BACKEND] CRITICAL: ${service.name} could not be spawned!`);
  });

  proc.on("exit", (code, signal) => {
    console.log(
      `🛑 [BACKEND] ${service.name} exited - Code: ${code}, Signal: ${signal}`,
    );
    
    if (code !== 0 && !shutdownInitiated) {
      console.error(`❌ [BACKEND] ${service.name} crashed with exit code ${code}!`);
      console.error(`🚨 [BACKEND] CRITICAL: ${service.name} is NOT running!`);
      console.error(`🚨 [BACKEND] API requests to port ${service.port} will fail!`);
      console.error(`🔄 [BACKEND] Attempting to restart ${service.name} in 10s...`);
      setTimeout(() => startBackendService(service), 10000);
    } else if (code === 0) {
      console.log(`✅ [BACKEND] ${service.name} stopped cleanly.`);
    }
  });

  processes.push({ name: service.name, process: proc });
  console.log(`✅ [BACKEND] ${service.name} process spawned (PID will be shown by service)`);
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

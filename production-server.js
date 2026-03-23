#!/usr/bin/env node

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

console.log("🚀 Starting NOVE Full-Stack Platform for Production (Embedded Architecture)...");

process.env.NODE_ENV = "production";
process.env.PORT = "5000";

const PORT = 5000;
const app = express();
const server = http.createServer(app);

const backendPath = path.join(__dirname, "ADDCOMP PM TOOL/Nove_Backend_Unified");
const frontendDistPath = path.join(__dirname, "ADDCOMP PM TOOL/Nove_Frontend/dist");

const config = require(path.join(backendPath, "config/environment"));
const pool = require(path.join(backendPath, "config/pgPool"));
const corsMiddleware = require(path.join(backendPath, "middleware/cors"));
const requestLogger = require(path.join(backendPath, "middleware/requestLogger"));
const errorHandler = require(path.join(backendPath, "middleware/errorHandler"));
const { createApiResponse } = require(path.join(backendPath, "utils/apiResponse"));
const { initializeOpenProjectDatabase } = require(path.join(backendPath, "utils/openProject/initDatabase"));
const odooSyncScheduler = require(path.join(backendPath, "services/odooSyncScheduler"));

const productionDomain = "addcompositeinternalpmtool-1-sakshijadhav26.replit.app";
const devDomain = process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS;

const allowedOrigins = [
  "http://localhost:5000",
  `https://${productionDomain}`,
  `http://${productionDomain}`,
];

if (devDomain) {
  allowedOrigins.push(`https://${devDomain}`);
}

console.log(`🌍 [PRODUCTION] Environment: ${config.nodeEnv}`);
console.log(`📡 [PRODUCTION] Port: ${PORT}`);
console.log(`🔗 [PRODUCTION] Allowed Origins:`, allowedOrigins);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "auth-token"],
  },
  transports: ["polling", "websocket"],
  allowEIO3: true,
  pingTimeout: 20000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e6,
  path: "/socket.io",
});

app.use(corsMiddleware);

app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`📨 [${timestamp}] ${req.method} ${req.originalUrl}`);
  
  if (req.originalUrl.startsWith("/api/")) {
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  }
  
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

console.log("✅ [PRODUCTION] Database: Using pg Pool for all queries");

app.get("/health", (req, res) => {
  res.json(
    createApiResponse(true, {
      service: "nove-platform-production",
      status: "healthy",
      port: PORT,
      environment: "production",
      architecture: "embedded",
      timestamp: new Date().toISOString(),
    })
  );
});

app.use("/api/v1/authentication", require(path.join(backendPath, "routes/auth")));
app.use("/api/v1/user", require(path.join(backendPath, "routes/users")));
app.use("/api/v1/general", require(path.join(backendPath, "routes/company")));
app.use("/api/v1/companyInformation", require(path.join(backendPath, "routes/company")));
app.use("/api/v1/branch", require(path.join(backendPath, "routes/company")));
app.use("/api/v1/settings", require(path.join(backendPath, "routes/company")));
app.use("/api/v1/departments", require(path.join(backendPath, "routes/company")));
app.use("/api/v1/roles", require(path.join(backendPath, "routes/company")));
app.use("/api/v1/security", require(path.join(backendPath, "routes/security")));
app.use("/api/v1/approval", require(path.join(backendPath, "routes/approval")));
app.use("/api/v1/analytics", require(path.join(backendPath, "routes/analytics")));
app.use("/api/v1/conversation", require(path.join(backendPath, "routes/conversations")));
app.use("/api/v1/google", require(path.join(backendPath, "routes/google")));
app.use("/api/v1/google-chat", require(path.join(backendPath, "routes/googleChat")));
app.use("/api/v1/user-google-chat", require(path.join(backendPath, "routes/userGoogleChat")));
app.use("/api/v1/google-tasks", require(path.join(backendPath, "routes/googleTasks")));
app.use("/api/v1/google-calendar", require(path.join(backendPath, "routes/googleCalendar")));
app.use("/api/v1/google-sync", require(path.join(backendPath, "routes/googleSync")));
app.use("/api/v1/openproject/google-sync", require(path.join(backendPath, "routes/googleSync")));
app.use("/api/v1/openproject", require(path.join(backendPath, "routes/openProject")));
app.use("/api/v1/availability", require(path.join(backendPath, "routes/availability")));
app.use("/api/v1/approval-workflow", require(path.join(backendPath, "routes/approvalWorkflow")));
app.use("/api/v1/notification-events", require(path.join(backendPath, "routes/notifications")));
app.use("/api/v1/dashboard", require(path.join(backendPath, "routes/dashboard")));
app.use("/api/v1/client-portal/auth", require(path.join(backendPath, "routes/clientPortal/auth")));
app.use("/api/v1/client-portal", require(path.join(backendPath, "routes/clientPortal/shared")));
app.use("/api/v1/admin/client-portal", require(path.join(backendPath, "routes/clientPortal/admin")));
app.use("/api/v1/admin", require(path.join(backendPath, "routes/admin")));
app.use("/api/v1/odoo", require(path.join(backendPath, "routes/odooConnector")));

app.use(express.static(frontendDistPath, {
  maxAge: "1d",
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  }
}));

app.use((req, res) => {
  if (req.originalUrl.startsWith("/api/") || req.originalUrl.startsWith("/socket.io")) {
    console.log(`❌ [API] Not found: ${req.method} ${req.originalUrl}`);
    return res.status(404).json({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "API endpoint not found",
        endpoint: req.originalUrl,
      },
    });
  }
  
  console.log(`🌐 [SPA] Serving index.html for: ${req.originalUrl}`);
  res.sendFile(path.join(frontendDistPath, "index.html"));
});

app.use(errorHandler);

io.on("connection", (socket) => {
  console.log(`🔌 [SOCKET] Client connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`🔌 [SOCKET] Client disconnected: ${socket.id}`);
  });

  socket.on("join-project-room", (projectId) => {
    socket.join(`project-${projectId}`);
    console.log(`🔌 [SOCKET] Client ${socket.id} joined project room: ${projectId}`);
  });

  socket.on("leave-project-room", (projectId) => {
    socket.leave(`project-${projectId}`);
    console.log(`🔌 [SOCKET] Client ${socket.id} left project room: ${projectId}`);
  });
});

app.set("io", io);

const shutdown = async (signal) => {
  console.log(`\n🛑 [PRODUCTION] Received ${signal}, shutting down gracefully...`);
  
  io.close(() => {
    console.log("🛑 [PRODUCTION] Socket.IO closed");
  });
  
  server.close(async () => {
    console.log("🛑 [PRODUCTION] HTTP server closed");
    try {
      await pool.end();
      console.log("🛑 [PRODUCTION] Database pool closed");
    } catch (err) {
      console.error("❌ [PRODUCTION] Error closing database pool:", err.message);
    }
    process.exit(0);
  });

  setTimeout(() => {
    console.error("❌ [PRODUCTION] Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

server.listen(PORT, "0.0.0.0", async () => {
  console.log(`\n✅ [PRODUCTION] NOVE Platform is running!`);
  console.log(`📡 [PRODUCTION] Server: http://0.0.0.0:${PORT}`);
  console.log(`🌍 [PRODUCTION] External URL: https://${productionDomain}`);
  console.log(`🔌 [PRODUCTION] Socket.IO enabled on same port`);
  console.log(`📁 [PRODUCTION] Serving frontend from: ${frontendDistPath}`);
  console.log(`📊 [PRODUCTION] Health check: /health\n`);
  
  await initializeOpenProjectDatabase();

  odooSyncScheduler.start().catch(err => {
    console.error('❌ [PRODUCTION] Failed to start Odoo sync scheduler:', err.message);
  });
});

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const config = require("./config/environment");
const pool = require("./config/pgPool");
const corsMiddleware = require("./middleware/cors");
const requestLogger = require("./middleware/requestLogger");
const errorHandler = require("./middleware/errorHandler");
const { createApiResponse } = require("./utils/apiResponse");
const { initializeOpenProjectDatabase } = require("./utils/openProject/initDatabase");
const socketEmitter = require("./utils/socketEmitter");
const workingHoursSyncScheduler = require("./services/workingHoursSyncScheduler");
const odooSyncScheduler = require("./services/odooSyncScheduler");

const app = express();
const server = http.createServer(app);
const PORT = config.port;

console.log(`🚀 [NOVE] Starting NOVE Platform Unified Backend...`);
console.log(`🌍 [NOVE] Environment: ${config.nodeEnv}`);
console.log(`📡 [NOVE] Port: ${PORT}`);

const io = new Server(server, {
  cors: {
    origin: config.cors.allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "auth-token"],
  },
  transports: ["polling", "websocket"],
  allowEIO3: true,
  pingTimeout: 20000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e6,
});

app.use(corsMiddleware);
app.use(requestLogger);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

console.log("✅ [NOVE] Database: Using pg Pool for all queries");

app.get("/health", (req, res) => {
  res.json(
    createApiResponse(true, {
      service: "nove-unified-backend",
      status: "healthy",
      port: PORT,
      environment: config.nodeEnv,
      timestamp: new Date().toISOString(),
    })
  );
});

app.use("/api/v1/authentication", require("./routes/auth"));
app.use("/api/v1/user", require("./routes/users"));
app.use("/api/v1/general", require("./routes/company"));
app.use("/api/v1/companyInformation", require("./routes/company"));
app.use("/api/v1/branch", require("./routes/company"));
app.use("/api/v1/settings", require("./routes/company"));
app.use("/api/v1/departments", require("./routes/company"));
app.use("/api/v1/roles", require("./routes/company"));
app.use("/api/v1/security", require("./routes/security"));
app.use("/api/v1/approval", require("./routes/approval"));
app.use("/api/v1/analytics", require("./routes/analytics"));
app.use("/api/v1/conversation", require("./routes/conversations"));
app.use("/api/v1/google", require("./routes/google"));
app.use("/api/v1/google-chat", require("./routes/googleChat"));
app.use("/api/v1/user-google-chat", require("./routes/userGoogleChat"));
app.use("/api/v1/google-tasks", require("./routes/googleTasks"));
app.use("/api/v1/google-calendar", require("./routes/googleCalendar"));
app.use("/api/v1/google-sync", require("./routes/googleSync"));
app.use("/api/v1/openproject/google-sync", require("./routes/googleSync"));
app.use("/api/v1/openproject", require("./routes/openProject"));
app.use("/api/v1/availability", require("./routes/availability"));
app.use("/api/v1/approval-workflow", require("./routes/approvalWorkflow"));
app.use("/api/v1/notification-events", require("./routes/notifications"));
app.use("/api/v1/dashboard", require("./routes/dashboard"));
app.use("/api/v1/client-portal/auth", require("./routes/clientPortal/auth"));
app.use("/api/v1/client-portal", require("./routes/clientPortal/shared"));
app.use("/api/v1/admin", require("./routes/admin"));
app.use("/api/v1/admin/client-portal", require("./routes/clientPortal/admin"));
app.use("/api/v1/odoo", require("./routes/odooConnector"));

app.use(errorHandler);

io.on("connection", (socket) => {
  console.log(`🔌 [SOCKET] Client connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`🔌 [SOCKET] Client disconnected: ${socket.id}`);
  });

  socket.on("join-user-room", (userUuid) => {
    socket.join(`user-${userUuid}`);
    console.log(`🔌 [SOCKET] Client ${socket.id} joined user room: ${userUuid}`);
  });

  socket.on("leave-user-room", (userUuid) => {
    socket.leave(`user-${userUuid}`);
    console.log(`🔌 [SOCKET] Client ${socket.id} left user room: ${userUuid}`);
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
socketEmitter.setSocketIO(io);

const shutdown = async (signal) => {
  console.log(`\n🛑 [NOVE] Received ${signal}, shutting down gracefully...`);
  
  workingHoursSyncScheduler.stop();
  
  server.close(async () => {
    console.log("🛑 [NOVE] HTTP server closed");
    try {
      await pool.end();
      console.log("🛑 [NOVE] Database pool closed");
    } catch (err) {
      console.error("❌ [NOVE] Error closing database pool:", err.message);
    }
    process.exit(0);
  });

  setTimeout(() => {
    console.error("❌ [NOVE] Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

server.listen(PORT, "0.0.0.0", async () => {
  console.log(`\n✅ [NOVE] NOVE Platform Unified Backend is running!`);
  console.log(`📡 [NOVE] Server: http://0.0.0.0:${PORT}`);
  console.log(`🌍 [NOVE] External URL: https://${config.replit.domain}`);
  console.log(`🔌 [NOVE] Socket.IO enabled for real-time communication`);
  console.log(`📊 [NOVE] Health check: http://localhost:${PORT}/health\n`);
  
  await initializeOpenProjectDatabase();
  
  workingHoursSyncScheduler.start().catch(err => {
    console.error('❌ [NOVE] Failed to start working hours sync scheduler:', err.message);
  });

  odooSyncScheduler.start().catch(err => {
    console.error('❌ [NOVE] Failed to start Odoo sync scheduler:', err.message);
  });
});

module.exports = { app, server, io, pool };

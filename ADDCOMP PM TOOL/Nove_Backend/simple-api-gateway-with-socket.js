// simple-api-gateway-with-socket.js ======================>

const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3100;

// Path to built frontend files
const FRONTEND_BUILD_PATH = path.join(__dirname, "../Nove_Frontend/dist");

// Get Replit domain from environment
const REPLIT_DOMAIN =
  process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS;
const PUBLISHED_DOMAIN =
  "addcompositeinternalpmtool-1-sakshijadhav26.replit.app";

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:8004",
      "http://localhost:8005",
      "http://localhost:5000",
      `https://${REPLIT_DOMAIN}`,
      `https://${REPLIT_DOMAIN}:5000`,
      `https://${REPLIT_DOMAIN}:3100`,
      `https://${PUBLISHED_DOMAIN}`,
      `http://${PUBLISHED_DOMAIN}`,
    ],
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

// Middleware - Updated CORS for Socket.IO compatibility
app.use(
  cors({
    origin: [
      "http://localhost:8004",
      "http://localhost:8005",
      "http://localhost:5000",
      `https://${REPLIT_DOMAIN}`,
      `https://${REPLIT_DOMAIN}:5000`,
      `https://${REPLIT_DOMAIN}:3100`,
      `https://${PUBLISHED_DOMAIN}`,
      `http://${PUBLISHED_DOMAIN}`,
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "auth-token"],
  }),
);
// DON'T parse JSON for authentication routes - let auth service handle it
app.use((req, res, next) => {
  if (req.originalUrl.startsWith("/api/v1/authentication")) {
    return next(); // Skip JSON parsing for auth routes
  }
  express.json()(req, res, next); // Parse JSON for other routes
});
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "API Gateway with Socket.IO is running",
    timestamp: new Date().toISOString(),
    services: {
      auth: "http://localhost:3001",
      user: "http://localhost:3002",
      project: "http://localhost:3003",
      task: "http://localhost:3004",
      company: "http://localhost:3005",
      leads: "http://localhost:3006",
      analytics: "http://localhost:3007",
      security: "http://localhost:3008",
      conversation: "http://localhost:3009",
      google: "http://localhost:3010",
    },
  });
});

// Serve static files from React build
app.use(express.static(FRONTEND_BUILD_PATH));

// Serve React app for all non-API routes (for client-side routing)
// This must come AFTER all API routes are defined

// Socket.IO connection handling
console.log(
  `🔌 [SOCKET] Socket.IO initialized with CORS for domain: ${REPLIT_DOMAIN}`,
);
console.log(`🔌 [SOCKET] Allowed origins:`, [
  "http://localhost:8004",
  "http://localhost:8005",
  "http://localhost:5000",
  `https://${REPLIT_DOMAIN}`,
  `https://${REPLIT_DOMAIN}:5000`,
  `https://${REPLIT_DOMAIN}:3100`,
]);

io.on("connection", (socket) => {
  console.log("🔌 [SOCKET] Client connected:", socket.id);
  console.log("🔌 [SOCKET] Client origin:", socket.handshake.headers.origin);
  console.log("🔌 [SOCKET] Client address:", socket.handshake.address);

  // Immediately emit connected event for successful connection
  socket.emit("connected", { success: true, socketId: socket.id });

  // Handle authentication
  socket.on("authenticate", (data) => {
    console.log("🔐 [SOCKET] Authentication request:", data);
    socket.emit("authenticated", { success: true, socketId: socket.id });
  });

  // Handle chat messages
  socket.on("send_message", (data) => {
    console.log("💬 [SOCKET] Message received:", data);
    io.emit("conversation:new_message", data);
  });

  // Handle user join
  socket.on("user_join", (data) => {
    console.log("👤 [SOCKET] User joined:", data);
    socket.broadcast.emit("user_joined", data);
    socket.broadcast.emit("user_status", {
      user_uuid: data.user_uuid,
      isOnline: true,
      timestamp: new Date(),
    });
  });

  // Handle user leave
  socket.on("user_leave", (data) => {
    console.log("👋 [SOCKET] User left:", data);
    socket.broadcast.emit("user_left", data);
    socket.broadcast.emit("user_status", {
      user_uuid: data.user_uuid,
      isOnline: false,
      timestamp: new Date(),
    });
  });

  // Handle disconnect
  socket.on("disconnect", (reason) => {
    console.log("❌ [SOCKET] Client disconnected:", socket.id, reason);
  });

  // Handle errors
  socket.on("error", (error) => {
    console.error("⚠️ [SOCKET] Error:", error);
  });
});

// Direct proxy function
function createDirectProxy(targetPort) {
  return (req, res) => {
    // Log ALL requests for debugging
    console.log(
      `🔄 [GATEWAY] Proxying ${req.method} ${req.originalUrl} to port ${targetPort}`,
    );
    console.log(`📦 [GATEWAY] Request body:`, req.body);
    console.log(`📋 [GATEWAY] Request headers:`, req.headers);

    const options = {
      hostname: "localhost",
      port: targetPort,
      path: req.originalUrl, // Keep the full original path
      method: req.method,
      headers: {
        ...req.headers, // Forward all headers including Content-Type for multipart
      },
    };

    // Remove host header to avoid conflicts
    delete options.headers.host;

    const proxyReq = http.request(options, (proxyRes) => {
      // Log ALL responses for debugging
      console.log(
        `✅ [GATEWAY] Response from port ${targetPort}: ${proxyRes.statusCode}`,
      );
      console.log(`📋 [GATEWAY] Response headers:`, proxyRes.headers);
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res);
    });

    // Add timeout to prevent hanging requests
    proxyReq.setTimeout(30000, () => {
      console.error(`❌ [GATEWAY] Request timeout for port ${targetPort}`);
      proxyReq.destroy();
      if (!res.headersSent) {
        res.status(504).json({
          success: false,
          error: {
            code: "GATEWAY_TIMEOUT",
            message: `Request to port ${targetPort} timed out`,
          },
        });
      }
    });

    proxyReq.on("error", (err) => {
      console.error(
        `❌ [GATEWAY] Proxy error for port ${targetPort}:`,
        err.message,
      );
      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          error: {
            code: "SERVICE_UNAVAILABLE",
            message: `Service on port ${targetPort} is currently unavailable`,
          },
        });
      }
    });

    // Handle different content types
    if (
      req.headers["content-type"] &&
      req.headers["content-type"].includes("multipart/form-data")
    ) {
      // Stream the request data directly for file uploads
      req.pipe(proxyReq);
    } else if (req.originalUrl.startsWith("/api/v1/authentication")) {
      // For authentication routes, stream the raw body directly
      console.log(`🔄 [GATEWAY] Streaming raw body for auth route`);
      req.pipe(proxyReq);
    } else {
      // For other JSON requests, use the already parsed body
      if (req.body && Object.keys(req.body).length > 0) {
        // Use already parsed body
        const body = JSON.stringify(req.body);
        // Update Content-Length header to match the stringified body
        options.headers["content-length"] = Buffer.byteLength(body);
        proxyReq.write(body);
        proxyReq.end();
      } else {
        // No body, just end the request
        proxyReq.end();
      }
    }
  };
}

// Authentication Service Routes
app.use("/api/v1/authentication", createDirectProxy(3001));

// User Service Routes
app.use("/api/v1/user", createDirectProxy(3002));

// Project Service Routes
app.use("/api/v1/project", createDirectProxy(3003));
app.use("/api/v1/projects", (req, res) => {
  // Rewrite /api/v1/projects/get-projects to /api/v1/project for the project service
  const originalUrl = req.originalUrl;
  req.originalUrl = originalUrl.replace(
    "/api/v1/projects/get-projects",
    "/api/v1/project",
  );
  createDirectProxy(3003)(req, res);
});
app.use("/api/v1/create-project", createDirectProxy(3003));

// Task Service Routes
app.use("/api/v1/task", createDirectProxy(3004));
app.use("/api/v1/tasks", createDirectProxy(3004)); // Add plural route for frontend compatibility

// Company Information Service Routes
app.use("/api/v1/companyInformation", createDirectProxy(3005));

// Branch Office Routes
app.use("/api/v1/branch", createDirectProxy(3005));

// Departments Routes
app.use("/api/v1/departments", createDirectProxy(3005));

// Roles Routes
app.use("/api/v1/roles", createDirectProxy(3005));

// Security Settings Routes
app.use("/api/v1/security", createDirectProxy(3008));

// Application Settings Routes
app.use("/api/v1/settings", createDirectProxy(3005));

// Leads Service Routes
app.use("/api/v1/lead", createDirectProxy(3006));

// Analytics Service Routes
app.use("/api/v1/analytics", createDirectProxy(3007));

// Conversation Service Routes
app.use("/api/v1/conversation", createDirectProxy(3009));

// Google Integration Service Routes
app.use("/api/v1/google", createDirectProxy(3010));

// Google Auth Routes (OAuth2 callbacks)
app.use("/api/v1/auth/google", createDirectProxy(3010));

// General/Other Routes (for backward compatibility)
app.use("/api/v1/general", createDirectProxy(3005)); // Using company service for general routes

// Catch-all: Serve React app for all non-API routes (client-side routing)
app.use((req, res, next) => {
  // If path doesn't start with /api, serve the React app
  if (!req.path.startsWith("/api")) {
    return res.sendFile(path.join(FRONTEND_BUILD_PATH, "index.html"));
  }
  next();
});

// Add port checking before starting server
const checkPort = require("net").createServer();

checkPort.once("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`❌ Port ${PORT} is already in use by another process`);
    console.error(`💡 Try: kill -9 $(lsof -t -i:3100)`);
    process.exit(1);
  }
});

checkPort.once("listening", () => {
  checkPort.close();
  // Now start the actual server
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 API Gateway with Socket.IO running on port ${PORT}`);
    console.log(`🌐 Gateway URL: http://0.0.0.0:${PORT}`);
    if (REPLIT_DOMAIN) {
      console.log(`🌍 External URL: https://${REPLIT_DOMAIN}`);
    }
    console.log(`🔌 Socket.IO enabled for real-time communication`);
    console.log(`📡 Proxying requests to microservices...`);
    console.log(`   Auth Service: http://localhost:3001`);
    console.log(`   User Service: http://localhost:3002`);
    console.log(`   Project Service: http://localhost:3003`);
    console.log(`   Task Service: http://localhost:3004`);
    console.log(`   Company Service: http://localhost:3005`);
    console.log(`   Leads Service: http://localhost:3006`);
    console.log(`   Analytics Service: http://localhost:3007`);
    console.log(`   Security Service: http://localhost:3008`);
    console.log(`   Conversation Service: http://localhost:3009`);
    console.log(`   Google Integration Service: http://localhost:3010`);
  });
});

checkPort.listen(PORT, "0.0.0.0");

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n🛑 Shutting down API Gateway...");
  server.close(() => {
    console.log("✅ Server closed");
    process.exit(0);
  });
});

process.on("SIGTERM", () => {
  console.log("\n🛑 Shutting down API Gateway...");
  server.close(() => {
    console.log("✅ Server closed");
    process.exit(0);
  });
});

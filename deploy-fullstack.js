#!/usr/bin/env node

// deploy-fullstack.js ======================>
const { spawn } = require("child_process");
const path = require("path");

console.log("🚀 Starting NOVE Full-Stack Platform for Production...");
console.log(
  "🎯 Frontend will serve on port 5000, Backend APIs accessible via proxy",
);

// Set environment variables for deployment
process.env.PORT = "5000";
process.env.NODE_ENV = "production";

// Backend services configuration
const backendServices = [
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
    args: ["-r", "dotenv/config", "working-project-server.js"],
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
    name: "API Gateway",
    port: "3000",
    cwd: path.join(__dirname, "ADDCOMP PM TOOL/Nove_Backend"),
    command: "node",
    args: ["simple-api-gateway-with-socket.js"],
    env: { PORT: "3000" },
  },
];

const processes = [];
let shutdownInitiated = false;

// Function to start backend services
const startBackendService = (service, index) => {
  if (shutdownInitiated) return;

  console.log(`🔄 Starting ${service.name} on port ${service.port}...`);

  const serviceEnv = {
    ...process.env,
    ...service.env,
  };

  const proc = spawn(service.command, service.args, {
    cwd: service.cwd,
    env: serviceEnv,
    stdio: "inherit",
  });

  proc.on("error", (err) => {
    console.error(`❌ Failed to start ${service.name}:`, err);
  });

  proc.on("exit", (code) => {
    if (!shutdownInitiated && code !== 0) {
      console.error(
        `❌ ${service.name} exited with code ${code}. Restarting...`,
      );
      setTimeout(() => startBackendService(service, index), 5000);
    }
  });

  processes.push({ name: service.name, process: proc, type: "backend" });
  return proc;
};

// Function to start frontend service
const startFrontendService = () => {
  console.log("🎨 Starting Frontend React App on port 5000...");

  const frontendEnv = {
    ...process.env,
    PORT: "5000",
  };

  const proc = spawn("npm", ["run", "start"], {
    cwd: path.join(__dirname, "ADDCOMP PM TOOL/Nove_Frontend"),
    env: frontendEnv,
    stdio: "inherit",
  });

  proc.on("error", (err) => {
    console.error("❌ Failed to start Frontend:", err);
  });

  proc.on("exit", (code) => {
    if (!shutdownInitiated) {
      if (code !== 0) {
        console.error(`❌ Frontend exited with code ${code}`);
      } else {
        console.log("✅ Frontend exited gracefully");
      }
    }
  });

  processes.push({ name: "Frontend", process: proc, type: "frontend" });

  console.log(`🌍 Frontend will be accessible on port 5000`);
  console.log(
    `🔗 External URL: https://${process.env.REPLIT_DOMAINS || "localhost:5000"}`,
  );
  console.log(`🔧 Backend services will be accessible via /api/v1 proxy`);

  return proc;
};

// Start all backend services first
console.log("🏗️  Starting backend services...");
backendServices.forEach((service, index) => {
  setTimeout(() => {
    startBackendService(service, index);
  }, index * 1000); // 1 second delay between services
});

// Start frontend after backend services have had time to start
setTimeout(
  () => {
    console.log("🎨 Starting frontend service...");
    startFrontendService();
  },
  (backendServices.length + 2) * 1000,
); // Start frontend after all backend services + 2 seconds

// Graceful shutdown
const shutdown = () => {
  shutdownInitiated = true;
  console.log("\n🛑 Shutting down all services...");

  processes.forEach(({ name, process }) => {
    console.log(`🛑 Stopping ${name}...`);
    try {
      process.kill("SIGTERM");
    } catch (err) {
      console.log(`⚠️  ${name} already stopped`);
    }
  });

  setTimeout(() => {
    // Force kill any remaining processes
    processes.forEach(({ name, process }) => {
      try {
        process.kill("SIGKILL");
      } catch (err) {
        // Process already dead
      }
    });
    console.log("✅ All services stopped");
    process.exit(0);
  }, 5000);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// Keep the process alive
process.stdin.resume();

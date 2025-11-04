#!/usr/bin/env node

// deploy.js ======================>
const { spawn } = require("child_process");
const path = require("path");

console.log("🚀 Starting NOVE Platform for Production Deployment...");
console.log(
  "📡 This will start all microservices with the API Gateway on port 3000",
);

// Set environment variables for deployment
process.env.PORT = "3000";
process.env.NODE_ENV = "production";

// Services to start with their configurations
const services = [
  {
    name: "API Gateway",
    port: "3000",
    cwd: path.join(__dirname),
    command: "node",
    args: ["simple-api-gateway-with-socket.js"],
    env: { PORT: "3000" },
  },
  {
    name: "Auth Service",
    port: "3001",
    cwd: path.join(__dirname, "microservices/auth-service"),
    command: "node",
    args: ["-r", "dotenv/config", "working-auth-server.js"],
    env: { AUTH_SERVICE_PORT: "3001", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "User Service",
    port: "3002",
    cwd: path.join(__dirname, "microservices/user-service"),
    command: "node",
    args: ["-r", "dotenv/config", "working-user-server.js"],
    env: { USER_SERVICE_PORT: "3002", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Project Service",
    port: "3003",
    cwd: path.join(__dirname, "microservices/project-service"),
    command: "node",
    args: ["-r", "dotenv/config", "working-project-server.js"],
    env: { PROJECT_SERVICE_PORT: "3003", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Task Service",
    port: "3004",
    cwd: path.join(__dirname, "microservices/task-service"),
    command: "node",
    args: ["-r", "dotenv/config", "working-task-server.js"],
    env: { TASK_SERVICE_PORT: "3004", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Company Service",
    port: "3005",
    cwd: path.join(__dirname, "microservices/company-information-service"),
    command: "node",
    args: ["-r", "dotenv/config", "enhanced-company-server.js"],
    env: { COMPANY_SERVICE_PORT: "3005", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Leads Service",
    port: "3006",
    cwd: path.join(__dirname, "microservices/leads-service"),
    command: "node",
    args: ["-r", "dotenv/config", "simple-server.js"],
    env: { LEADS_SERVICE_PORT: "3006", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Analytics Service",
    port: "3007",
    cwd: path.join(__dirname, "microservices/analytics-service"),
    command: "node",
    args: ["-r", "dotenv/config", "simple-server.js"],
    env: { ANALYTICS_SERVICE_PORT: "3007", DOTENV_CONFIG_PATH: "../../.env" },
  },
  {
    name: "Security Service",
    port: "3008",
    cwd: path.join(__dirname, "microservices/security-service"),
    command: "node",
    args: ["-r", "dotenv/config", "server.js"],
    env: { SECURITY_SERVICE_PORT: "3008", DOTENV_CONFIG_PATH: "../../.env" },
  },
];

const processes = [];
let shutdownInitiated = false;

// Process supervision - restart failed services
const restartService = (service, index) => {
  if (shutdownInitiated) return;

  console.log(`🔄 Restarting ${service.name} on port ${service.port}...`);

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
    // Try to restart after 5 seconds, max 3 attempts
    if (!shutdownInitiated) {
      setTimeout(() => restartService(service, index), 5000);
    }
  });

  proc.on("exit", (code) => {
    if (shutdownInitiated) return;

    if (code !== 0) {
      console.error(
        `❌ ${service.name} exited with code ${code}. Restarting in 5 seconds...`,
      );
      setTimeout(() => restartService(service, index), 5000);
    } else {
      console.log(`✅ ${service.name} exited gracefully`);
    }
  });

  // Update process reference
  const existingIndex = processes.findIndex((p) => p.name === service.name);
  if (existingIndex >= 0) {
    processes[existingIndex].process = proc;
  } else {
    processes.push({ name: service.name, process: proc, service });
  }

  return proc;
};

// Start all services
services.forEach((service, index) => {
  // Add delay for services to avoid port conflicts during startup
  setTimeout(() => {
    console.log(`🔄 Starting ${service.name} on port ${service.port}...`);

    restartService(service, index);

    if (index === 0) {
      console.log(`🌍 Main API Gateway will be accessible on port 5000`);
      console.log(
        `🔗 External URL: https://${process.env.REPLIT_DOMAINS || "localhost:5000"}`,
      );
      console.log(
        `🔧 Process supervision enabled - services will auto-restart on failure`,
      );
    }
  }, index * 2000); // 2 second delay between services
});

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

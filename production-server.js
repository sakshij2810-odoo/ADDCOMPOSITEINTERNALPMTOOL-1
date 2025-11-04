#!/usr/bin/env node

const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');
const { spawn } = require('child_process');

console.log('🚀 Starting NOVE Full-Stack Platform for Production...');

process.env.NODE_ENV = 'production';

const processes = [];
let shutdownInitiated = false;

// Start Frontend Server FIRST (port 5000 must open immediately for Replit)
const app = express();
const PORT = 5000;

// CRITICAL: Middleware order matters!

// 0. Request logging for debugging
app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.originalUrl} - Path: ${req.path}`);
  next();
});

// 1. API Proxy FIRST - intercepts /api/v1/* before anything else
app.use('/api/v1', createProxyMiddleware({
  target: 'http://localhost:3000',
  changeOrigin: true,
  secure: false,
  logLevel: 'debug',
  onProxyReq: (proxyReq, req, res) => {
    console.log(`🔄 Proxying: ${req.method} ${req.originalUrl} to backend`);
  },
  onError: (err, req, res) => {
    console.error('❌ Proxy error:', err.message);
    if (!res.headersSent) {
      res.status(503).json({
        success: false,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Backend service is starting up, please try again in a moment'
        }
      });
    }
  }
}));

// 2. Socket.IO Proxy
app.use('/socket.io', createProxyMiddleware({
  target: 'http://localhost:3000',
  changeOrigin: true,
  secure: false,
  ws: true,
  logLevel: 'error'
}));

// 3. Serve static files from the built frontend
const frontendDistPath = path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Frontend/dist');
app.use(express.static(frontendDistPath));

// 4. SPA fallback - THIS MUST BE LAST - serves index.html for all unmatched routes
// IMPORTANT: Use originalUrl to properly detect API routes
app.use((req, res, next) => {
  console.log(`🔍 SPA Fallback Check: ${req.method} ${req.originalUrl}`);
  
  // Don't serve HTML for API or socket routes - use originalUrl for accurate path checking
  if (req.originalUrl.startsWith('/api/') || req.originalUrl.startsWith('/socket.io/')) {
    console.log(`🚫 Blocking HTML for API route: ${req.originalUrl}`);
    // Return 503 for API routes when backend isn't ready
    return res.status(503).json({
      success: false,
      error: {
        code: 'BACKEND_UNAVAILABLE',
        message: 'Backend service is starting up or unavailable. Please try again in a moment.',
        timestamp: new Date().toISOString()
      }
    });
  }
  
  console.log(`🌐 Serving SPA for: ${req.originalUrl}`);
  // Serve index.html for all other routes (SPA routing)
  res.sendFile(path.join(frontendDistPath, 'index.html'));
});

// Start the frontend server immediately
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Frontend server running on port ${PORT}`);
  console.log(`🌍 External URL: https://${process.env.REPLIT_DEV_DOMAIN || 'localhost:5000'}`);
  console.log(`🔧 Backend services will be accessible via /api/v1 proxy`);
  
  // Now start backend services in the background
  startBackendServicesAsync();
});

// Backend services configuration
const backendServices = [
  {
    name: 'API Gateway',
    port: '3000',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend'),
    command: 'node',
    args: ['simple-api-gateway-with-socket.js'],
    env: { PORT: '3000' }
  },
  {
    name: 'Auth Service',
    port: '3001',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend/microservices/auth-service'),
    command: 'node',
    args: ['-r', 'dotenv/config', 'working-auth-server.js'],
    env: { AUTH_SERVICE_PORT: '3001', DOTENV_CONFIG_PATH: '../../.env' }
  },
  {
    name: 'User Service',
    port: '3002',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend/microservices/user-service'),
    command: 'node',
    args: ['-r', 'dotenv/config', 'working-user-server.js'],
    env: { USER_SERVICE_PORT: '3002', DOTENV_CONFIG_PATH: '../../.env' }
  },
  {
    name: 'Project Service',
    port: '3003',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend/microservices/project-service'),
    command: 'node',
    args: ['-r', 'dotenv/config', 'project-api-server.js'],
    env: { PROJECT_SERVICE_PORT: '3003', DOTENV_CONFIG_PATH: '../../.env' }
  },
  {
    name: 'Task Service',
    port: '3004',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend/microservices/task-service'),
    command: 'node',
    args: ['-r', 'dotenv/config', 'working-task-server.js'],
    env: { TASK_SERVICE_PORT: '3004', DOTENV_CONFIG_PATH: '../../.env' }
  },
  {
    name: 'Company Service',
    port: '3005',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend/microservices/company-information-service'),
    command: 'node',
    args: ['-r', 'dotenv/config', 'enhanced-company-server.js'],
    env: { COMPANY_SERVICE_PORT: '3005', DOTENV_CONFIG_PATH: '../../.env' }
  },
  {
    name: 'Leads Service',
    port: '3006',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend/microservices/leads-service'),
    command: 'node',
    args: ['-r', 'dotenv/config', 'simple-server.js'],
    env: { LEADS_SERVICE_PORT: '3006', DOTENV_CONFIG_PATH: '../../.env' }
  },
  {
    name: 'Analytics Service',
    port: '3007',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend/microservices/analytics-service'),
    command: 'node',
    args: ['-r', 'dotenv/config', 'simple-server.js'],
    env: { ANALYTICS_SERVICE_PORT: '3007', DOTENV_CONFIG_PATH: '../../.env' }
  },
  {
    name: 'Security Service',
    port: '3008',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend/microservices/security-service'),
    command: 'node',
    args: ['-r', 'dotenv/config', 'server.js'],
    env: { SECURITY_SERVICE_PORT: '3008', DOTENV_CONFIG_PATH: '../../.env' }
  },
  {
    name: 'Conversation Service',
    port: '3009',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend/microservices/conversation-service'),
    command: 'node',
    args: ['-r', 'dotenv/config', 'server.js'],
    env: { PORT: '3009', DOTENV_CONFIG_PATH: '../../.env' }
  }
];

function startBackendServicesAsync() {
  console.log('🏗️  Starting backend services in the background...');
  
  backendServices.forEach((service, index) => {
    // Stagger service starts to avoid port conflicts
    setTimeout(() => {
      startBackendService(service);
    }, index * 2000);
  });
}

function startBackendService(service) {
  if (shutdownInitiated) return;
  
  console.log(`🔄 Starting ${service.name} on port ${service.port}...`);
  
  const serviceEnv = {
    ...process.env,
    ...service.env
  };
  
  const proc = spawn(service.command, service.args, {
    cwd: service.cwd,
    env: serviceEnv,
    stdio: 'inherit'
  });
  
  proc.on('error', (err) => {
    console.error(`❌ Failed to start ${service.name}:`, err.message);
  });
  
  proc.on('exit', (code) => {
    if (!shutdownInitiated && code !== 0) {
      console.error(`❌ ${service.name} exited with code ${code}. Restarting in 10s...`);
      setTimeout(() => startBackendService(service), 10000);
    }
  });
  
  processes.push({ name: service.name, process: proc });
}

const shutdown = () => {
  shutdownInitiated = true;
  console.log('\n🛑 Shutting down all services...');
  
  // Close the frontend server
  server.close();
  
  // Kill all backend processes
  processes.forEach(({ name, process }) => {
    console.log(`🛑 Stopping ${name}...`);
    try {
      process.kill('SIGTERM');
    } catch (err) {
      // Already stopped
    }
  });
  
  setTimeout(() => {
    processes.forEach(({ name, process }) => {
      try {
        process.kill('SIGKILL');
      } catch (err) {
        // Already dead
      }
    });
    console.log('✅ All services stopped');
    process.exit(0);
  }, 5000);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

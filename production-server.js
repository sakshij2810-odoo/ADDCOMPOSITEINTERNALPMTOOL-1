#!/usr/bin/env node

const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');
const { spawn } = require('child_process');

console.log('🚀 Starting NOVE Full-Stack Platform for Production...');

process.env.NODE_ENV = 'production';

const backendServices = [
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
  },
  {
    name: 'API Gateway',
    port: '3000',
    cwd: path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Backend'),
    command: 'node',
    args: ['simple-api-gateway-with-socket.js'],
    env: { PORT: '3000' }
  }
];

const processes = [];
let shutdownInitiated = false;
let backendReady = false;

const startBackendService = (service, index) => {
  return new Promise((resolve) => {
    if (shutdownInitiated) return resolve();

    console.log(`🔄 Starting ${service.name} on port ${service.port}...`);

    const serviceEnv = {
      ...process.env,
      ...service.env
    };

    const proc = spawn(service.command, service.args, {
      cwd: service.cwd,
      env: serviceEnv,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    proc.stdout.on('data', (data) => {
      console.log(`[${service.name}] ${data.toString().trim()}`);
    });

    proc.stderr.on('data', (data) => {
      console.error(`[${service.name}] ERROR: ${data.toString().trim()}`);
    });

    proc.on('error', (err) => {
      console.error(`❌ Failed to start ${service.name}:`, err);
    });

    proc.on('exit', (code) => {
      if (!shutdownInitiated && code !== 0) {
        console.error(`❌ ${service.name} exited with code ${code}. Restarting in 5s...`);
        setTimeout(() => startBackendService(service, index), 5000);
      }
    });

    processes.push({ name: service.name, process: proc, type: 'backend' });

    // Give service time to start
    setTimeout(() => {
      console.log(`✅ ${service.name} started`);
      resolve();
    }, 2000);
  });
};

const startAllBackendServices = async () => {
  console.log('🏗️  Starting all backend services...');
  
  for (let i = 0; i < backendServices.length; i++) {
    await startBackendService(backendServices[i], i);
  }
  
  console.log('✅ All backend services started');
  backendReady = true;
};

const startFrontendServer = () => {
  const app = express();
  const PORT = 5000;

  // API Proxy to API Gateway
  app.use('/api/v1', createProxyMiddleware({
    target: 'http://localhost:3000',
    changeOrigin: true,
    secure: false,
    logLevel: 'debug',
    onError: (err, req, res) => {
      console.error('❌ Proxy error:', err.message);
      res.status(503).json({
        success: false,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: `Service on port ${err.port || '3000'} is currently unavailable`
        }
      });
    },
    onProxyReq: (proxyReq, req, res) => {
      console.log(`🔀 Proxying: ${req.method} ${req.url} -> http://localhost:3000${req.url}`);
    }
  }));

  // Socket.IO Proxy
  app.use('/socket.io', createProxyMiddleware({
    target: 'http://localhost:3000',
    changeOrigin: true,
    secure: false,
    ws: true,
    logLevel: 'debug'
  }));

  // Serve static files from the built frontend
  const frontendDistPath = path.join(__dirname, 'ADDCOMP PM TOOL/Nove_Frontend/dist');
  app.use(express.static(frontendDistPath));

  // SPA fallback - serve index.html for all other routes
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🎨 Frontend server running on port ${PORT}`);
    console.log(`🌍 External URL: https://${process.env.REPLIT_DEV_DOMAIN || 'localhost:5000'}`);
    console.log(`🔧 Backend services accessible via /api/v1 proxy`);
    console.log('✅ NOVE Platform is ready!');
  });
};

const shutdown = () => {
  shutdownInitiated = true;
  console.log('\n🛑 Shutting down all services...');

  processes.forEach(({ name, process }) => {
    console.log(`🛑 Stopping ${name}...`);
    try {
      process.kill('SIGTERM');
    } catch (err) {
      console.log(`⚠️  ${name} already stopped`);
    }
  });

  setTimeout(() => {
    processes.forEach(({ name, process }) => {
      try {
        process.kill('SIGKILL');
      } catch (err) {
        // Process already dead
      }
    });
    console.log('✅ All services stopped');
    process.exit(0);
  }, 5000);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Start everything
(async () => {
  try {
    await startAllBackendServices();
    startFrontendServer();
  } catch (err) {
    console.error('❌ Failed to start platform:', err);
    process.exit(1);
  }
})();

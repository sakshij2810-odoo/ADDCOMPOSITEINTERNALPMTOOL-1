import path from 'path';
import checker from 'vite-plugin-checker';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

// ----------------------------------------------------------------------

const PORT = 5000;

export default defineConfig({
  plugins: [
    react(),
    // checker({
    //   typescript: true,
    //   eslint: {
    //     lintCommand: 'eslint "./src/**/*.{js,jsx,ts,tsx}"',
    //     dev: { logLevel: ['error'] },
    //   },
    //   overlay: {
    //     position: 'tl',
    //     initialIsOpen: false,
    //   },
    // }),
  ],
  optimizeDeps: {
    include: ['@tinymce/tinymce-react', 'juice'],
    esbuildOptions: {
      target: 'esnext',
    },
  },
  resolve: {
    alias: [
      {
        find: /^~(.+)/,
        replacement: path.join(process.cwd(), 'node_modules/$1'),
      },
      {
        find: /^src(.+)/,
        replacement: path.join(process.cwd(), 'src/$1'),
      },
    ],
  },
  server: {
    port: PORT,
    host: '0.0.0.0',
    hmr: {
      clientPort: 443, // Required for HMR over HTTPS on Replit
    },
    allowedHosts: [
      process.env.REPLIT_DEV_DOMAIN, // Allow Replit's dynamic hostname
      '.replit.dev', // Allow Replit dev domains
      '.pike.replit.dev', // Allow Pike domains (newer Replit infrastructure)
      'localhost', // Allow localhost for local development
    ].filter(Boolean), // Filter out any undefined values
    watch: {
      usePolling: true, // Use polling instead of file watchers to avoid system limit issues
      interval: 1000, // Poll every second
    },
    proxy: {
      // Proxy all API calls to our local API Gateway
      '/api/v1': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
      // Proxy socket.io connections to backend
      '/socket.io': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
        ws: true,
      },
    },
  },
  preview: { 
    port: PORT, 
    host: '0.0.0.0',
    allowedHosts: [
      'addcompositeinternalpmtool-1-sakshijadhav26.replit.app', // Published production domain
      process.env.REPLIT_DEV_DOMAIN, // Replit dev domain
      '.replit.dev', // Allow Replit dev domains
      '.replit.app', // Allow all Replit app domains
      'localhost', // Allow localhost
    ].filter(Boolean),
    proxy: {
      // Proxy all API calls to our local API Gateway
      '/api/v1': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
      // Proxy socket.io connections to backend
      '/socket.io': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
        ws: true,
      },
    },
  },
});

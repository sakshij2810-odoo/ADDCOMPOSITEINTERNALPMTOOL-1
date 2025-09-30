import { main_app_routes, paths } from 'src/routes/paths';

import packageJson from '../package.json';

// ----------------------------------------------------------------------

export type ConfigValue = {
  appName: string;
  appVersion: string;
  serverUrl: string;
  serverChatUrl: string;
  serverBaseUrl: string;
  calendlyBaseUrl: string;
  calendlyAuthToken: string;
  calendlyEventType: string;
  assetsDir: string;
  auth: {
    method: 'jwt';
    skip: boolean;
    redirectPath: string;
  };
  mapboxApiKey: string;
  googleLocationApiKey: string;
};

// ----------------------------------------------------------------------

// Helper function to get the proper server URL
const getServerUrl = () => {
  // In production/Replit environment, use the Replit domain
  if (import.meta.env.VITE_SERVER_BASE_URL) {
    return import.meta.env.VITE_SERVER_BASE_URL;
  }
  
  // Use window.location to get the current domain dynamically
  // This ensures frontend and backend use the SAME URL in both dev and production
  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    const port = window.location.port;
    
    // Use the same domain and port as the frontend
    // In production (.replit.app), both are served from the same domain without port
    // In development, both use the same port (5000)
    if (port && hostname === 'localhost') {
      return `${protocol}//${hostname}:${port}`;
    }
    return `${protocol}//${hostname}`;
  }
  
  // Fallback for localhost (development only) - backend is on port 5000
  return 'http://localhost:5000';
};

export const CONFIG: ConfigValue = {
  appName: 'Addcomposites oy',
  appVersion: packageJson.version,
  serverUrl: import.meta.env.VITE_SERVER_URL ?? '',
  serverChatUrl: import.meta.env.VITE_SERVER_CHAT_URL || getServerUrl(),
  serverBaseUrl: import.meta.env.VITE_SERVER_BASE_URL || getServerUrl(),
  calendlyBaseUrl: import.meta.env.VITE_CALENDLY_SERVER_BASE_URL ?? '',
  calendlyAuthToken: import.meta.env.VITE_CALENDLY_AUTH_TOKEN ?? '',
  calendlyEventType: import.meta.env.VITE_CALENDLY_EVENT_TYPE ?? '',
  assetsDir: import.meta.env.VITE_ASSETS_DIR ?? '',
  googleLocationApiKey: import.meta.env.VITE_REACT_APP_GOOGLE_MAP_API_KEY ?? '',
  /**
   * Auth
   * @method jwt | amplify | firebase | supabase | auth0
   */
  auth: {
    method: 'jwt',
    skip: false,
    redirectPath: main_app_routes.root,
  },
  /**
   * Mapbox
   */
  mapboxApiKey: import.meta.env.VITE_MAPBOX_API_KEY ?? '',
};

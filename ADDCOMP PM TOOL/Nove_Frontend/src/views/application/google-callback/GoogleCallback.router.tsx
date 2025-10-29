import { lazy } from 'react';

const GoogleOAuthCallback = lazy(() => import('./GoogleOAuthCallback'));

export const googleCallbackRoutes = [
  {
    path: '/auth/google/callback',
    element: <GoogleOAuthCallback />,
  },
];

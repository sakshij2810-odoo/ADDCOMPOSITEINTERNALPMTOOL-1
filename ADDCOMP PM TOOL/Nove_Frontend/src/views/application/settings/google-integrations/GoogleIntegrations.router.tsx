import { lazy } from 'react';

const GoogleIntegrationsSettings = lazy(() => import('./GoogleIntegrationsSettings'));

export const googleIntegrationsRoutes = [
  {
    path: '/settings/google-integrations',
    element: <GoogleIntegrationsSettings />,
  },
];

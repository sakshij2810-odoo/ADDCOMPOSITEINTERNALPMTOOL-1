import { lazy, Suspense } from 'react';
import { RouteObject } from 'react-router-dom';
import { LoadingScreen } from 'src/components/loading-screen';

const OdooConnectorView = lazy(() => import('./OdooConnectorView'));

export const odooConnectorRoutes: RouteObject[] = [
  {
    path: 'management/odoo-connector',
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <OdooConnectorView />
      </Suspense>
    ),
  },
];

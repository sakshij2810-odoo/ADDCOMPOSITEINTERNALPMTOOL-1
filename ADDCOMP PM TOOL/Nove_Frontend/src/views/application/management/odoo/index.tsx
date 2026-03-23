import { lazy, Suspense } from 'react';
import { LoadingScreen } from 'src/components/loading-screen';

const OdooConnectorView = lazy(() => import('./OdooConnectorView'));

export const odooConnectorRoutes = [
  {
    path: 'management/odoo-connector',
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <OdooConnectorView />
      </Suspense>
    ),
  },
];

export { OdooConnectorView };

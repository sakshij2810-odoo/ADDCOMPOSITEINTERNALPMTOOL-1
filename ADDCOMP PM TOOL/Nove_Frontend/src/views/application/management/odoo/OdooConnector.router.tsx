import { lazy, Suspense } from 'react';
import { RouteObject } from 'react-router-dom';
import { LoadingScreen } from 'src/components/loading-screen';
import { main_app_routes } from 'src/routes/paths';

const OdooConnectorView = lazy(() => import('./OdooConnectorView'));

export const odooConnectorRoutes: RouteObject[] = [
  {
    path: main_app_routes.app.management.odooConnector,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <OdooConnectorView />
      </Suspense>
    ),
  },
];

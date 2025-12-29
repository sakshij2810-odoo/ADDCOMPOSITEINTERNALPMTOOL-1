import { lazy, Suspense } from 'react';
import { LoadingScreen } from 'src/components/loading-screen';

const ClientsListView = lazy(() => import('./ClientsListView'));
const ClientDetailView = lazy(() => import('./ClientDetailView'));

export const clientManagementRoutes = [
  {
    path: 'clients',
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ClientsListView />
      </Suspense>
    ),
  },
  {
    path: 'clients/:clientUuid',
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ClientDetailView />
      </Suspense>
    ),
  },
];

export { ClientsListView, ClientDetailView };

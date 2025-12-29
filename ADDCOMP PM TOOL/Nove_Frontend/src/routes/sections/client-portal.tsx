import { lazy, Suspense } from 'react';
import { LoadingScreen } from 'src/components/loading-screen';

const LandingPage = lazy(() => import('src/pages/client-portal/LandingPage'));
const LoginPage = lazy(() => import('src/pages/client-portal/LoginPage'));
const DashboardPage = lazy(() => import('src/pages/client-portal/DashboardPage'));
const GanttListPage = lazy(() => import('src/pages/client-portal/GanttListPage'));
const GanttViewPage = lazy(() => import('src/pages/client-portal/GanttViewPage'));

export const clientPortalRoutes = [
  {
    path: 'portal',
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <LandingPage />
      </Suspense>
    ),
  },
  {
    path: 'client-portal',
    children: [
      {
        path: 'login',
        element: (
          <Suspense fallback={<LoadingScreen />}>
            <LoginPage />
          </Suspense>
        ),
      },
      {
        path: 'dashboard',
        element: (
          <Suspense fallback={<LoadingScreen />}>
            <DashboardPage />
          </Suspense>
        ),
      },
      {
        path: 'gantt',
        element: (
          <Suspense fallback={<LoadingScreen />}>
            <GanttListPage />
          </Suspense>
        ),
      },
      {
        path: 'gantt/:shareUuid',
        element: (
          <Suspense fallback={<LoadingScreen />}>
            <GanttViewPage />
          </Suspense>
        ),
      },
    ],
  },
];

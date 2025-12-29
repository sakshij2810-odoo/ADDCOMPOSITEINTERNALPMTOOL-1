import { lazy, Suspense } from 'react';
import { Navigate, Outlet, useRoutes } from 'react-router-dom';

import { CONFIG } from 'src/config-global';

import { authRoutes } from './auth';
import { DashboardLayout } from 'src/layouts/dashboard';
import { AuthGuard } from 'src/auth/guard';
import { LoadingScreen } from 'src/components/loading-screen';
import { configurationRoutes } from 'src/views/application/configuration';
import { managementRoutes } from 'src/views/application/management';
import { componentsRoute } from 'src/views/components/AppComponents.router';
import { filemanagerRoute } from 'src/views/application/file-manager/FileManager.router';
import { settingsRoutes } from 'src/views/application/settings';
import { dataManagementRoutes } from 'src/views/application/data-management';
import { publicNavRoutes } from './public-routes';
import { chatsRoutes } from 'src/views/application/chats';

import { main_app_routes } from '../paths';

import { openProjectRoutes } from 'src/views/application/openProject';
import { googleCallbackRoutes } from 'src/views/application/google-callback/GoogleCallback.router';
import { googleLoginCallbackRoutes } from 'src/views/application/google-login-callback';
import { clientPortalRoutes } from './client-portal';

// Dashboard Management Pages
const CombineDashboardPage = lazy(() => import('src/pages/dashboard/combine-dashboard'));
const ProjectDashboardPage = lazy(() => import('src/pages/dashboard/project-dashboard'));
const WorkpackageDashboardPage = lazy(() => import('src/pages/dashboard/workpackage-dashboard'));

// Google Services Pages
const GoogleChatIframePage = lazy(() => import('src/views/application/google-services/GoogleChatIframeView'));
const GoogleCalendarIframePage = lazy(() => import('src/views/application/google-services/GoogleCalendarIframeView'));

// ----------------------------------------------------------------------

const IndexPage = lazy(() => import('src/pages/dashboard'));
// const HomePage = lazy(() => import('src/pages/home'));
const Page500 = lazy(() => import('src/pages/error/500'));
const Page403 = lazy(() => import('src/pages/error/403'));
const Page404 = lazy(() => import('src/pages/error/404'));

const appLayoutContent = (
  <DashboardLayout>
    <Suspense fallback={<LoadingScreen />}>
      <Outlet />
    </Suspense>
  </DashboardLayout>
);

console.log('CONFIG.auth.skip ==>', CONFIG.auth.skip);
export function Router() {
  const routes = useRoutes([
    {
      path: '/',
      element: CONFIG.auth.skip ? (
        <>{appLayoutContent}</>
      ) : (
        <AuthGuard>{appLayoutContent}</AuthGuard>
      ),
      children: [
        { element: <IndexPage />, index: true },
        { path: main_app_routes.app.dashboard.root, element: <IndexPage /> },
        // Dashboard Management routes - must come BEFORE openProjectRoutes to avoid dynamic route conflicts
        {
          path: main_app_routes.app.dashboardManagement.main,
          element: (
            <Suspense fallback={<LoadingScreen />}>
              <CombineDashboardPage />
            </Suspense>
          ),
        },
        {
          path: main_app_routes.app.dashboardManagement.project,
          element: (
            <Suspense fallback={<LoadingScreen />}>
              <ProjectDashboardPage />
            </Suspense>
          ),
        },
        {
          path: main_app_routes.app.dashboardManagement.workpackage,
          element: (
            <Suspense fallback={<LoadingScreen />}>
              <WorkpackageDashboardPage />
            </Suspense>
          ),
        },
        // Google Services routes
        {
          path: 'google',
          children: [
            {
              path: 'chat',
              element: (
                <Suspense fallback={<LoadingScreen />}>
                  <GoogleChatIframePage />
                </Suspense>
              ),
            },
            {
              path: 'calendar',
              element: (
                <Suspense fallback={<LoadingScreen />}>
                  <GoogleCalendarIframePage />
                </Suspense>
              ),
            },
          ],
        },
      ]
        .concat(configurationRoutes)
        .concat(managementRoutes)
        .concat(componentsRoute)
        .concat(filemanagerRoute)
        .concat(settingsRoutes)
        .concat(dataManagementRoutes)
        .concat(chatsRoutes)
        .concat(openProjectRoutes),
    },

    // Auth
    ...authRoutes,

    // Google OAuth Callback (accessible without auth)
    ...googleCallbackRoutes,

    // Google OAuth Login Callback (accessible without auth)
    ...googleLoginCallbackRoutes,

    // Client Portal (public, no auth required)
    ...clientPortalRoutes,

    // Public
    ...publicNavRoutes,

    // No match
    { path: main_app_routes.errors.error500, element: <Page500 /> },
    { path: main_app_routes.errors.error404, element: <Page404 /> },
    { path: main_app_routes.errors.error403, element: <Page403 /> },
    { path: '*', element: <Navigate to={main_app_routes.errors.error404} replace /> },
  ]);

  console.log('🔄 [ROUTER] Current routes configuration');
  return routes;
}

import { lazy, Suspense } from 'react';
import { LoadingScreen } from 'src/components/loading-screen';

const GoogleLoginCallback = lazy(() =>
  import('./GoogleLoginCallback').then((module) => ({
    default: module.GoogleLoginCallback,
  }))
);

export const googleLoginCallbackRoutes = [
  {
    path: '/auth/google/login-callback',
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <GoogleLoginCallback />
      </Suspense>
    ),
  },
];

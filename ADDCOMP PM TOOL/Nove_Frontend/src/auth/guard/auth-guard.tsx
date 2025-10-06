import { useEffect } from 'react';
import { paths } from 'src/routes/paths';
import { useRouter, usePathname, useSearchParams } from 'src/routes/hooks';
import { CONFIG } from 'src/config-global';
import { SplashScreen } from 'src/components/loading-screen';
import { useAuthContext } from '../hooks';

type Props = {
  children: React.ReactNode;
};

export function AuthGuard({ children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const authContext = useAuthContext();

  // Use the actual property names from your context
  const isAuthenticated = authContext.authenticated;
  const isLoading = authContext.loading;

  console.log('🔐 [AUTH-GUARD] Auth context:', {
    isAuthenticated,
    isLoading,
    fullContext: authContext,
  });

  useEffect(() => {
    if (isLoading) {
      console.log('🔐 [AUTH-GUARD] Still loading...');
      return;
    }

    if (!isAuthenticated) {
      console.log('🔐 [AUTH-GUARD] Not authenticated, redirecting to login');

      const { method } = CONFIG.auth;
      const signInPath = {
        jwt: paths.auth.jwt.signIn,
        auth0: paths.auth.auth0.signIn,
        amplify: paths.auth.amplify.signIn,
        firebase: paths.auth.firebase.signIn,
        supabase: paths.auth.supabase.signIn,
      }[method];

      const returnTo = searchParams.toString()
        ? `${pathname}?${searchParams.toString()}`
        : pathname;

      const href = `${signInPath}?returnTo=${encodeURIComponent(returnTo)}`;
      console.log('🔐 [AUTH-GUARD] Redirecting to:', href);

      router.replace(href);
    }
  }, [isAuthenticated, isLoading, router, pathname, searchParams]);

  // If still loading, show splash screen
  if (isLoading) {
    console.log('🔐 [AUTH-GUARD] Loading, showing splash screen');
    return <SplashScreen />;
  }

  // If not authenticated but loading is false, we're in a redirect state
  if (!isAuthenticated) {
    console.log(
      '🔐 [AUTH-GUARD] Not authenticated but loading complete, showing splash screen during redirect'
    );
    return <SplashScreen />;
  }

  console.log('🔐 [AUTH-GUARD] User authenticated, rendering children');
  return <>{children}</>;
}

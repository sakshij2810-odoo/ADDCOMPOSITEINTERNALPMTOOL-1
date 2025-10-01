import { useState, useEffect, useCallback } from 'react';

import { paths } from 'src/routes/paths';
import { useRouter, usePathname, useSearchParams } from 'src/routes/hooks';

import { CONFIG } from 'src/config-global';

import { SplashScreen } from 'src/components/loading-screen';

import { useAuthContext } from '../hooks';

// ----------------------------------------------------------------------

type Props = {
  children: React.ReactNode;
};

export function AuthGuard({ children }: Props) {
  const router = useRouter();

  const pathname = usePathname();

  const searchParams = useSearchParams();

  const { authenticated, loading } = useAuthContext();

  const [isChecking, setIsChecking] = useState<boolean>(true);

  // const createQueryString = useCallback((name: string, value: string) => {

  //   const params = new URLSearchParams(searchParams.toString());
  //   console.log("createQueryString params 1 ====>", {
  //     name, value,
  //     params: params.toString(),
  //   })
  //   params.set(name, value);
  //   console.log("createQueryString params 2 ====>", params.toString())
  //   return params.toString();
  // }, [searchParams]);

  const createQueryString = useCallback((name: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());

    // Collect all query parameters except 'returnTo'
    const childParams = new URLSearchParams();
    params.forEach((val, key) => {
      if (key !== name) { // skip 'returnTo' itself
        childParams.append(key, val);
      }
    });

    // Build the new returnTo value
    let returnToValue = value;
    const childParamsString = childParams.toString();
    if (childParamsString) {
      returnToValue += `?${childParamsString}`;
    }
    // Clear original params and only set 'returnTo'
    const finalParams = new URLSearchParams();
    finalParams.set(name, returnToValue);

    return finalParams.toString();
  }, [searchParams]);


  const checkPermissions = async (): Promise<void> => {
    console.log('🛡️ [AUTH GUARD] checkPermissions called', {
      loading,
      authenticated,
      isChecking,
      pathname,
    });

    if (loading) {
      console.log('🛡️ [AUTH GUARD] Still loading, waiting...');
      return;
    }

    if (!authenticated) {
      console.log('🛡️ [AUTH GUARD] User not authenticated, redirecting to sign-in');
      const { method } = CONFIG.auth;

      const signInPath = {
        jwt: paths.auth.jwt.signIn,
        auth0: paths.auth.auth0.signIn,
        amplify: paths.auth.amplify.signIn,
        firebase: paths.auth.firebase.signIn,
        supabase: paths.auth.supabase.signIn,
      }[method];

      const href = `${signInPath}?${createQueryString('returnTo', pathname)}`;
      console.log('🛡️ [AUTH GUARD] Redirecting to:', href);

      router.replace(href);
      return;
    }

    console.log('🛡️ [AUTH GUARD] User authenticated, setting isChecking to false');
    setIsChecking(false);
  };

  useEffect(() => {
    checkPermissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, loading]);

  console.log('🛡️ [AUTH GUARD] Render decision:', {
    isChecking,
    loading,
    authenticated,
    willShowSplash: isChecking,
    willShowChildren: !isChecking,
  });

  if (isChecking) {
    console.log('🛡️ [AUTH GUARD] Showing SplashScreen');
    return <SplashScreen />;
  }

  console.log('🛡️ [AUTH GUARD] Showing children (dashboard)');
  return <>{children}</>;
}

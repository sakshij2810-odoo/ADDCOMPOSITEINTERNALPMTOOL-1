import { useState, useEffect } from 'react';

import { useRouter, useSearchParams } from 'src/routes/hooks';

import { CONFIG } from 'src/config-global';

import { SplashScreen } from 'src/components/loading-screen';

import { useAuthContext } from '../hooks';

// ----------------------------------------------------------------------

type Props = {
  children: React.ReactNode;
};

export function GuestGuard({ children }: Props) {
  const router = useRouter();

  const searchParams = useSearchParams();

  const { loading, authenticated } = useAuthContext();
  
  console.log('🛡️ [GUEST GUARD] Component rendering:', { loading, authenticated });

  const [isChecking, setIsChecking] = useState<boolean>(true);

  const returnTo = searchParams.get('returnTo') || CONFIG.auth.redirectPath;

  const checkPermissions = async (): Promise<void> => {
    console.log('🛡️ [GUEST GUARD] Checking permissions:', { loading, authenticated, returnTo });
    
    if (loading) {
      console.log('🛡️ [GUEST GUARD] Still loading, waiting...');
      return;
    }

    if (authenticated) {
      console.log('🛡️ [GUEST GUARD] User is authenticated, redirecting to:', returnTo);
      router.replace(returnTo);
      return;
    }

    console.log('🛡️ [GUEST GUARD] User is not authenticated, showing login page');
    setIsChecking(false);
  };

  useEffect(() => {
    console.log('🛡️ [GUEST GUARD] useEffect triggered:', { authenticated, loading });
    checkPermissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, loading]);

  if (isChecking) {
    return <SplashScreen />;
  }

  return <>{children}</>;
}

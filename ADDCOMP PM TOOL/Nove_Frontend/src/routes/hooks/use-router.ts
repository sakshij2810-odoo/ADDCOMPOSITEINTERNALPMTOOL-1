import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

// ----------------------------------------------------------------------

export function useRouter() {
  const navigate = useNavigate();

  const router = useMemo(
    () => ({
      back: () => {
        console.log('🔀 [ROUTER] Navigating back');
        navigate(-1);
      },
      forward: () => {
        console.log('🔀 [ROUTER] Navigating forward');
        navigate(1);
      },
      refresh: () => {
        console.log('🔀 [ROUTER] Refreshing');
        navigate(0);
      },
      push: (href: string) => {
        console.log('🔀 [ROUTER] Pushing to:', href);
        navigate(href);
      },
      replace: (href: string) => {
        console.log('🔀 [ROUTER] Replacing with:', href);
        navigate(href, { replace: true });
      },
    }),
    [navigate]
  );

  return router;
}

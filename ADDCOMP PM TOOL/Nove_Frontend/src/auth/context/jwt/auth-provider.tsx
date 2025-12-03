import { useMemo, useEffect, useCallback } from 'react';

import { useSetState } from 'src/hooks/use-set-state';

import { AuthContext } from '../auth-context';
import { setSession, isValidToken, getAuthUserFromStorage, getAccessTokenFromStorage, getUserUuidFromToken, clearUserSession, saveAuthUserIntoStorage } from './utils';

import type { AuthState } from '../../types';
import { defaultUserProfile, ILoadState } from 'src/redux';
import { getAuthUserInfo } from './action';

// ----------------------------------------------------------------------

/**
 * NOTE:
 * We only build demo at basic level.
 * Customer will need to do some extra handling yourself if you want to extend the logic and other features...
 */

type Props = {
  children: React.ReactNode;
};

export function AuthProvider({ children }: Props) {
  const { state, setState } = useSetState<AuthState>({
    user: null,
    loading: true,
  });

  const checkUserSession = useCallback(async () => {
    console.log('🔐 [AUTH-PROVIDER] checkUserSession called');
    try {
      const accessToken = getAccessTokenFromStorage();
      const authUserInfo = getAuthUserFromStorage();
      
      console.log('🔐 [AUTH-PROVIDER] Retrieved from storage:', { 
        hasToken: !!accessToken, 
        tokenValid: accessToken ? isValidToken(accessToken) : false,
        hasUserInfo: !!authUserInfo,
        userInfo: authUserInfo
      });
      
      if (accessToken && isValidToken(accessToken) && authUserInfo) {
        setSession(accessToken);
        
        // Check if user_uuid exists in stored auth data
        let userUuid = authUserInfo.user_uuid;
        console.log('🔐 [AUTH-PROVIDER] User UUID:', userUuid);
        
        // If user_uuid is missing, try to extract it from the JWT token
        if (!userUuid) {
          console.warn('⚠️ [FRONTEND] user_uuid missing in localStorage, attempting to extract from token');
          const tokenUserUuid = getUserUuidFromToken();
          
          if (!tokenUserUuid) {
            // If we still can't get user_uuid, the session is corrupted - clear it
            console.error('❌ [FRONTEND] Cannot extract user_uuid from token, clearing corrupted session');
            clearUserSession();
            setState({ user: null, loading: false });
            return;
          }
          
          userUuid = tokenUserUuid;
          console.log('✅ [FRONTEND] Successfully extracted user_uuid from token:', userUuid);
        }
        
        const currentUserInfo = await getAuthUserInfo(userUuid as string);
        
        // Update localStorage with the complete user info including user_uuid
        saveAuthUserIntoStorage(currentUserInfo);
        
        console.log('🔐 [AUTH-PROVIDER] Setting authenticated state with user:', currentUserInfo);
        setState({ user: currentUserInfo, loading: false });
      } else {
        console.log('🔐 [AUTH-PROVIDER] No valid session found, setting unauthenticated');
        setState({ user: null, loading: false });
      }
    } catch (error) {
      console.error('❌ [FRONTEND] Session check failed:', error);
      setState({ user: null, loading: false });
    }
  }, [setState]);

  useEffect(() => {
    checkUserSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ----------------------------------------------------------------------

  const checkAuthenticated = state.user?.user_uuid ? 'authenticated' : 'unauthenticated';

  const status = state.loading ? 'loading' : checkAuthenticated;

  console.log('🔐 [AUTH-PROVIDER] Current auth state:', { 
    hasUser: !!state.user, 
    userUuid: state.user?.user_uuid,
    loading: state.loading,
    status,
    authenticated: status === 'authenticated'
  });

  const memoizedValue = useMemo(() => ({
    user: state.user
      ? {
        ...state.user,
        role: state.user?.role_value ?? 'ADMIN',
      }
      : defaultUserProfile,
    user_uuid: state.user ? state.user.user_uuid : "",
    user_fullname: state.user ? (`${state.user.first_name} ${state.user.last_name ?? ""}`).trim() : "",
    accessibleModules: state.user?.module_security || [],
    checkUserSession,
    loading: status === 'loading',
    authenticated: status === 'authenticated',
    unauthenticated: status === 'unauthenticated',
  }),
    [checkUserSession, state.user, status]
  );

  return <AuthContext.Provider value={memoizedValue}>{children}</AuthContext.Provider>;
}

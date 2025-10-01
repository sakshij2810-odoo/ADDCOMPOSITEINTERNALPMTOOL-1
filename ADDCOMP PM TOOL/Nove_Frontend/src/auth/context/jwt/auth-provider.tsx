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
    try {
      console.log('🔍 [AUTH PROVIDER] checkUserSession called');
      const accessToken = getAccessTokenFromStorage();
      const authUserInfo = getAuthUserFromStorage();
      
      console.log('🔍 [AUTH PROVIDER] Access token exists:', !!accessToken);
      console.log('🔍 [AUTH PROVIDER] Auth user info exists:', !!authUserInfo);
      console.log('🔍 [AUTH PROVIDER] Token is valid:', accessToken ? isValidToken(accessToken) : false);
      
      if (accessToken && isValidToken(accessToken) && authUserInfo) {
        console.log('✅ [AUTH PROVIDER] Valid session found, setting up session');
        setSession(accessToken);
        
        // Check if user_uuid exists in stored auth data
        let userUuid = authUserInfo.user_uuid;
        console.log('🔍 [AUTH PROVIDER] User UUID from storage:', userUuid);
        
        // If user_uuid is missing, try to extract it from the JWT token
        if (!userUuid) {
          console.warn('⚠️ [AUTH PROVIDER] user_uuid missing in localStorage, attempting to extract from token');
          userUuid = getUserUuidFromToken();
          
          if (!userUuid) {
            // If we still can't get user_uuid, the session is corrupted - clear it
            console.error('❌ [AUTH PROVIDER] Cannot extract user_uuid from token, clearing corrupted session');
            clearUserSession();
            setState({ user: null, loading: false });
            return;
          }
          
          console.log('✅ [AUTH PROVIDER] Successfully extracted user_uuid from token:', userUuid);
        }
        
        console.log('🔍 [AUTH PROVIDER] Fetching user info for UUID:', userUuid);
        const currentUserInfo = await getAuthUserInfo(userUuid);
        console.log('✅ [AUTH PROVIDER] User info fetched successfully:', currentUserInfo);
        
        // Update localStorage with the complete user info including user_uuid
        saveAuthUserIntoStorage(currentUserInfo);
        
        console.log('✅ [AUTH PROVIDER] Setting user state, user authenticated:', !!currentUserInfo);
        setState({ user: currentUserInfo, loading: false });
      } else {
        console.log('❌ [AUTH PROVIDER] No valid session found, user is unauthenticated');
        setState({ user: null, loading: false });
      }
    } catch (error) {
      console.error('❌ [AUTH PROVIDER] Session check failed:', error);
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

  console.log('🔐 [AUTH PROVIDER] Current state:', {
    hasUser: !!state.user,
    userUuid: state.user?.user_uuid,
    loading: state.loading,
    status: status,
    authenticated: status === 'authenticated',
  });

  const memoizedValue = useMemo(() => {
    const value = {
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
    };
    
    console.log('🔐 [AUTH PROVIDER] Auth context value:', {
      hasUser: !!value.user,
      user_uuid: value.user_uuid,
      loading: value.loading,
      authenticated: value.authenticated,
      unauthenticated: value.unauthenticated,
    });
    
    return value;
  }, [checkUserSession, state.user, status]);

  return <AuthContext.Provider value={memoizedValue}>{children}</AuthContext.Provider>;
}

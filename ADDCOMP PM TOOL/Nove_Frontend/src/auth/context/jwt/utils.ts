

import axios_base_api from 'src/utils/axios-base-api';

import { AUTH_STORAGE_KEY, TOKEN_STORAGE_KEY } from './constant';
import { IUserProfile } from 'src/redux';

// ----------------------------------------------------------------------
interface IDecodedJwt {
  full_name: string
  user_fact_unique_id: number
  user_uuid: string
  email: string
  role_uuid: string
  role_value: string
  branch_uuid: string
  iat: number
  exp: number
}

export function decodeJwtToken(token: string): IDecodedJwt | null {
  try {
    if (!token) return null;

    const payload = token.split('.')[1]; // get the payload part
    const decoded = atob(payload); // base64 decode
    return JSON.parse(decoded); // parse JSON
  } catch (error) {
    console.error('Invalid JWT Token:', error);
    return null;
  }
}



export function jwtDecode(token: string) {
  try {
    if (!token) return null;

    const parts = token.split('.');
    if (parts.length < 2) {
      throw new Error('Invalid token!');
    }

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(base64));

    return decoded;
  } catch (error) {
    console.error('Error decoding token:', error);
    throw error;
  }
}

// ----------------------------------------------------------------------

export function isValidToken(accessToken: string) {
  if (!accessToken) {
    return false;
  }

  try {
    const decoded = jwtDecode(accessToken);
    if (!decoded || !('exp' in decoded)) {
      return false;
    }
    const currentTime = Date.now() / 1000;
    return decoded.exp > currentTime;
  } catch (error) {
    console.error('Error during token validation:', error);
    return false;
  }
}

// ----------------------------------------------------------------------

let _tokenExpiryTimer: ReturnType<typeof setTimeout> | null = null;

export function tokenExpired(exp: number) {
  // Clear any previous expiry timer to prevent stacking on token refresh
  if (_tokenExpiryTimer !== null) {
    clearTimeout(_tokenExpiryTimer);
    _tokenExpiryTimer = null;
  }

  const currentTime = Date.now();
  const timeLeft = exp * 1000 - currentTime;

  if (timeLeft <= 0) {
    clearUserSession();
    window.location.href = '/auth/jwt/sign-in';
    return;
  }

  _tokenExpiryTimer = setTimeout(() => {
    _tokenExpiryTimer = null;
    try {
      clearUserSession();
      window.location.href = '/auth/jwt/sign-in';
    } catch (error) {
      console.error('Error during token expiration:', error);
    }
  }, timeLeft);
}

// ----------------------------------------------------------------------

// export async function setSession(accessToken: string | null) {
//   try {
//     if (accessToken) {
//       localStorage.setItem(STORAGE_KEY, accessToken);

//       axios.defaults.headers.common.Authorization = `Bearer ${accessToken}`;

//       const decodedToken = jwtDecode(accessToken); // ~3 days by minimals server

//       if (decodedToken && 'exp' in decodedToken) {
//         tokenExpired(decodedToken.exp);
//       } else {
//         throw new Error('Invalid access token!');
//       }
//     } else {
//       localStorage.removeItem(STORAGE_KEY);
//       delete axios.defaults.headers.common.Authorization;
//     }
//   } catch (error) {
//     console.error('Error during set session:', error);
//     throw error;
//   }
// }


// ----------------------------------------------------------------------



// ###############################################################################################
// ################################### Local & Session Storage ###########################################
// ###############################################################################################
export async function setSession(accessToken: string | null) {
  try {
    if (accessToken) {
      console.log('💾 [SET SESSION] Storing token in localStorage with key:', TOKEN_STORAGE_KEY);
      localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
      console.log('✅ [SET SESSION] Token stored successfully');
      
      // ✅ FIX: Use standard Authorization header with Bearer prefix for JWT authentication
      axios_base_api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
      console.log('🔑 [SET SESSION] Authorization header set with Bearer token');

      const decodedToken = jwtDecode(accessToken);

      // ✅ FIX: Don't throw error if exp is missing (Google OAuth tokens may not have exp)
      if (decodedToken && 'exp' in decodedToken) {
        console.log('⏰ [SET SESSION] Token has expiration, setting tokenExpired handler');
        tokenExpired(decodedToken.exp);
      } else {
        console.log('⚠️ [SET SESSION] Token does not have exp field, skipping expiration handler (this is normal for some OAuth tokens)');
      }
      
      console.log('✅ [SET SESSION] Session setup complete');
    } else {
      console.log('🗑️ [SET SESSION] Removing token from localStorage');
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      delete axios_base_api.defaults.headers.common["Authorization"];
    }
  } catch (error) {
    console.error('❌ [SET SESSION] Error during set session:', error);
    throw error;
  }
}

export const saveAuthUserIntoStorage = (authInfo: IUserProfile) => {
  console.log('👤 [SAVE USER] Storing user data in localStorage with key:', AUTH_STORAGE_KEY);
  console.log('👤 [SAVE USER] User data:', { email: authInfo.email, full_name: authInfo.full_name, user_uuid: authInfo.user_uuid });
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authInfo));
  console.log('✅ [SAVE USER] User data stored successfully');
};



export const getAccessTokenFromStorage = () => localStorage.getItem(TOKEN_STORAGE_KEY);

export const getAuthUserFromStorage = (): IUserProfile | null => {
  const user_info = localStorage.getItem(AUTH_STORAGE_KEY);
  if (user_info) {
    return JSON.parse(user_info)
  }
  return null
}

export const clearUserSession = () => {
  delete axios_base_api.defaults.headers.common["Authorization"];
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

export const getUserUuidFromToken = (): string | null => {
  try {
    const token = getAccessTokenFromStorage();
    if (!token) return null;
    
    const decoded = jwtDecode(token);
    return decoded?.user_uuid || null;
  } catch (error) {
    console.error('Error extracting user_uuid from token:', error);
    return null;
  }
}
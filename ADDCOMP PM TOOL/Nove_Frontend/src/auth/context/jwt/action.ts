import axios_base_api, { server_base_endpoints } from 'src/utils/axios-base-api';
import { saveAuthUserIntoStorage, setSession, clearUserSession } from './utils';
import { IUserProfile } from 'src/redux';

// ----------------------------------------------------------------------

export type SignInParams = {
  email: string;
  password: string;
};

export type SignUpParams = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  department?: string;
  mobile?: string;
  role?: string;
};

export type ForgotPasswordParams = {
  email: string;
};

export type ResetPasswordParams = {
  token: string;
  newPassword: string;
};

/** **************************************
 * Sign in
 *************************************** */
export const signInWithPassword = async ({ email, password }: SignInParams): Promise<void> => {
  console.log('🔐 [FRONTEND] Starting login process for email:', email);
  console.log('🔐 [FRONTEND] Making API call to:', server_base_endpoints.auth.sign_in);

  try {
    const params = { email, password };

    const res = await axios_base_api.post(server_base_endpoints.auth.sign_in, params);
    console.log('✅ [FRONTEND] Login API response received:', res.data);

    const { token: accessToken, user } = res.data.data;

    if (!accessToken) {
      console.error('❌ [FRONTEND] No access token in response');
      throw new Error('Access token not found in response');
    }

    console.log('✅ [FRONTEND] Login successful, saving user data:', user);

    // Map backend response to frontend expected format
    const mappedUser = {
      ...user,
      user_uuid: user.id, // Backend returns 'id', frontend expects 'user_uuid'
    };

    console.log('✅ [FRONTEND] Mapped user data:', mappedUser);
    saveAuthUserIntoStorage(mappedUser);
    setSession(accessToken);
    console.log('✅ [FRONTEND] User session saved successfully');
  } catch (error) {
    console.error('❌ [FRONTEND] Login failed:', error);
    console.error('❌ [FRONTEND] Error details:', {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
      url: error.config?.url,
    });
    throw error;
  }
};

/** **************************************
 * Sign in
 *************************************** */
// export const signInWithPassword = async ({ email, password }: SignInParams): Promise<void> => {
//   try {
//     const params = { email, password };

//     const res = await axios_base_api.post(server_base_endpoints.auth.sign_in, params);

//     const { token: accessToken, user } = res.data.data;

//     if (!accessToken) {
//       throw new Error('Access token not found in response');
//     }

//     console.log('✅ [FRONTEND] res user data:', res);
//     saveAuthUserIntoStorage(user);
//     setSession(accessToken);
//   } catch (error) {
//     console.error('Error during sign in:', error);
//     throw error;
//   }
// };

/** **************************************
 * Sign up
 *************************************** */
export const signUp = async ({
  email,
  password,
  firstName,
  lastName,
  department,
  mobile,
  role,
}: SignUpParams): Promise<void> => {
  const params = {
    email,
    password,
    firstName,
    lastName,
    department,
    mobile,
    role,
  };

  try {
    const res = await axios_base_api.post(server_base_endpoints.auth.sign_up, params);

    const { token: accessToken, user } = res.data.data;

    if (!accessToken) {
      throw new Error('Access token not found in response');
    }

    saveAuthUserIntoStorage(user);
    setSession(accessToken);
  } catch (error) {
    console.error('Error during sign up:', error);
    throw error;
  }
};

/** **************************************
 * Forgot password
 *************************************** */
export const forgotPassword = async ({ email }: ForgotPasswordParams): Promise<{ resetToken?: string } | void> => {
  try {
    const res = await axios_base_api.post(server_base_endpoints.auth.forget_password, { email });

    return res.data.data;
  } catch (error) {
    console.error('Error during forgot password:', error);
    throw error;
  }
};

/** **************************************
 * Reset password
 *************************************** */
export const resetPassword = async ({ token, newPassword }: ResetPasswordParams): Promise<void> => {
  try {
    const res = await axios_base_api.post(server_base_endpoints.auth.reset_password, {
      token,
      newPassword,
    });

    return res.data.data;
  } catch (error) {
    console.error('Error during reset password:', error);
    throw error;
  }
};

/** **************************************
 * Sign out
 *************************************** */
export const signOut = async (): Promise<void> => {
  try {
    console.log('🚪 [SIGN OUT] Starting logout process...');
    console.log('🗑️ [SIGN OUT] Clearing user session (token + user data)...');
    
    // Clear both token AND user data from localStorage
    clearUserSession();
    
    console.log('✅ [SIGN OUT] User session cleared successfully');
    console.log('💾 [SIGN OUT] localStorage after logout:', {
      jwt_access_token: localStorage.getItem('jwt_access_token') ? 'STILL EXISTS ❌' : 'REMOVED ✅',
      auth_user: localStorage.getItem('auth_user') ? 'STILL EXISTS ❌' : 'REMOVED ✅',
    });
  } catch (error) {
    console.error('❌ [SIGN OUT] Error during sign out:', error);
    throw error;
  }
};

/** **************************************
 * Refresh Permissions
 * Fetches latest module_security from backend without re-login
 *************************************** */
export const refreshPermissions = async (): Promise<any[]> => {
  try {
    console.log('🔄 [REFRESH] Fetching latest permissions from server...');
    const res = await axios_base_api.get(server_base_endpoints.auth.refresh_permissions);
    
    if (res.data?.success && res.data?.data?.module_security) {
      console.log('✅ [REFRESH] Permissions refreshed successfully, count:', res.data.data.module_security.length);
      return res.data.data.module_security;
    }
    
    console.warn('⚠️ [REFRESH] No module_security in response');
    return [];
  } catch (error) {
    console.error('❌ [REFRESH] Failed to refresh permissions:', error);
    throw error;
  }
};

export const getAuthUserInfo = (user_uuid: string) =>
  new Promise<IUserProfile>((resolve, reject) => {
    // Defensive check: ensure user_uuid is defined and not empty
    if (!user_uuid || user_uuid === 'undefined' || user_uuid === 'null') {
      const error = new Error(`Invalid user_uuid: ${user_uuid}`);
      console.error('❌ [FRONTEND] Cannot get user info - invalid user_uuid:', user_uuid);
      reject(error);
      return;
    }

    console.log('🔍 [FRONTEND] Getting user info for UUID:', user_uuid);
    console.log(
      '🔍 [FRONTEND] Making API call to: /api/v1/user/get-user?status=ACTIVE&user_uuid=' + user_uuid
    );

    axios_base_api
      .get(`/api/v1/user/get-user?status=ACTIVE&user_uuid=${user_uuid}`)
      .then((response) => {
        console.log('✅ [FRONTEND] Get user info successful:', response.data);
        resolve(response.data.data[0]);
      })
      .catch((error) => {
        console.error('❌ [FRONTEND] Get user info failed:', error);
        console.error('❌ [FRONTEND] Error details:', {
          message: error.message,
          status: error.response?.status,
          data: error.response?.data,
          url: error.config?.url,
        });
        reject(error);
      });
  });

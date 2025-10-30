import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Box, CircularProgress, Alert, Typography } from '@mui/material';
import axios from 'axios';
import { useAuthContext } from 'src/auth/hooks';
import { setSession, saveAuthUserIntoStorage } from 'src/auth/context/jwt/utils';

export function GoogleLoginCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { checkUserSession } = useAuthContext();
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [successMessage, setSuccessMessage] = useState<string>('');
  const hasProcessedRef = useRef(false);

  useEffect(() => {
    const handleCallback = async () => {
      console.log('🚀 [GOOGLE LOGIN CALLBACK] Effect triggered, hasProcessed:', hasProcessedRef.current);
      
      if (hasProcessedRef.current) {
        console.log('⏭️ [GOOGLE LOGIN CALLBACK] Already processed, skipping duplicate');
        return;
      }
      
      hasProcessedRef.current = true;
      console.log('🔐 [GOOGLE LOGIN CALLBACK] Starting Google login callback flow...');
      
      try {
        const code = searchParams.get('code');
        const state = searchParams.get('state');
        const errorParam = searchParams.get('error');

        console.log('🔐 [GOOGLE LOGIN CALLBACK] Started processing callback');
        console.log('📋 [GOOGLE LOGIN CALLBACK] URL params:', {
          hasCode: !!code,
          codePreview: code ? `${code.substring(0, 20)}...` : 'none',
          state,
          error: errorParam
        });

        if (errorParam) {
          console.error('❌ [GOOGLE LOGIN CALLBACK] Google OAuth error:', errorParam);
          setError(`Google OAuth error: ${errorParam}`);
          setTimeout(() => navigate('/auth/jwt/sign-in'), 3000);
          return;
        }

        if (!code) {
          console.error('❌ [GOOGLE LOGIN CALLBACK] No authorization code received');
          setError('No authorization code received from Google');
          setTimeout(() => navigate('/auth/jwt/sign-in'), 3000);
          return;
        }

        let parsedState: any = {};
        try {
          parsedState = state ? JSON.parse(state) : {};
          console.log('📋 [GOOGLE LOGIN CALLBACK] Parsed state:', parsedState);
        } catch {
          console.warn('⚠️ [GOOGLE LOGIN CALLBACK] Could not parse state parameter');
        }

        const returnTo = parsedState.returnTo || '/dashboard';
        const replitDomain = window.location.origin;
        const redirectUri = `${replitDomain}/auth/google/login-callback`;

        console.log('🔐 [GOOGLE LOGIN CALLBACK] Exchanging code for tokens...');
        console.log('📋 [GOOGLE LOGIN CALLBACK] Request details:', {
          url: `${import.meta.env.VITE_API_URL || ''}/api/v1/authentication/google-login`,
          redirectUri,
          codePreview: code ? `${code.substring(0, 20)}...` : 'none',
          returnTo
        });

        const response = await axios.post(
          `${import.meta.env.VITE_API_URL || ''}/api/v1/authentication/google-login`,
          { code, redirectUri }
        );

        console.log('✅ [GOOGLE LOGIN CALLBACK] Received response from backend');
        console.log('📋 [GOOGLE LOGIN CALLBACK] Response:', {
          success: response.data.success,
          hasToken: !!response.data.data?.token,
          hasUser: !!response.data.data?.user
        });

        if (response.data.success && response.data.data.token) {
          console.log('✅ [GOOGLE LOGIN] Login successful!');
          console.log('💾 [GOOGLE LOGIN] Response data:', {
            hasToken: !!response.data.data.token,
            hasUser: !!response.data.data.user,
            tokenPreview: response.data.data.token ? `${response.data.data.token.substring(0, 20)}...` : 'none'
          });
          
          console.log('💾 [GOOGLE LOGIN] Storing session with correct keys...');
          console.log('💾 [GOOGLE LOGIN] Current localStorage BEFORE:', {
            jwt_access_token: localStorage.getItem('jwt_access_token'),
            auth_user: localStorage.getItem('auth_user')
          });
          
          // ✅ FIX: Use correct localStorage keys (jwt_access_token and auth_user)
          try {
            await setSession(response.data.data.token);
            console.log('✅ [GOOGLE LOGIN] setSession() completed successfully');
          } catch (sessionError) {
            console.error('❌ [GOOGLE LOGIN] Error in setSession:', sessionError);
            throw sessionError;
          }
          
          if (response.data.data.user) {
            try {
              saveAuthUserIntoStorage(response.data.data.user);
              console.log('✅ [GOOGLE LOGIN] saveAuthUserIntoStorage() completed successfully');
            } catch (userError) {
              console.error('❌ [GOOGLE LOGIN] Error in saveAuthUserIntoStorage:', userError);
              throw userError;
            }
          }
          
          console.log('💾 [GOOGLE LOGIN] Current localStorage AFTER:', {
            jwt_access_token: localStorage.getItem('jwt_access_token') ? 'STORED ✅' : 'MISSING ❌',
            auth_user: localStorage.getItem('auth_user') ? 'STORED ✅' : 'MISSING ❌'
          });

          console.log('🔄 [GOOGLE LOGIN] Calling checkUserSession to verify auth state...');
          try {
            await checkUserSession?.();
            console.log('✅ [GOOGLE LOGIN] checkUserSession() completed');
          } catch (checkError) {
            console.error('❌ [GOOGLE LOGIN] Error in checkUserSession:', checkError);
            // Don't throw - continue with redirect even if check fails
          }

          console.log('⏰ [GOOGLE LOGIN] Starting 5-second countdown before redirect...');
          console.log('📋 [GOOGLE LOGIN] FINAL localStorage check:', {
            jwt_access_token: localStorage.getItem('jwt_access_token') ? `${localStorage.getItem('jwt_access_token')?.substring(0, 30)}...` : 'MISSING ❌',
            auth_user: localStorage.getItem('auth_user') ? 'STORED ✅' : 'MISSING ❌'
          });
          
          // Show success message and start countdown
          setSuccessMessage(`✅ Login successful! Redirecting to ${returnTo} in...`);
          setCountdown(5);
          
          // Countdown timer
          let timeLeft = 5;
          const countdownInterval = setInterval(() => {
            timeLeft--;
            console.log(`⏰ [GOOGLE LOGIN] Redirecting in ${timeLeft} seconds...`);
            setCountdown(timeLeft);
            
            if (timeLeft <= 0) {
              clearInterval(countdownInterval);
              console.log('🚀 [GOOGLE LOGIN] Redirecting NOW to:', returnTo);
              window.location.href = returnTo;
            }
          }, 1000);
        } else {
          throw new Error(response.data.message || 'Failed to authenticate with Google');
        }
      } catch (err: any) {
        console.error('❌ [GOOGLE LOGIN] Error:', err);
        const errorMessage = err.response?.data?.error?.message || err.message || 'Failed to complete Google login';
        setError(errorMessage);
        setTimeout(() => navigate('/auth/jwt/sign-in'), 3000);
      }
    };

    handleCallback();
  }, [searchParams, navigate, checkUserSession]);

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      gap={3}
    >
      {error ? (
        <>
          <Alert severity="error" sx={{ maxWidth: 500 }}>
            {error}
          </Alert>
          <Typography variant="body2" color="text.secondary">
            Redirecting to login page...
          </Typography>
        </>
      ) : countdown !== null ? (
        <>
          <Alert severity="success" sx={{ maxWidth: 600 }}>
            {successMessage}
          </Alert>
          <Typography variant="h1" color="primary" sx={{ fontSize: '72px', fontWeight: 'bold' }}>
            {countdown}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            ✅ Check your browser console for detailed logs
          </Typography>
          <Typography variant="body2" color="text.secondary">
            📋 Open DevTools → Application → Local Storage to verify data was stored
          </Typography>
        </>
      ) : (
        <>
          <CircularProgress size={60} />
          <Typography variant="h6">Completing Google sign in...</Typography>
          <Typography variant="body2" color="text.secondary">
            Please wait while we log you in
          </Typography>
        </>
      )}
    </Box>
  );
}

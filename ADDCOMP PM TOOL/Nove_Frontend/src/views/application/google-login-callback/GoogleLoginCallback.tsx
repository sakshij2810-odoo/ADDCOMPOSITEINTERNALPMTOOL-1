import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Box, CircularProgress, Alert, Typography } from '@mui/material';
import axios from 'axios';
import { useAuthContext } from 'src/auth/hooks';

// Extend Window interface to include our global processing flag
declare global {
  interface Window {
    googleLoginProcessing?: boolean;
  }
}

export function GoogleLoginCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { checkUserSession } = useAuthContext();
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState<string>('/dashboard');

  useEffect(() => {
    const handleCallback = async () => {
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('🚀 [GOOGLE LOGIN CALLBACK] Effect triggered');
      console.log(`⏰ Timestamp: ${new Date().toISOString()}`);
      console.log(`🔍 window.googleLoginProcessing: ${window.googleLoginProcessing}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

      // ✅ CRITICAL FIX: Global window flag prevents duplicate processing across component remounts
      if (window.googleLoginProcessing) {
        console.log('⏭️ [GOOGLE LOGIN] Already processing, skipping duplicate call');
        return;
      }

      const code = searchParams.get('code');
      const state = searchParams.get('state');
      const errorParam = searchParams.get('error');

      // Early exit if no code (already processed)
      if (!code && !errorParam) {
        console.log('⏭️ [GOOGLE LOGIN] No code in URL, already processed');
        return;
      }

      // Set global flag IMMEDIATELY to block duplicate attempts
      window.googleLoginProcessing = true;
      console.log('🔒 [GOOGLE LOGIN] Global flag set, processing login...');

      try {
        console.log('🔐 [GOOGLE LOGIN] Started processing callback');
        console.log('📋 [GOOGLE LOGIN] URL params:', {
          hasCode: !!code,
          codePreview: code ? `${code.substring(0, 20)}...` : 'none',
          state,
          error: errorParam,
        });

        if (errorParam) {
          console.error('❌ [GOOGLE LOGIN] OAuth error:', errorParam);
          setError(`Google OAuth error: ${errorParam}`);
          window.googleLoginProcessing = false;
          setTimeout(() => navigate('/auth/jwt/sign-in'), 3000);
          return;
        }

        if (!code) {
          console.error('❌ [GOOGLE LOGIN] No authorization code received');
          setError('No authorization code received from Google');
          window.googleLoginProcessing = false;
          setTimeout(() => navigate('/auth/jwt/sign-in'), 3000);
          return;
        }

        let parsedState: any = {};
        try {
          parsedState = state ? JSON.parse(state) : {};
          console.log('📋 [GOOGLE LOGIN] Parsed state:', parsedState);
        } catch {
          console.warn('⚠️ [GOOGLE LOGIN] Could not parse state parameter');
        }

        const returnTo = parsedState.returnTo || '/dashboard';
        const replitDomain = window.location.origin;
        const redirectUri = `${replitDomain}/auth/google/login-callback`;

        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🌐 [GOOGLE LOGIN] Exchanging code for tokens');
        console.log(`⏰ Timestamp: ${new Date().toISOString()}`);
        console.log('📋 Request:', {
          url: `${import.meta.env.VITE_API_URL || ''}/api/v1/authentication/google-login`,
          redirectUri,
          codePreview: code.substring(0, 20) + '...',
          returnTo,
        });
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        const response = await axios.post(
          `${import.meta.env.VITE_API_URL || ''}/api/v1/authentication/google-login`,
          { code, redirectUri }
        );

        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('✅ [GOOGLE LOGIN] API call successful');
        console.log('📋 Response:', {
          success: response.data.success,
          hasToken: !!response.data.data?.token,
          hasUser: !!response.data.data?.user,
        });
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        if (response.data.success && response.data.data.token) {
          console.log('✅ [GOOGLE LOGIN] Login successful!');
          console.log('💾 [GOOGLE LOGIN] Storing session...');

          // Store token and user directly in localStorage
          localStorage.setItem('jwt_access_token', response.data.data.token);
          console.log('✅ [GOOGLE LOGIN] Token stored');

          if (response.data.data.user) {
            localStorage.setItem('auth_user', JSON.stringify(response.data.data.user));
            console.log('✅ [GOOGLE LOGIN] User data stored');
          }

          console.log('🔄 [GOOGLE LOGIN] Calling checkUserSession...');
          try {
            await checkUserSession?.();
            console.log('✅ [GOOGLE LOGIN] checkUserSession completed');
          } catch (checkError) {
            console.error('❌ [GOOGLE LOGIN] Error in checkUserSession:', checkError);
          }

          // Clean up URL to prevent reprocessing
          console.log('🧹 [GOOGLE LOGIN] Cleaning up URL...');
          window.history.replaceState({}, document.title, '/auth/google/login-callback');

          console.log('⏱️ [GOOGLE LOGIN] Starting 3-second countdown...');
          console.log('🚀 [GOOGLE LOGIN] Will redirect to:', returnTo);

          setLoginSuccess(true);
          setRedirectUrl(returnTo);
          setCountdown(3);
        } else {
          throw new Error(response.data.message || 'Failed to authenticate with Google');
        }
      } catch (err: any) {
        console.error('❌ [GOOGLE LOGIN] Error:', err);
        const errorMessage =
          err.response?.data?.error?.message || err.message || 'Failed to complete Google login';
        setError(errorMessage);
        window.googleLoginProcessing = false; // Reset flag to allow retry
        setTimeout(() => navigate('/auth/jwt/sign-in'), 3000);
      }
    };

    handleCallback();
  }, [searchParams, navigate, checkUserSession]);

  // Countdown timer effect
  useEffect(() => {
    if (countdown === null) return;

    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
        console.log(`⏱️ [COUNTDOWN] ${countdown - 1} seconds remaining...`);
      }, 1000);

      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      console.log('🚀 [COUNTDOWN] Redirecting now...');
      console.log('💾 [COUNTDOWN] Final localStorage:', {
        jwt_access_token: localStorage.getItem('jwt_access_token') ? 'STORED ✅' : 'MISSING ❌',
        auth_user: localStorage.getItem('auth_user') ? 'STORED ✅' : 'MISSING ❌',
      });
      window.location.href = redirectUrl;
    }
  }, [countdown, redirectUrl]);

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      gap={3}
      sx={{ p: 3 }}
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
      ) : loginSuccess && countdown !== null ? (
        <>
          <Alert severity="success" sx={{ maxWidth: 600, width: '100%' }}>
            ✅ Google Login Successful!
          </Alert>

          <Box
            sx={{
              textAlign: 'center',
              p: 4,
              border: '2px solid',
              borderColor: 'primary.main',
              borderRadius: 2,
              bgcolor: 'background.paper',
              minWidth: 400,
            }}
          >
            <Typography variant="h2" color="primary" sx={{ mb: 2, fontWeight: 'bold' }}>
              {countdown}
            </Typography>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Redirecting in {countdown} second{countdown !== 1 ? 's' : ''}...
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Check console for details
            </Typography>

            <Box
              sx={{
                textAlign: 'left',
                bgcolor: 'grey.100',
                p: 2,
                borderRadius: 1,
                fontFamily: 'monospace',
                fontSize: '0.85rem',
              }}
            >
              <Typography variant="caption" sx={{ display: 'block', mb: 1, fontWeight: 'bold' }}>
                📊 Status:
              </Typography>
              <Typography variant="caption" sx={{ display: 'block' }}>
                Token: {localStorage.getItem('jwt_access_token') ? '✅ STORED' : '❌ MISSING'}
              </Typography>
              <Typography variant="caption" sx={{ display: 'block' }}>
                User: {localStorage.getItem('auth_user') ? '✅ STORED' : '❌ MISSING'}
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'primary.main' }}>
                → {redirectUrl}
              </Typography>
            </Box>
          </Box>
        </>
      ) : (
        <>
          <CircularProgress size={60} />
          <Typography variant="h6">Completing Google sign in...</Typography>
          <Typography variant="body2" color="text.secondary">
            Please wait...
          </Typography>
        </>
      )}
    </Box>
  );
}

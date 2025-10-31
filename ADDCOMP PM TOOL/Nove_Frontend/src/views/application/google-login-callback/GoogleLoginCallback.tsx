import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Box, CircularProgress, Alert, Typography } from '@mui/material';
import axios from 'axios';
import { useAuthContext } from 'src/auth/hooks';
import { setSession, saveAuthUserIntoStorage } from 'src/auth/context/jwt/utils';

// Global counters to track API calls across all component instances
let globalEffectRunCounter = 0;
let globalApiCallCounter = 0;
let globalApiCallAttempts: Array<{timestamp: number, stackTrace: string}> = [];

export function GoogleLoginCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { checkUserSession } = useAuthContext();
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState<string>('/dashboard');
  const hasProcessedRef = useRef(false);
  const effectRunCountRef = useRef(0);

  useEffect(() => {
    const handleCallback = async () => {
      // Increment counters
      globalEffectRunCounter++;
      effectRunCountRef.current++;
      
      const currentEffectRun = effectRunCountRef.current;
      const currentGlobalRun = globalEffectRunCounter;
      
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('🚀 [GOOGLE LOGIN CALLBACK - EFFECT RUN]');
      console.log(`📊 Instance Effect Run #${currentEffectRun}`);
      console.log(`📊 Global Effect Run #${currentGlobalRun}`);
      console.log(`⏰ Timestamp: ${new Date().toISOString()}`);
      console.log(`🔍 hasProcessedRef.current: ${hasProcessedRef.current}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

      if (hasProcessedRef.current) {
        console.log('⏭️ [GOOGLE LOGIN CALLBACK] Already processed, skipping duplicate');
        console.log(`   (This component instance already ran, skipping Effect Run #${currentEffectRun})`);
        return;
      }

      hasProcessedRef.current = true;
      console.log('🔐 [GOOGLE LOGIN CALLBACK] Starting Google login callback flow...');
      console.log(`   Component Instance: First run (Effect Run #${currentEffectRun})`);

      try {
        const code = searchParams.get('code');
        const state = searchParams.get('state');
        const errorParam = searchParams.get('error');

        console.log('🔐 [GOOGLE LOGIN CALLBACK] Started processing callback');
        console.log('📋 [GOOGLE LOGIN CALLBACK] URL params:', {
          hasCode: !!code,
          codePreview: code ? `${code.substring(0, 20)}...` : 'none',
          state,
          error: errorParam,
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

        // Track API call attempt
        globalApiCallCounter++;
        const currentApiCall = globalApiCallCounter;
        const callStackTrace = new Error().stack || 'No stack trace available';
        
        globalApiCallAttempts.push({
          timestamp: Date.now(),
          stackTrace: callStackTrace
        });
        
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🌐 [GOOGLE LOGIN API CALL]');
        console.log(`📊 API Call #${currentApiCall} (Total calls: ${globalApiCallCounter})`);
        console.log(`⏰ Timestamp: ${new Date().toISOString()}`);
        console.log(`🔍 Effect Run: Instance #${currentEffectRun}, Global #${currentGlobalRun}`);
        console.log('📋 [GOOGLE LOGIN CALLBACK] Request details:', {
          url: `${import.meta.env.VITE_API_URL || ''}/api/v1/authentication/google-login`,
          redirectUri,
          codePreview: code ? `${code.substring(0, 20)}...` : 'none',
          returnTo,
        });
        console.log('📜 Call Stack:');
        console.log(callStackTrace);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        
        // Log all previous API calls
        if (globalApiCallCounter > 1) {
          console.log('⚠️ WARNING: Multiple API calls detected!');
          console.log(`📊 Previous API calls: ${globalApiCallCounter - 1}`);
          console.log('📜 Call history:');
          globalApiCallAttempts.forEach((attempt, index) => {
            const timeAgo = Date.now() - attempt.timestamp;
            console.log(`  Call #${index + 1}: ${timeAgo}ms ago`);
          });
        }

        const response = await axios.post(
          `${import.meta.env.VITE_API_URL || ''}/api/v1/authentication/google-login`,
          { code, redirectUri }
        );

        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`✅ [GOOGLE LOGIN CALLBACK] API Call #${currentApiCall} - Response received`);
        console.log('📋 [GOOGLE LOGIN CALLBACK] Response:', {
          success: response.data.success,
          hasToken: !!response.data.data?.token,
          hasUser: !!response.data.data?.user,
        });
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        if (response.data.success && response.data.data.token) {
          console.log('✅ [GOOGLE LOGIN] Login successful!');
          console.log('💾 [GOOGLE LOGIN] Response data:', {
            hasToken: !!response.data.data.token,
            hasUser: !!response.data.data.user,
            tokenPreview: response.data.data.token
              ? `${response.data.data.token.substring(0, 20)}...`
              : 'none',
          });

          console.log('💾 [GOOGLE LOGIN] Storing session with correct keys...');
          console.log('💾 [GOOGLE LOGIN] Current localStorage BEFORE:', {
            jwt_access_token: localStorage.getItem('jwt_access_token'),
            auth_user: localStorage.getItem('auth_user'),
          });

          // ✅ SIMPLIFIED FIX: Use direct localStorage.setItem() to bypass any utility function issues
          console.log('💾 [GOOGLE LOGIN] Using DIRECT localStorage.setItem()...');

          console.log('💾 response//////////////////////...', response);

          console.log(
            '💾 [GOOGLE LOGIN] Token to store:',
            response.data.data.token ? `${response.data.data.token.substring(0, 30)}...` : 'NONE'
          );
          console.log(
            '💾 [GOOGLE LOGIN] User to store:',
            response.data.data.user ? response.data.data.user.email : 'NONE'
          );

          // Store token directly
          localStorage.setItem('jwt_access_token', response.data.data.token);
          console.log('✅ [GOOGLE LOGIN] Token stored with key: jwt_access_token');

          // Store user data directly
          if (response.data.data.user) {
            localStorage.setItem('auth_user', JSON.stringify(response.data.data.user));
            console.log('✅ [GOOGLE LOGIN] User data stored with key: auth_user');
          }

          console.log('💾 [GOOGLE LOGIN] Current localStorage AFTER:', {
            jwt_access_token: localStorage.getItem('jwt_access_token') ? 'STORED ✅' : 'MISSING ❌',
            auth_user: localStorage.getItem('auth_user') ? 'STORED ✅' : 'MISSING ❌',
          });

          console.log('🔄 [GOOGLE LOGIN] Calling checkUserSession to verify auth state...');
          try {
            await checkUserSession?.();
            console.log('✅ [GOOGLE LOGIN] checkUserSession() completed');
          } catch (checkError) {
            console.error('❌ [GOOGLE LOGIN] Error in checkUserSession:', checkError);
            // Don't throw - continue with redirect even if check fails
          }

          console.log('⏱️ [GOOGLE LOGIN] Starting 10-second countdown before redirect...');
          console.log('🚀 [GOOGLE LOGIN] Will redirect to:', returnTo);

          // Start countdown instead of immediate redirect
          setLoginSuccess(true);
          setRedirectUrl(returnTo);
          setCountdown(120);
        } else {
          throw new Error(response.data.message || 'Failed to authenticate with Google');
        }
      } catch (err: any) {
        console.error('❌ [GOOGLE LOGIN] Error:', err);
        const errorMessage =
          err.response?.data?.error?.message || err.message || 'Failed to complete Google login';
        setError(errorMessage);
        setTimeout(() => navigate('/auth/jwt/sign-in'), 3000);
      }
    };

    handleCallback();
  }, [searchParams, navigate]);

  // Countdown timer effect
  useEffect(() => {
    if (countdown === null) return;

    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
        console.log(`⏱️ [COUNTDOWN] ${countdown - 1} seconds remaining...`);

        // Log localStorage status every second
        console.log('💾 [COUNTDOWN] Current localStorage state:', {
          jwt_access_token: localStorage.getItem('jwt_access_token') ? 'STORED ✅' : 'MISSING ❌',
          auth_user: localStorage.getItem('auth_user') ? 'STORED ✅' : 'MISSING ❌',
        });
      }, 1000);

      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      console.log('🚀 [COUNTDOWN] Countdown complete! Redirecting now...');
      console.log('💾 [COUNTDOWN] FINAL localStorage state:', {
        jwt_access_token: localStorage.getItem('jwt_access_token'),
        auth_user: localStorage.getItem('auth_user'),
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
              Check the browser console for localStorage debugging info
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
                📊 Debug Info:
              </Typography>
              <Typography variant="caption" sx={{ display: 'block' }}>
                jwt_access_token:{' '}
                {localStorage.getItem('jwt_access_token') ? '✅ STORED' : '❌ MISSING'}
              </Typography>
              <Typography variant="caption" sx={{ display: 'block' }}>
                auth_user: {localStorage.getItem('auth_user') ? '✅ STORED' : '❌ MISSING'}
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'primary.main' }}>
                Redirecting to: {redirectUrl}
              </Typography>
            </Box>
          </Box>

          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            💡 Open Developer Tools (F12) → Console tab to see detailed logs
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

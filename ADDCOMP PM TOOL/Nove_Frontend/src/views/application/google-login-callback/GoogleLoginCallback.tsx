import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Box, CircularProgress, Alert, Typography } from '@mui/material';
import axios from 'axios';
import { useAuthContext } from 'src/auth/hooks';

export function GoogleLoginCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { checkUserSession } = useAuthContext();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const code = searchParams.get('code');
        const state = searchParams.get('state');
        const errorParam = searchParams.get('error');

        if (errorParam) {
          setError(`Google OAuth error: ${errorParam}`);
          setTimeout(() => navigate('/auth/jwt/sign-in'), 3000);
          return;
        }

        if (!code) {
          setError('No authorization code received from Google');
          setTimeout(() => navigate('/auth/jwt/sign-in'), 3000);
          return;
        }

        let parsedState: any = {};
        try {
          parsedState = state ? JSON.parse(state) : {};
        } catch {
          console.warn('Could not parse state parameter');
        }

        const returnTo = parsedState.returnTo || '/dashboard';
        const replitDomain = window.location.origin;
        const redirectUri = `${replitDomain}/auth/google/login-callback`;

        console.log('🔐 [GOOGLE LOGIN] Exchanging code for tokens...');

        const response = await axios.post(
          `${import.meta.env.VITE_API_URL || ''}/api/v1/authentication/google-login`,
          { code, redirectUri }
        );

        if (response.data.success && response.data.data.token) {
          console.log('✅ [GOOGLE LOGIN] Login successful');
          
          localStorage.setItem('accessToken', response.data.data.token);
          
          if (response.data.data.user) {
            localStorage.setItem('user', JSON.stringify(response.data.data.user));
          }

          await checkUserSession?.();

          console.log('🚀 [GOOGLE LOGIN] Redirecting to:', returnTo);
          window.location.href = returnTo;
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

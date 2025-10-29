import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'src/routes/hooks';
import { Box, Typography, CircularProgress, Alert, Button } from '@mui/material';
import { CheckCircle as CheckCircleIcon, Error as ErrorIcon } from '@mui/icons-material';
import axios from 'axios';
import { useAuthContext } from 'src/auth/hooks';

export function GoogleOAuthCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuthContext();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing Google authorization...');

  useEffect(() => {
    handleCallback();
  }, []);

  const handleCallback = async () => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      setStatus('error');
      setMessage(`Authorization failed: ${error}`);
      return;
    }

    if (!code) {
      setStatus('error');
      setMessage('No authorization code received');
      return;
    }

    try {
      const response = await axios.post('/api/v1/google/callback', {
        code,
        state
      });

      if (response.data.success) {
        setStatus('success');
        setMessage('Google account connected successfully!');

        setTimeout(() => {
          let redirectPath = '/dashboard';
          
          if (state) {
            try {
              const parsedState = JSON.parse(state);
              redirectPath = parsedState.redirect_path || redirectPath;
            } catch (e) {
              console.error('Error parsing state:', e);
            }
          }
          
          router.push(redirectPath);
        }, 2000);
      } else {
        setStatus('error');
        setMessage(response.data.message || 'Failed to save authorization');
      }
    } catch (err: any) {
      console.error('OAuth callback error:', err);
      setStatus('error');
      setMessage(err.response?.data?.message || 'Failed to process authorization');
    }
  };

  const handleRetry = () => {
    router.push('/dashboard');
  };

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      sx={{ p: 3, bgcolor: 'background.default' }}
    >
      <Box
        sx={{
          p: 4,
          bgcolor: 'background.paper',
          borderRadius: 2,
          boxShadow: 3,
          maxWidth: 500,
          width: '100%',
          textAlign: 'center'
        }}
      >
        {status === 'loading' && (
          <>
            <CircularProgress size={60} sx={{ mb: 3 }} />
            <Typography variant="h6" gutterBottom>
              Connecting Your Google Account
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {message}
            </Typography>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircleIcon sx={{ fontSize: 60, color: 'success.main', mb: 3 }} />
            <Typography variant="h6" gutterBottom color="success.main">
              Success!
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {message}
            </Typography>
            <Alert severity="success" sx={{ mt: 2 }}>
              You can now use Google Chat, Drive, and Calendar integrations.
            </Alert>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Redirecting you back...
            </Typography>
          </>
        )}

        {status === 'error' && (
          <>
            <ErrorIcon sx={{ fontSize: 60, color: 'error.main', mb: 3 }} />
            <Typography variant="h6" gutterBottom color="error.main">
              Connection Failed
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {message}
            </Typography>
            <Alert severity="error" sx={{ mt: 2, mb: 2 }}>
              Please try again or contact support if the problem persists.
            </Alert>
            <Button variant="contained" onClick={handleRetry} fullWidth>
              Return to Dashboard
            </Button>
          </>
        )}
      </Box>
    </Box>
  );
}

export default GoogleOAuthCallback;

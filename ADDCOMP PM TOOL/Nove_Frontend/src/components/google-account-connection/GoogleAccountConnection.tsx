import { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  Button,
  Box,
  Typography,
  Avatar,
  Chip,
  Alert,
  CircularProgress,
  Stack
} from '@mui/material';
import { Google as GoogleIcon } from '@mui/icons-material';
import { useAuthContext } from 'src/auth/hooks';
import { googleIntegrationAPI, GoogleAuthStatus } from 'src/services/google-integration-api';
import { useSnackbar } from 'notistack';

interface GoogleAccountConnectionProps {
  onConnectionChange?: (connected: boolean) => void;
}

export function GoogleAccountConnection({ onConnectionChange }: GoogleAccountConnectionProps) {
  const { user } = useAuthContext();
  const { enqueueSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [authStatus, setAuthStatus] = useState<GoogleAuthStatus | null>(null);

  useEffect(() => {
    if (user?.user_uuid) {
      checkAuthStatus();
    }
  }, [user?.user_uuid]);

  const checkAuthStatus = async () => {
    if (!user?.user_uuid) return;

    setLoading(true);
    try {
      const status = await googleIntegrationAPI.getAuthStatus(user.user_uuid);
      setAuthStatus(status);
      
      if (onConnectionChange) {
        onConnectionChange(status.data?.connected || false);
      }
    } catch (error) {
      console.error('Error checking Google auth status:', error);
      enqueueSnackbar('Failed to check Google account status', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    if (!user?.user_uuid) return;

    setConnecting(true);
    try {
      const urlResponse = await googleIntegrationAPI.generateAuthUrl(
        user.user_uuid,
        window.location.pathname
      );

      if (urlResponse.success && urlResponse.data?.authUrl) {
        window.location.href = urlResponse.data.authUrl;
      } else {
        enqueueSnackbar(urlResponse.message || 'Failed to generate authorization URL', { variant: 'error' });
        setConnecting(false);
      }
    } catch (error) {
      console.error('Error connecting Google account:', error);
      enqueueSnackbar('Failed to connect Google account', { variant: 'error' });
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!user?.user_uuid) return;

    if (!window.confirm('Are you sure you want to disconnect your Google account? This will remove access to Google Chat, Drive, and Calendar.')) {
      return;
    }

    setConnecting(true);
    try {
      const response = await googleIntegrationAPI.disconnectAccount(user.user_uuid);
      
      if (response.success) {
        enqueueSnackbar('Google account disconnected successfully', { variant: 'success' });
        await checkAuthStatus();
      } else {
        enqueueSnackbar(response.message || 'Failed to disconnect Google account', { variant: 'error' });
      }
    } catch (error) {
      console.error('Error disconnecting Google account:', error);
      enqueueSnackbar('Failed to disconnect Google account', { variant: 'error' });
    } finally {
      setConnecting(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
            <CircularProgress />
          </Box>
        </CardContent>
      </Card>
    );
  }

  const isConnected = authStatus?.data?.connected || false;
  const userInfo = authStatus?.data?.userInfo;

  return (
    <Card>
      <CardHeader
        title="Google Workspace Integration"
        subheader="Connect your Google account to access Chat, Drive, and Calendar"
        avatar={<GoogleIcon sx={{ fontSize: 40, color: '#4285F4' }} />}
      />
      <CardContent>
        {isConnected && userInfo ? (
          <Stack spacing={2}>
            <Alert severity="success" icon={<GoogleIcon />}>
              Your Google account is connected
            </Alert>

            <Box display="flex" alignItems="center" gap={2}>
              <Avatar src={userInfo.picture} alt={userInfo.name}>
                {userInfo.name?.charAt(0)}
              </Avatar>
              <Box>
                <Typography variant="subtitle1">{userInfo.name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {userInfo.email}
                </Typography>
              </Box>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" gutterBottom>
                Connected Services:
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                <Chip label="Google Chat" size="small" color="primary" variant="outlined" />
                <Chip label="Google Drive" size="small" color="primary" variant="outlined" />
                <Chip label="Google Calendar" size="small" color="primary" variant="outlined" />
              </Stack>
            </Box>

            <Button
              variant="outlined"
              color="error"
              onClick={handleDisconnect}
              disabled={connecting}
              fullWidth
            >
              {connecting ? 'Disconnecting...' : 'Disconnect Google Account'}
            </Button>
          </Stack>
        ) : (
          <Stack spacing={2}>
            <Alert severity="info">
              Connect your Google account to unlock powerful integrations:
            </Alert>

            <Box component="ul" sx={{ pl: 2 }}>
              <Typography component="li" variant="body2" gutterBottom>
                <strong>Google Chat:</strong> Create and manage Chat spaces for projects
              </Typography>
              <Typography component="li" variant="body2" gutterBottom>
                <strong>Google Drive:</strong> Link project folders and share files
              </Typography>
              <Typography component="li" variant="body2" gutterBottom>
                <strong>Google Calendar:</strong> Sync project milestones and check availability
              </Typography>
            </Box>

            <Button
              variant="contained"
              startIcon={<GoogleIcon />}
              onClick={handleConnect}
              disabled={connecting}
              fullWidth
              sx={{
                bgcolor: '#4285F4',
                '&:hover': {
                  bgcolor: '#357ae8'
                }
              }}
            >
              {connecting ? 'Connecting...' : 'Connect Google Account'}
            </Button>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

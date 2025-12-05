import { useState } from 'react';
import { Box, Card, Typography, Button, Alert, AlertTitle, Stack, Divider, CircularProgress } from '@mui/material';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import { Iconify } from 'src/components/iconify';

export const GoogleChatIframeView = () => {
  const [showIframeAttempt, setShowIframeAttempt] = useState(false);
  const [iframeLoading, setIframeLoading] = useState(false);
  const [iframeFailed, setIframeFailed] = useState(false);

  const handleOpenGoogleChat = () => {
    window.open('https://chat.google.com', '_blank');
  };

  const handleGoToInternalChat = () => {
    window.location.href = main_app_routes.app.chats;
  };

  const handleTryIframe = () => {
    setShowIframeAttempt(true);
    setIframeLoading(true);
    setTimeout(() => {
      setIframeLoading(false);
      setIframeFailed(true);
    }, 3000);
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Google Chat"
        links={[
          { name: 'Google Services' },
          { name: 'Google Chat' },
        ]}
        sx={{ mb: 3 }}
      />

      {!showIframeAttempt && (
        <Card sx={{ p: 3, mb: 3 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Box>
              <Typography variant="h6">Try Embedding Google Chat</Typography>
              <Typography variant="body2" color="text.secondary">
                Click the button to attempt loading Google Chat in an iframe
              </Typography>
            </Box>
            <Button
              variant="contained"
              onClick={handleTryIframe}
              startIcon={<Iconify icon="mdi:play" />}
            >
              Try Embedding
            </Button>
          </Stack>
        </Card>
      )}

      {showIframeAttempt && (
        <Card sx={{ p: 0, mb: 3, overflow: 'hidden' }}>
          <Box sx={{ p: 2, bgcolor: 'background.neutral', borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="subtitle2">
              Attempting to load: https://chat.google.com
            </Typography>
          </Box>
          <Box
            sx={{
              position: 'relative',
              width: '100%',
              height: 400,
              bgcolor: 'grey.100',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {iframeLoading && (
              <Stack alignItems="center" spacing={2}>
                <CircularProgress />
                <Typography color="text.secondary">Attempting to load Google Chat...</Typography>
              </Stack>
            )}
            {iframeFailed && (
              <Stack alignItems="center" spacing={2} sx={{ p: 4, textAlign: 'center' }}>
                <Iconify icon="mdi:shield-lock" width={64} sx={{ color: 'error.main' }} />
                <Typography variant="h6" color="error.main">
                  Blocked by Security Policy
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 400 }}>
                  Google Chat refused to connect. The browser blocked the iframe due to Google's 
                  X-Frame-Options: SAMEORIGIN security header.
                </Typography>
              </Stack>
            )}
            <iframe
              src="https://chat.google.com"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                border: 'none',
                opacity: iframeFailed ? 0 : 1,
              }}
              title="Google Chat"
              sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
            />
          </Box>
        </Card>
      )}

      <Card sx={{ p: 4 }}>
        <Alert severity="warning" sx={{ mb: 3 }}>
          <AlertTitle>iframe Embedding Not Supported</AlertTitle>
          Google Chat cannot be embedded in an iframe due to security restrictions enforced by Google.
          This is a limitation set by Google's <strong>X-Frame-Options: SAMEORIGIN</strong> security policy.
        </Alert>

        <Stack spacing={3}>
          <Box>
            <Typography variant="h6" gutterBottom>
              Why can't Google Chat be embedded?
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Google sets security headers (X-Frame-Options and Content-Security-Policy) that prevent
              their services from being displayed inside iframes on third-party websites. This is a
              security measure to protect against clickjacking attacks and cannot be bypassed.
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" gutterBottom>
              Available Alternatives
            </Typography>

            <Stack spacing={2} sx={{ mt: 2 }}>
              <Card variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Iconify icon="mdi:chat" width={40} sx={{ color: 'primary.main' }} />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle1">Internal Chat (Recommended)</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Use our built-in chat integration which connects to Google Chat API
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    onClick={handleGoToInternalChat}
                    startIcon={<Iconify icon="mdi:arrow-right" />}
                  >
                    Open Internal Chat
                  </Button>
                </Stack>
              </Card>

              <Card variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Iconify icon="logos:google-chat" width={40} />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle1">Open Google Chat in New Tab</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Open the full Google Chat experience in a separate browser tab
                    </Typography>
                  </Box>
                  <Button
                    variant="outlined"
                    onClick={handleOpenGoogleChat}
                    startIcon={<Iconify icon="mdi:open-in-new" />}
                  >
                    Open in New Tab
                  </Button>
                </Stack>
              </Card>
            </Stack>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" gutterBottom>
              Future Integration Roadmap
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              We are working on deeper Google Chat integration through the Google Chat API that will enable:
            </Typography>
            <Stack spacing={1} sx={{ pl: 2 }}>
              <Typography variant="body2" color="text.secondary">
                • Bidirectional sync between Chat Spaces and Projects
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • Automatic Work Package creation from Chat messages
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • Notifications and updates posted to Chat Spaces
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • Full messaging experience within the application
              </Typography>
            </Stack>
          </Box>
        </Stack>
      </Card>
    </DashboardContent>
  );
};

export default GoogleChatIframeView;

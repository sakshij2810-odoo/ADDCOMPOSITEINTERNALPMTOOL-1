import { Typography } from '@mui/material';
import { DashboardContent } from 'src/layouts/dashboard';
import { GoogleAccountConnection } from 'src/components/google-account-connection';

export default function GoogleIntegrationsSettings() {
  return (
    <DashboardContent maxWidth="lg">
      <Typography variant="h4" sx={{ mb: { xs: 3, md: 5 } }}>
        Google Workspace Integrations
      </Typography>

      <GoogleAccountConnection 
        onConnectionChange={(connected) => {
          console.log('Google account connection status:', connected);
        }}
      />
    </DashboardContent>
  );
}

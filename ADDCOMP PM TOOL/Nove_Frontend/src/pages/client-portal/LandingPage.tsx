import { Box, Container, Typography, Card, CardContent, CardActionArea, Stack, Link as MuiLink } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import shieldOutline from '@iconify/icons-eva/shield-outline';
import peopleOutline from '@iconify/icons-eva/people-outline';

export default function ClientPortalLandingPage() {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #1a2332 0%, #0d1421 100%)',
      }}
    >
      <Container maxWidth="md">
        <Stack spacing={4} alignItems="center">
          <Box sx={{ textAlign: 'center', mb: 2 }}>
            <Box
              sx={{
                width: 80,
                height: 80,
                borderRadius: 2,
                background: 'linear-gradient(135deg, #3366FF 0%, #1939B7 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 3,
              }}
            >
              <Box
                component="span"
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 1,
                  border: '3px solid white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Box
                  component="span"
                  sx={{
                    width: 20,
                    height: 20,
                    borderRadius: 0.5,
                    bgcolor: 'white',
                  }}
                />
              </Box>
            </Box>

            <Typography
              variant="h3"
              sx={{
                color: '#3366FF',
                fontWeight: 700,
                letterSpacing: 1,
                mb: 1,
              }}
            >
              Addcomposites
            </Typography>

            <Typography
              variant="subtitle1"
              sx={{
                color: 'rgba(255,255,255,0.5)',
                letterSpacing: 3,
                textTransform: 'uppercase',
                fontSize: 12,
              }}
            >
              Project Management
            </Typography>

            <Typography
              variant="body1"
              sx={{
                color: 'rgba(255,255,255,0.7)',
                mt: 3,
              }}
            >
              Centralized Technical Command Center
            </Typography>
          </Box>

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={3}
            sx={{ width: '100%', maxWidth: 600 }}
          >
            <Card
              sx={{
                flex: 1,
                bgcolor: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 2,
                transition: 'all 0.3s',
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.05)',
                  borderColor: 'rgba(51,102,255,0.5)',
                  transform: 'translateY(-4px)',
                },
              }}
            >
              <CardActionArea
                onClick={() => navigate('/auth/login')}
                sx={{ p: 3 }}
              >
                <CardContent sx={{ textAlign: 'center' }}>
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      bgcolor: 'rgba(51,102,255,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 2,
                    }}
                  >
                    <Icon icon={shieldOutline} width={28} color="#3366FF" />
                  </Box>
                  <Typography variant="h6" sx={{ color: 'white', mb: 1 }}>
                    Admin Console
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: 'rgba(255,255,255,0.5)', mb: 2 }}
                  >
                    Addcomposites Team Only. Secure Access.
                  </Typography>
                  <MuiLink
                    component="span"
                    sx={{
                      color: '#3366FF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 0.5,
                      textDecoration: 'none',
                      '&:hover': { textDecoration: 'underline' },
                    }}
                  >
                    Sign In
                    <Icon icon="eva:arrow-forward-outline" width={18} />
                  </MuiLink>
                </CardContent>
              </CardActionArea>
            </Card>

            <Card
              sx={{
                flex: 1,
                bgcolor: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 2,
                transition: 'all 0.3s',
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.08)',
                  borderColor: 'rgba(51,102,255,0.5)',
                  transform: 'translateY(-4px)',
                },
              }}
            >
              <CardActionArea
                onClick={() => navigate('/client-portal/login')}
                sx={{ p: 3 }}
              >
                <CardContent sx={{ textAlign: 'center' }}>
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      bgcolor: 'rgba(51,102,255,0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 2,
                    }}
                  >
                    <Icon icon={peopleOutline} width={28} color="#3366FF" />
                  </Box>
                  <Typography variant="h6" sx={{ color: 'white', mb: 1 }}>
                    Customer Portal
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: 'rgba(255,255,255,0.5)', mb: 2 }}
                  >
                    Access project progress and reports.
                  </Typography>
                  <MuiLink
                    component="span"
                    sx={{
                      color: '#3366FF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 0.5,
                      textDecoration: 'none',
                      '&:hover': { textDecoration: 'underline' },
                    }}
                  >
                    Client Login
                    <Icon icon="eva:arrow-forward-outline" width={18} />
                  </MuiLink>
                </CardContent>
              </CardActionArea>
            </Card>
          </Stack>

          <Typography
            variant="body2"
            sx={{ color: 'rgba(255,255,255,0.3)', mt: 4 }}
          >
            &copy; {new Date().getFullYear()} Addcomposites. Secure System.
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}

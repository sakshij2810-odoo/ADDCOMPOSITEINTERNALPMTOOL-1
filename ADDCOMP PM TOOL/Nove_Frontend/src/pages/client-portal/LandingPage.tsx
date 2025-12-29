import { Box, Container, Typography, Card, CardContent, CardActionArea, Stack, Link as MuiLink } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { Logo } from 'src/components/logo';

export default function ClientPortalLandingPage() {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
      }}
    >
      <Container maxWidth="md">
        <Stack spacing={4} alignItems="center">
          <Box sx={{ textAlign: 'center', mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
              <Logo width={200} height={80} />
            </Box>

            <Typography
              variant="subtitle1"
              sx={{
                color: 'text.secondary',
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
                color: 'text.secondary',
                mt: 2,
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
                bgcolor: 'background.paper',
                transition: 'all 0.3s',
                '&:hover': {
                  boxShadow: 4,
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
                      bgcolor: 'primary.lighter',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 2,
                    }}
                  >
                    <Icon icon="solar:shield-bold-duotone" width={28} color="inherit" />
                  </Box>
                  <Typography variant="h6" sx={{ mb: 1 }}>
                    Admin Console
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    Addcomposites Team Only. Secure Access.
                  </Typography>
                  <MuiLink
                    component="span"
                    sx={{
                      color: 'primary.main',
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
                bgcolor: 'background.paper',
                transition: 'all 0.3s',
                '&:hover': {
                  boxShadow: 4,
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
                      bgcolor: 'primary.lighter',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 2,
                    }}
                  >
                    <Icon icon="solar:users-group-rounded-bold-duotone" width={28} />
                  </Box>
                  <Typography variant="h6" sx={{ mb: 1 }}>
                    Customer Portal
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    Access project progress and reports.
                  </Typography>
                  <MuiLink
                    component="span"
                    sx={{
                      color: 'primary.main',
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
            color="text.secondary"
            sx={{ mt: 4 }}
          >
            &copy; {new Date().getFullYear()} Addcomposites. Secure System.
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}

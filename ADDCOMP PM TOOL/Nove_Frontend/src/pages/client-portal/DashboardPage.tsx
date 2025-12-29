import { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Stack,
  AppBar,
  Toolbar,
  Button,
  LinearProgress,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import clientPortalService from 'src/services/clientPortalService';

interface SharedResource {
  share_uuid: string;
  resource_type: string;
  resource_id: number;
  display_name: string;
  progress: number;
  status: string;
  shared_at: string;
}

export default function ClientPortalDashboardPage() {
  const navigate = useNavigate();
  const [resources, setResources] = useState<SharedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const clientInfo = clientPortalService.getClientInfo();

  useEffect(() => {
    if (!clientPortalService.isAuthenticated()) {
      navigate('/client-portal/login');
      return;
    }

    fetchResources();
  }, [navigate]);

  const fetchResources = async () => {
    try {
      const result = await clientPortalService.getSharedResources();
      if (result.success) {
        setResources(result.data);
      } else {
        setError(result.error?.message || 'Failed to load resources');
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        clientPortalService.logout();
        navigate('/client-portal/login');
      } else {
        setError('Failed to load shared resources');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    clientPortalService.logout();
    navigate('/portal');
  };

  const handleViewGantt = (shareUuid: string) => {
    navigate(`/client-portal/gantt/${shareUuid}`);
  };

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'project':
        return 'eva:folder-outline';
      case 'work_package_group':
        return 'eva:layers-outline';
      case 'work_package':
        return 'eva:file-text-outline';
      default:
        return 'eva:file-outline';
    }
  };

  const getStatusColor = (status: string) => {
    const lowerStatus = status?.toLowerCase() || '';
    if (lowerStatus.includes('complet') || lowerStatus.includes('done') || lowerStatus.includes('closed')) {
      return 'success';
    }
    if (lowerStatus.includes('progress') || lowerStatus.includes('active')) {
      return 'info';
    }
    if (lowerStatus.includes('hold') || lowerStatus.includes('blocked')) {
      return 'warning';
    }
    return 'default';
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      <AppBar position="static" sx={{ bgcolor: '#1a2332' }}>
        <Toolbar>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 1,
              background: 'linear-gradient(135deg, #3366FF 0%, #1939B7 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mr: 2,
            }}
          >
            <Icon icon="eva:grid-outline" width={20} color="white" />
          </Box>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>
            Client Portal
          </Typography>
          <Typography variant="body2" sx={{ mr: 2, color: 'rgba(255,255,255,0.7)' }}>
            {clientInfo?.company_name || clientInfo?.email}
          </Typography>
          <Button
            color="inherit"
            onClick={handleLogout}
            startIcon={<Icon icon="eva:log-out-outline" />}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
              Welcome, {clientInfo?.contact_name || clientInfo?.company_name || 'Client'}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              View your shared project progress and timeline.
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : resources.length === 0 ? (
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 8 }}>
                <Icon
                  icon="eva:inbox-outline"
                  width={64}
                  style={{ color: '#ccc', marginBottom: 16 }}
                />
                <Typography variant="h6" color="text.secondary">
                  No shared resources yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Your project manager will share project updates with you soon.
                </Typography>
              </CardContent>
            </Card>
          ) : (
            <Stack spacing={2}>
              {resources.map((resource) => (
                <Card
                  key={resource.share_uuid}
                  sx={{
                    transition: 'all 0.2s',
                    '&:hover': {
                      boxShadow: 3,
                      transform: 'translateY(-2px)',
                    },
                  }}
                >
                  <CardContent>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={2}
                    >
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          borderRadius: 1,
                          bgcolor: 'primary.lighter',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon
                          icon={getResourceIcon(resource.resource_type)}
                          width={24}
                          color="#3366FF"
                        />
                      </Box>

                      <Box sx={{ flexGrow: 1 }}>
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={1}
                          sx={{ mb: 0.5 }}
                        >
                          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                            {resource.display_name}
                          </Typography>
                          <Chip
                            label={resource.resource_type.replace(/_/g, ' ')}
                            size="small"
                            variant="outlined"
                            sx={{ textTransform: 'capitalize' }}
                          />
                          {resource.status && (
                            <Chip
                              label={resource.status}
                              size="small"
                              color={getStatusColor(resource.status) as any}
                            />
                          )}
                        </Stack>

                        {resource.progress !== null && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <LinearProgress
                              variant="determinate"
                              value={resource.progress || 0}
                              sx={{ flexGrow: 1, height: 8, borderRadius: 4 }}
                            />
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{ minWidth: 45 }}
                            >
                              {resource.progress || 0}%
                            </Typography>
                          </Box>
                        )}
                      </Box>

                      <Button
                        variant="contained"
                        onClick={() => handleViewGantt(resource.share_uuid)}
                        startIcon={<Icon icon="eva:bar-chart-outline" />}
                        sx={{
                          bgcolor: '#3366FF',
                          '&:hover': { bgcolor: '#1939B7' },
                        }}
                      >
                        View Gantt
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}
        </Stack>
      </Container>
    </Box>
  );
}

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  CircularProgress,
  LinearProgress,
  Chip,
  CardActionArea,
  Alert,
  Button,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { ClientPortalLayout } from 'src/layouts/client-portal/layout';
import clientPortalService from 'src/services/clientPortalService';

interface SharedResource {
  share_uuid: string;
  resource_type: string;
  resource_id: number;
  display_name: string;
  progress: number;
  status: string;
  show_progress: boolean;
  show_dates: boolean;
  start_date: string | null;
  due_date: string | null;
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

  const getStatusColor = (status?: string) => {
    const statusLower = status?.toLowerCase() || '';
    if (statusLower.includes('complete') || statusLower.includes('done')) return 'success';
    if (statusLower.includes('progress') || statusLower.includes('active')) return 'info';
    if (statusLower.includes('hold') || statusLower.includes('blocked')) return 'warning';
    return 'default';
  };

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'project': return 'solar:folder-bold-duotone';
      case 'work_package': return 'solar:document-bold-duotone';
      case 'work_package_group': return 'solar:layers-bold-duotone';
      default: return 'solar:file-bold-duotone';
    }
  };

  if (loading) {
    return (
      <ClientPortalLayout>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      </ClientPortalLayout>
    );
  }

  return (
    <ClientPortalLayout>
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" sx={{ mb: 1 }}>
          Welcome, {clientInfo?.contact_name || clientInfo?.company_name || 'Client'}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          View your shared project progress and timeline.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {resources.length === 0 ? (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 8 }}>
              <Icon icon="solar:folder-open-bold-duotone" width={64} style={{ opacity: 0.3 }} />
              <Typography variant="h6" sx={{ mt: 2 }} color="text.secondary">
                No shared resources yet
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Your project manager will share project updates with you soon.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <Grid container spacing={3}>
            {resources.map((resource) => (
              <Grid item xs={12} sm={6} md={4} key={resource.share_uuid}>
                <Card>
                  <CardActionArea 
                    onClick={() => navigate(`/client-portal/gantt/${resource.share_uuid}`)}
                    sx={{ height: '100%' }}
                  >
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                        <Box
                          sx={{
                            width: 48,
                            height: 48,
                            borderRadius: 1.5,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: 'primary.lighter',
                            color: 'primary.main',
                          }}
                        >
                          <Icon icon={getResourceIcon(resource.resource_type)} width={28} />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle1" noWrap fontWeight={600}>
                            {resource.display_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                            {resource.resource_type.replace(/_/g, ' ')}
                          </Typography>
                        </Box>
                      </Box>

                      {resource.status && (
                        <Chip
                          label={resource.status}
                          size="small"
                          color={getStatusColor(resource.status) as any}
                          sx={{ mb: 2 }}
                        />
                      )}

                      {resource.show_progress && resource.progress !== undefined && (
                        <Box sx={{ mt: 2 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                            <Typography variant="caption" color="text.secondary">
                              Progress
                            </Typography>
                            <Typography variant="caption" fontWeight={600}>
                              {resource.progress}%
                            </Typography>
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={resource.progress}
                            sx={{ height: 6, borderRadius: 1 }}
                          />
                        </Box>
                      )}

                      {(resource.start_date || resource.due_date) && (
                        <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                          {resource.start_date && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <Icon icon="solar:calendar-add-bold-duotone" width={14} style={{ opacity: 0.6 }} />
                              <Typography variant="caption" color="text.secondary">
                                Start: <strong>{new Date(resource.start_date).toLocaleDateString()}</strong>
                              </Typography>
                            </Box>
                          )}
                          {resource.due_date && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <Icon icon="solar:calendar-mark-bold-duotone" width={14} style={{ opacity: 0.6 }} />
                              <Typography variant="caption" color="text.secondary">
                                End: <strong>{new Date(resource.due_date).toLocaleDateString()}</strong>
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      )}

                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1.5 }}>
                        <Icon icon="solar:calendar-bold-duotone" width={14} style={{ opacity: 0.5 }} />
                        <Typography variant="caption" color="text.disabled">
                          Shared {new Date(resource.shared_at).toLocaleDateString()}
                        </Typography>
                      </Box>

                      <Button
                        fullWidth
                        variant="outlined"
                        size="small"
                        sx={{ mt: 2 }}
                        startIcon={<Icon icon="solar:diagram-up-bold-duotone" width={18} />}
                      >
                        View Gantt
                      </Button>
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </ClientPortalLayout>
  );
}

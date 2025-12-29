import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Card,
  CardActionArea,
  CardContent,
  Grid,
  Chip,
  Alert,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { ClientPortalLayout } from 'src/layouts/client-portal/layout';
import clientPortalService from 'src/services/clientPortalService';

interface SharedResource {
  share_uuid: string;
  display_name: string | null;
  project_name: string;
  project_uuid: string;
  shared_at: string;
  is_active: boolean;
  visibility_config: {
    show_progress: boolean;
    show_dates: boolean;
    show_milestones: boolean;
    show_task_names: boolean;
    show_assignees: boolean;
    show_subtasks: boolean;
  };
}

export default function ClientPortalGanttListPage() {
  const navigate = useNavigate();
  const [resources, setResources] = useState<SharedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
        setError('Failed to load resources');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleViewGantt = (shareUuid: string) => {
    navigate(`/client-portal/gantt/${shareUuid}`);
  };

  if (loading) {
    return (
      <ClientPortalLayout>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </ClientPortalLayout>
    );
  }

  return (
    <ClientPortalLayout>
      <Typography variant="h4" gutterBottom>
        Gantt Views
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Select a project to view its timeline.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {resources.length === 0 ? (
        <Card sx={{ p: 6, textAlign: 'center' }}>
          <Icon
            icon="solar:calendar-bold-duotone"
            width={64}
            style={{ opacity: 0.3 }}
          />
          <Typography variant="h6" color="text.secondary" sx={{ mt: 2 }}>
            No shared resources yet
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Your project manager will share project timelines with you soon.
          </Typography>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {resources.map((resource) => (
            <Grid item xs={12} sm={6} md={4} key={resource.share_uuid}>
              <Card>
                <CardActionArea onClick={() => handleViewGantt(resource.share_uuid)}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          borderRadius: 1.5,
                          bgcolor: 'primary.lighter',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon
                          icon="solar:diagram-up-bold-duotone"
                          width={28}
                          color="primary"
                        />
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="subtitle1" noWrap>
                          {resource.display_name || resource.project_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap>
                          {resource.project_name}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                      {resource.visibility_config.show_progress && (
                        <Chip label="Progress" size="small" variant="outlined" />
                      )}
                      {resource.visibility_config.show_dates && (
                        <Chip label="Dates" size="small" variant="outlined" />
                      )}
                      {resource.visibility_config.show_subtasks && (
                        <Chip label="Subtasks" size="small" variant="outlined" />
                      )}
                    </Box>

                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                      Shared on {new Date(resource.shared_at).toLocaleDateString()}
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </ClientPortalLayout>
  );
}

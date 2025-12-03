import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  Typography,
  Grid,
  LinearProgress,
  Chip,
  Stack,
  Divider,
  alpha,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Person as PersonIcon,
  Visibility as PublicIcon,
  VisibilityOff as PrivateIcon,
  CheckCircle as ActiveIcon,
  Archive as ArchivedIcon,
  Pause as OnHoldIcon,
  Timeline as ActivityIcon,
} from '@mui/icons-material';
import axios from 'axios';
import { Project } from 'src/services/openProjectService';

interface Activity {
  id: number;
  activity_uuid: string;
  action: string;
  entity_type: string;
  user_name?: string;
  created_at: string;
  changes?: any;
}

interface ProjectOverviewTabProps {
  project: Project;
  onRefresh: () => void;
}

const getStatusConfig = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'active':
      return { label: 'Active', color: 'success', icon: <ActiveIcon /> };
    case 'archived':
      return { label: 'Archived', color: 'default', icon: <ArchivedIcon /> };
    case 'on_hold':
      return { label: 'On Hold', color: 'warning', icon: <OnHoldIcon /> };
    default:
      return { label: status || 'Unknown', color: 'default', icon: null };
  }
};

export const ProjectOverviewTab: React.FC<ProjectOverviewTabProps> = ({ project }) => {
  const statusConfig = getStatusConfig(project.status || '');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(true);

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const response = await axios.get('/api/v1/openproject/activities', {
          params: { project_id: project.id, limit: 5 },
        });
        setActivities(response.data.data || []);
      } catch (error) {
        console.error('Error fetching activities:', error);
        setActivities([]);
      } finally {
        setLoadingActivities(false);
      }
    };

    if (project.id) {
      fetchActivities();
    }
  }, [project.id]);

  return (
    <Box>
      <Grid container spacing={3}>
        {/* Main Content */}
        <Grid item xs={12} md={8}>
          {/* Project Summary Card */}
          <Card sx={{ p: 3, mb: 3 }}>
            <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
              <Typography variant="h6">
                Project Information
              </Typography>
            </Stack>
            
            <Stack spacing={2}>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                  Identifier
                </Typography>
                <Chip 
                  label={project.identifier || project.name} 
                  size="small" 
                  variant="outlined"
                  sx={{ fontFamily: 'monospace' }}
                />
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                  Status
                </Typography>
                <Chip 
                  icon={statusConfig.icon || undefined}
                  label={statusConfig.label} 
                  size="small" 
                  color={statusConfig.color as any}
                />
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                  Visibility
                </Typography>
                <Chip 
                  icon={project.is_public ? <PublicIcon /> : <PrivateIcon />}
                  label={project.is_public ? 'Public' : 'Private'} 
                  size="small" 
                  variant="outlined"
                />
              </Box>
            </Stack>
          </Card>

          {/* Description Card */}
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Description
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
              {project.description || 'No description provided.'}
            </Typography>
          </Card>
        </Grid>

        {/* Sidebar */}
        <Grid item xs={12} md={4}>
          {/* Progress Card */}
          <Card sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Progress
            </Typography>
            <Box sx={{ mb: 2 }}>
              <LinearProgress 
                variant="determinate" 
                value={project.progress || 0} 
                sx={{ 
                  height: 10, 
                  borderRadius: 1,
                  bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
                }}
              />
              <Typography variant="h6" color="primary" sx={{ mt: 1, textAlign: 'center' }}>
                {project.progress || 0}%
              </Typography>
            </Box>
          </Card>

          {/* Stats Card */}
          <Card sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Statistics
            </Typography>
            <Stack spacing={2}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Work Packages
                </Typography>
                <Chip 
                  label={project.work_packages_count || 0} 
                  size="small" 
                  color="primary"
                  variant="outlined"
                />
              </Box>
              <Divider />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Team Members
                </Typography>
                <Chip 
                  label={project.members_count || 0} 
                  size="small" 
                  color="info"
                  variant="outlined"
                />
              </Box>
            </Stack>
          </Card>

          {/* Details Card */}
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Details
            </Typography>
            <Stack spacing={2}>
              {project.start_date && (
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                    <CalendarIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="caption" color="text.secondary">
                      Start Date
                    </Typography>
                  </Stack>
                  <Typography variant="body2" sx={{ pl: 3 }}>
                    {new Date(project.start_date).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </Typography>
                </Box>
              )}
              
              {project.due_date && (
                <>
                  <Divider />
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                      <CalendarIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="caption" color="text.secondary">
                        Due Date
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ pl: 3 }}>
                      {new Date(project.due_date).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </Typography>
                  </Box>
                </>
              )}

              {project.created_by_name && (
                <>
                  <Divider />
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                      <PersonIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="caption" color="text.secondary">
                        Created By
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ pl: 3 }}>
                      {project.created_by_name}
                    </Typography>
                  </Box>
                </>
              )}

              {project.create_ts && (
                <>
                  <Divider />
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                      <CalendarIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="caption" color="text.secondary">
                        Created On
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ pl: 3 }}>
                      {new Date(project.create_ts).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </Typography>
                  </Box>
                </>
              )}

              {project.update_ts && (
                <>
                  <Divider />
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                      <CalendarIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="caption" color="text.secondary">
                        Last Updated
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ pl: 3 }}>
                      {new Date(project.update_ts).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </Typography>
                  </Box>
                </>
              )}
            </Stack>
          </Card>
        </Grid>

        {/* Recent Activity - Full Width */}
        <Grid item xs={12}>
          <Card sx={{ p: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <ActivityIcon />
              <Typography variant="h6">
                Recent Activity
              </Typography>
            </Stack>
            
            {loadingActivities ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                <CircularProgress size={24} />
              </Box>
            ) : activities.length > 0 ? (
              <List>
                {activities.map((activity, index) => (
                  <React.Fragment key={activity.activity_uuid}>
                    <ListItem alignItems="flex-start" sx={{ px: 0 }}>
                      <ListItemText
                        primary={
                          <Typography variant="body2">
                            <strong>{activity.user_name || 'Unknown'}</strong>{' '}
                            {activity.action} {activity.entity_type.toLowerCase()}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary">
                            {new Date(activity.created_at).toLocaleString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </Typography>
                        }
                      />
                    </ListItem>
                    {index < activities.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            ) : (
              <Box 
                sx={{ 
                  p: 4, 
                  textAlign: 'center',
                  bgcolor: (theme) => alpha(theme.palette.grey[500], 0.04),
                  borderRadius: 1,
                }}
              >
                <ActivityIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  No recent activity in this project
                </Typography>
                <Typography variant="caption" color="text.disabled" sx={{ mt: 0.5, display: 'block' }}>
                  Activity will appear here as team members create and update work packages
                </Typography>
              </Box>
            )}
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

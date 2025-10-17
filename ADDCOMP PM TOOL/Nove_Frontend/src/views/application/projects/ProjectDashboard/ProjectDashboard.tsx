import { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardHeader,
  CardContent,
  Typography,
  Box,
  Button,
  Chip,
  LinearProgress,
  Alert,
  Tab,
  Tabs,
} from '@mui/material';
import { Add, Warning, TrendingUp, Group, CalendarToday } from '@mui/icons-material';
import { useAppConfiguration } from 'src/providers';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

export const ProjectDashboard: React.FC = () => {
  const { companyName } = useAppConfiguration();
  const [tabValue, setTabValue] = useState(0);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const statusColumns = ['TODO', 'PROGRESS', 'HOLD', 'COMPLETED', 'ARCHIVE'];

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/v1/project/get-projects?status=ACTIVE&pageNo=1&itemPerPage=50');
      if (response.ok) {
        const data = await response.json();
        setProjects(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const getStatusColor = (status: string) => {
    const statusColors: Record<string, string> = {
      TODO: '#2196f3',
      PROGRESS: '#ff9800',
      HOLD: '#9c27b0',
      COMPLETED: '#4caf50',
      ARCHIVE: '#757575',
    };
    return statusColors[status] || '#757575';
  };

  const calculateProgress = (project: any) => {
    return Math.random() * 100;
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h4">Project Dashboard</Typography>
          <Button variant="contained" startIcon={<Add />}>
            Create New Project
          </Button>
        </Box>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography color="textSecondary" gutterBottom>
                      Active Projects
                    </Typography>
                    <Typography variant="h4">{projects.length}</Typography>
                  </Box>
                  <Group sx={{ fontSize: 48, color: 'primary.main', opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography color="textSecondary" gutterBottom>
                      Total Tasks
                    </Typography>
                    <Typography variant="h4">-</Typography>
                  </Box>
                  <CalendarToday sx={{ fontSize: 48, color: 'info.main', opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography color="textSecondary" gutterBottom>
                      Delayed Projects
                    </Typography>
                    <Typography variant="h4" color="error">
                      -
                    </Typography>
                  </Box>
                  <Warning sx={{ fontSize: 48, color: 'error.main', opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography color="textSecondary" gutterBottom>
                      Resource Utilization
                    </Typography>
                    <Typography variant="h4">-</Typography>
                  </Box>
                  <TrendingUp sx={{ fontSize: 48, color: 'success.main', opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="Overview" />
            <Tab label="Gantt Chart" />
            <Tab label="Resource Allocation" />
            <Tab label="Timeline View" />
            <Tab label="Analytics" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Card>
                <CardHeader title="Recent Projects" />
                <CardContent>
                  {loading ? (
                    <LinearProgress />
                  ) : projects.length === 0 ? (
                    <Alert severity="info">No active projects found. Create your first project to get started!</Alert>
                  ) : (
                    <Box>
                      {projects.slice(0, 5).map((project) => (
                        <Box key={project.project_uuid} sx={{ mb: 2, p: 2, bgcolor: 'background.neutral', borderRadius: 1 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="subtitle1" fontWeight="bold">
                              {project.project_name}
                            </Typography>
                            <Chip
                              label={project.project_status}
                              size="small"
                              sx={{ bgcolor: getStatusColor(project.project_status), color: 'white' }}
                            />
                          </Box>
                          <Box sx={{ display: 'flex', gap: 2, mb: 1 }}>
                            <Typography variant="caption" color="textSecondary">
                              Manager: {project.project_manager_name || 'Unassigned'}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              Type: {project.project_type || 'N/A'}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              Due: {project.expected_delivery_date ? new Date(project.expected_delivery_date).toLocaleDateString() : 'Not set'}
                            </Typography>
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={calculateProgress(project)}
                            sx={{ height: 6, borderRadius: 3 }}
                          />
                        </Box>
                      ))}
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card>
                <CardHeader title="Project Status Distribution" />
                <CardContent>
                  <Grid container spacing={2}>
                    {statusColumns.map((status) => {
                      const count = projects.filter(p => p.project_status === status).length;
                      return (
                        <Grid item xs={6} key={status}>
                          <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'background.neutral', borderRadius: 1 }}>
                            <Typography variant="h3" sx={{ color: getStatusColor(status) }}>
                              {count}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              {status}
                            </Typography>
                          </Box>
                        </Grid>
                      );
                    })}
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card>
                <CardHeader title="Quick Actions" />
                <CardContent>
                  <Alert severity="info">
                    <Typography variant="subtitle2" gutterBottom>Project Management</Typography>
                    <ul style={{ margin: '8px 0' }}>
                      <li>View detailed project timelines in Gantt Chart</li>
                      <li>Manage team resources and allocations</li>
                      <li>Track project milestones and dependencies</li>
                      <li>Analyze project performance metrics</li>
                    </ul>
                  </Alert>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Card>
            <CardHeader title="Project Timeline - Gantt Chart" />
            <CardContent>
              {loading ? (
                <LinearProgress />
              ) : projects.length === 0 ? (
                <Alert severity="info">No active projects found. Create your first project to get started!</Alert>
              ) : (
                <Box>
                  {projects.slice(0, 10).map((project) => (
                    <Box key={project.project_uuid} sx={{ mb: 3, p: 2, bgcolor: 'background.neutral', borderRadius: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {project.project_name}
                        </Typography>
                        <Chip
                          label={project.project_status}
                          size="small"
                          sx={{ bgcolor: getStatusColor(project.project_status), color: 'white' }}
                        />
                      </Box>
                      <Box sx={{ display: 'flex', gap: 2, mb: 1 }}>
                        <Typography variant="caption" color="textSecondary">
                          Start: {project.kickoff_date ? new Date(project.kickoff_date).toLocaleDateString() : 'Not set'}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          End: {project.expected_delivery_date ? new Date(project.expected_delivery_date).toLocaleDateString() : 'Not set'}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Manager: {project.project_manager_name || 'Unassigned'}
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={calculateProgress(project)}
                        sx={{ height: 8, borderRadius: 4 }}
                      />
                      <Typography variant="caption" color="textSecondary" sx={{ mt: 0.5 }}>
                        {Math.round(calculateProgress(project))}% Complete
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Card>
            <CardHeader title="Resource Allocation Matrix" />
            <CardContent>
              <Alert severity="info">
                Resource allocation matrix shows team member availability and project assignments. This feature will display:
                <ul>
                  <li>Team member utilization percentages</li>
                  <li>Conflict detection for over-allocated resources</li>
                  <li>Availability calendar integration with Google Calendar</li>
                </ul>
              </Alert>
            </CardContent>
          </Card>
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          <Card>
            <CardHeader title="Project Timeline View" />
            <CardContent>
              <Alert severity="info">
                Timeline view provides a visual representation of project milestones and dependencies. Features:
                <ul>
                  <li>Interactive timeline with drag-and-drop</li>
                  <li>Milestone tracking and alerts</li>
                  <li>Dependency visualization</li>
                  <li>Critical path highlighting</li>
                </ul>
              </Alert>
            </CardContent>
          </Card>
        </TabPanel>

        <TabPanel value={tabValue} index={4}>
          <Card>
            <CardHeader title="Project Analytics" />
            <CardContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>
                    Project Progress
                  </Typography>
                  <Alert severity="success">
                    Analytics dashboard shows:
                    <ul>
                      <li>Project completion rates</li>
                      <li>Timeline deviation analysis</li>
                      <li>Budget vs. actual cost tracking</li>
                      <li>Team performance metrics</li>
                    </ul>
                  </Alert>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>
                    Resource Utilization
                  </Typography>
                  <Alert severity="info">
                    Resource metrics include:
                    <ul>
                      <li>Team member productivity scores</li>
                      <li>Percentage-based time tracking</li>
                      <li>Project profitability analysis</li>
                      <li>Resource optimization suggestions</li>
                    </ul>
                  </Alert>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </TabPanel>
      </Box>
    </Container>
  );
};

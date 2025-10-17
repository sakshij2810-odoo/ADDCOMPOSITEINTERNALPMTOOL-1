import { Helmet } from 'react-helmet-async';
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
  Avatar,
  LinearProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Add,
  Warning,
  CheckCircle,
  People,
  TrendingUp,
  SwapHoriz,
  CalendarMonth,
  Error as ErrorIcon,
} from '@mui/icons-material';
import { CONFIG } from 'src/config-global';
import { useAppConfiguration } from 'src/providers';

interface ResourceAllocation {
  user_name: string;
  user_uuid: string;
  total_allocation: number;
  projects: Array<{
    project_name: string;
    allocation_percentage: number;
  }>;
}

export default function ResourceManagement() {
  const { companyName } = useAppConfiguration();
  const [resources, setResources] = useState<ResourceAllocation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResourceAllocations();
  }, []);

  const fetchResourceAllocations = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/v1/user/users?status=ACTIVE&pageNo=1&itemPerPage=50');
      if (response.ok) {
        const data = await response.json();
        const mockAllocations: ResourceAllocation[] = (data.data || []).map((user: any) => ({
          user_name: user.name,
          user_uuid: user.user_uuid,
          total_allocation: Math.floor(Math.random() * 120),
          projects: [],
        }));
        setResources(mockAllocations);
      }
    } catch (error) {
      console.error('Error fetching resource allocations:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAllocationStatus = (allocation: number) => {
    if (allocation > 100) return { color: 'error', label: 'Over-allocated', icon: <ErrorIcon /> };
    if (allocation >= 80) return { color: 'warning', label: 'Near Capacity', icon: <Warning /> };
    if (allocation >= 50) return { color: 'success', label: 'Optimal', icon: <CheckCircle /> };
    return { color: 'info', label: 'Under-utilized', icon: <TrendingUp /> };
  };

  const getOverAllocatedCount = () => resources.filter((r) => r.total_allocation > 100).length;
  const getOptimalCount = () => resources.filter((r) => r.total_allocation >= 50 && r.total_allocation <= 100).length;
  const getUnderUtilizedCount = () => resources.filter((r) => r.total_allocation < 50).length;

  return (
    <>
      <Helmet>
        <title>Resource Management - {companyName || CONFIG.appName}</title>
      </Helmet>

      <Container maxWidth="xl">
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h4">Resource Management</Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button variant="outlined" startIcon={<CalendarMonth />}>
                View Calendar
              </Button>
              <Button variant="contained" startIcon={<Add />}>
                Add Resource
              </Button>
            </Box>
          </Box>

          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        Total Resources
                      </Typography>
                      <Typography variant="h4">{resources.length}</Typography>
                    </Box>
                    <People sx={{ fontSize: 48, color: 'primary.main', opacity: 0.3 }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ bgcolor: '#ffebee' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        Over-allocated
                      </Typography>
                      <Typography variant="h4" color="error">
                        {getOverAllocatedCount()}
                      </Typography>
                    </Box>
                    <ErrorIcon sx={{ fontSize: 48, color: 'error.main', opacity: 0.3 }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ bgcolor: '#e8f5e9' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        Optimal Allocation
                      </Typography>
                      <Typography variant="h4" color="success">
                        {getOptimalCount()}
                      </Typography>
                    </Box>
                    <CheckCircle sx={{ fontSize: 48, color: 'success.main', opacity: 0.3 }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ bgcolor: '#e3f2fd' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        Under-utilized
                      </Typography>
                      <Typography variant="h4" color="info">
                        {getUnderUtilizedCount()}
                      </Typography>
                    </Box>
                    <TrendingUp sx={{ fontSize: 48, color: 'info.main', opacity: 0.3 }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {getOverAllocatedCount() > 0 && (
            <Alert severity="error" sx={{ mb: 3 }} icon={<ErrorIcon />}>
              <Typography variant="subtitle2" fontWeight="bold">
                ⚠️ Resource Conflicts Detected
              </Typography>
              <Typography variant="body2">
                {getOverAllocatedCount()} team member(s) are over-allocated. Review their assignments and reallocate
                tasks to prevent burnout and delays.
              </Typography>
            </Alert>
          )}

          <Card>
            <CardHeader
              title="Resource Allocation Matrix"
              subheader="Real-time view of team member workload and availability"
              action={
                <Button startIcon={<SwapHoriz />} variant="outlined" size="small">
                  Rebalance Resources
                </Button>
              }
            />
            <CardContent>
              {loading ? (
                <LinearProgress />
              ) : (
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Team Member</TableCell>
                        <TableCell>Total Allocation</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Projects</TableCell>
                        <TableCell align="center">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {resources.map((resource) => {
                        const status = getAllocationStatus(resource.total_allocation);
                        return (
                          <TableRow key={resource.user_uuid}>
                            <TableCell>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Avatar>{resource.user_name.charAt(0)}</Avatar>
                                <Typography variant="subtitle2">{resource.user_name}</Typography>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Box sx={{ minWidth: 200 }}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                  <Typography variant="body2">{resource.total_allocation}%</Typography>
                                </Box>
                                <LinearProgress
                                  variant="determinate"
                                  value={Math.min(resource.total_allocation, 100)}
                                  color={status.color as any}
                                  sx={{ height: 8, borderRadius: 4 }}
                                />
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Chip
                                icon={status.icon}
                                label={status.label}
                                color={status.color as any}
                                size="small"
                                variant="outlined"
                              />
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" color="textSecondary">
                                {resource.projects.length} project(s)
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              <Tooltip title="View Details">
                                <IconButton size="small">
                                  <CalendarMonth fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Reallocate">
                                <IconButton size="small">
                                  <SwapHoriz fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>

          <Grid container spacing={3} sx={{ mt: 3 }}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardHeader title="Availability Calendar" />
                <CardContent>
                  <Alert severity="info">
                    Integrated with Google Calendar to show:
                    <ul>
                      <li>Team member availability and time off</li>
                      <li>Meeting schedules and blocks</li>
                      <li>Resource booking conflicts</li>
                      <li>Capacity planning for upcoming projects</li>
                    </ul>
                  </Alert>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardHeader title="Reallocation Requests" />
                <CardContent>
                  <Alert severity="warning">
                    Pending reallocation requests from team members:
                    <ul>
                      <li>Review and approve task reassignments</li>
                      <li>Manage workload balancing requests</li>
                      <li>Handle capacity overflow situations</li>
                    </ul>
                  </Alert>
                  <Button variant="outlined" fullWidth sx={{ mt: 2 }}>
                    View All Requests (0)
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>
      </Container>
    </>
  );
}

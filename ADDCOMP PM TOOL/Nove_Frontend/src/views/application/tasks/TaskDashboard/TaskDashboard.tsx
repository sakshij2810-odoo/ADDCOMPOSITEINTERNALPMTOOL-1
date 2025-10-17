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
  IconButton,
  Tab,
  Tabs,
  Paper,
  Divider,
  Avatar,
  LinearProgress,
  Alert,
} from '@mui/material';
import {
  Add,
  PlayArrow,
  CheckCircle,
  Person,
  Folder,
  MoreVert,
} from '@mui/icons-material';
import { useAppConfiguration } from 'src/providers';

interface Task {
  task_module_wise_uuid: string;
  title: string;
  description: string;
  status: string;
  task_priority: string;
  assigned_to_name: string;
  due_date: string;
  module_name: string;
}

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

export const TaskDashboard: React.FC = () => {
  const { companyName } = useAppConfiguration();
  const [tabValue, setTabValue] = useState(0);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const statusColumns = ['TODO', 'PROGRESS', 'HOLD', 'COMPLETED', 'ARCHIVE'];

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/v1/task/get-task-list?pageNo=1&itemPerPage=100');
      if (response.ok) {
        const data = await response.json();
        setTasks(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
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

  const getPriorityColor = (priority: string) => {
    const priorityColors: Record<string, string> = {
      HIGH: '#f44336',
      MEDIUM: '#ff9800',
      LOW: '#4caf50',
    };
    return priorityColors[priority] || '#757575';
  };

  const getTasksByStatus = (status: string) => {
    return tasks.filter((task) => task.status === status);
  };

  const getDailyTasks = () => {
    return tasks.filter((task) => task.status === 'PROGRESS').slice(0, 3);
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h4">Task Dashboard</Typography>
          <Button variant="contained" startIcon={<Add />}>
            Create New Task
          </Button>
        </Box>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Tasks
                </Typography>
                <Typography variant="h4">{tasks.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ bgcolor: '#e3f2fd' }}>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  To Do
                </Typography>
                <Typography variant="h4">{getTasksByStatus('TODO').length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ bgcolor: '#fff3e0' }}>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  In Progress
                </Typography>
                <Typography variant="h4">{getTasksByStatus('PROGRESS').length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ bgcolor: '#e8f5e9' }}>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Completed
                </Typography>
                <Typography variant="h4">{getTasksByStatus('COMPLETED').length}</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="Overview" />
            <Tab label="Kanban Board" />
            <Tab label="Daily Tasks (1-3)" />
            <Tab label="Calendar View" />
            <Tab label="Task List" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Card>
                <CardHeader title="Recent Tasks" />
                <CardContent>
                  {loading ? (
                    <LinearProgress />
                  ) : tasks.length === 0 ? (
                    <Alert severity="info">No tasks found. Create your first task to get started!</Alert>
                  ) : (
                    <Box>
                      {tasks.slice(0, 5).map((task) => (
                        <Box key={task.task_module_wise_uuid} sx={{ mb: 2, p: 2, bgcolor: 'background.neutral', borderRadius: 1 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="subtitle1" fontWeight="bold">
                              {task.title}
                            </Typography>
                            <Chip
                              label={task.task_priority || 'MEDIUM'}
                              size="small"
                              sx={{ bgcolor: getPriorityColor(task.task_priority), color: 'white' }}
                            />
                          </Box>
                          <Box sx={{ display: 'flex', gap: 2, mb: 1 }}>
                            <Typography variant="caption" color="textSecondary">
                              Assigned: {task.assigned_to_name || 'Unassigned'}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              Status: {task.status}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              Due: {task.due_date ? new Date(task.due_date).toLocaleDateString() : 'Not set'}
                            </Typography>
                          </Box>
                        </Box>
                      ))}
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card>
                <CardHeader title="Task Status Overview" />
                <CardContent>
                  <Grid container spacing={2}>
                    {statusColumns.map((status) => {
                      const count = getTasksByStatus(status).length;
                      return (
                        <Grid item xs={6} md={4} key={status}>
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
                <CardHeader title="Daily Focus" />
                <CardContent>
                  <Alert severity="success">
                    <Typography variant="subtitle2" gutterBottom>Today's Priority Tasks</Typography>
                    <Typography variant="body2">
                      You have {getDailyTasks().length} task(s) in progress. Focus on completing 1-3 tasks per day for maximum productivity.
                    </Typography>
                    <Box sx={{ mt: 2 }}>
                      {getDailyTasks().map((task, idx) => (
                        <Typography key={task.task_module_wise_uuid} variant="body2" sx={{ mt: 1 }}>
                          • {task.title}
                        </Typography>
                      ))}
                    </Box>
                  </Alert>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {loading ? (
            <LinearProgress />
          ) : (
            <Box sx={{ overflowX: 'auto' }}>
              <Box sx={{ display: 'flex', gap: 2, minWidth: 'fit-content' }}>
                {statusColumns.map((status) => (
                  <Paper
                    key={status}
                    sx={{
                      minWidth: 300,
                      maxWidth: 350,
                      bgcolor: '#f5f5f5',
                      p: 2,
                      borderRadius: 1,
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box
                          sx={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            bgcolor: getStatusColor(status),
                          }}
                        />
                        <Typography variant="subtitle1" fontWeight="600">
                          {status}
                        </Typography>
                        <Chip 
                          label={getTasksByStatus(status).length} 
                          size="small"
                          sx={{
                            bgcolor: 'rgba(0, 0, 0, 0.08)',
                            fontWeight: 700,
                          }}
                        />
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {getTasksByStatus(status).length === 0 ? (
                        <Typography variant="body2" color="textSecondary" textAlign="center" sx={{ py: 4 }}>
                          No tasks
                        </Typography>
                      ) : (
                        getTasksByStatus(status).map((task) => (
                          <Card key={task.task_module_wise_uuid} elevation={2}>
                            <CardContent>
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                <Chip
                                  label={task.task_priority || 'MEDIUM'}
                                  size="small"
                                  sx={{
                                    bgcolor: getPriorityColor(task.task_priority),
                                    color: 'white',
                                  }}
                                />
                                <IconButton size="small">
                                  <MoreVert fontSize="small" />
                                </IconButton>
                              </Box>

                              <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 1 }}>
                                {task.title}
                              </Typography>

                              {task.description && (
                                <Typography variant="caption" color="textSecondary" sx={{ mb: 2, display: 'block' }}>
                                  {task.description.length > 100
                                    ? `${task.description.substring(0, 100)}...`
                                    : task.description}
                                </Typography>
                              )}

                              <Divider sx={{ my: 1 }} />

                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                                  {task.assigned_to_name && (
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                      <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>
                                        {task.assigned_to_name.charAt(0)}
                                      </Avatar>
                                    </Box>
                                  )}
                                  {task.module_name && (
                                    <Chip icon={<Folder />} label={task.module_name} size="small" variant="outlined" />
                                  )}
                                </Box>
                                {task.due_date && (
                                  <Typography variant="caption" color="textSecondary">
                                    {new Date(task.due_date).toLocaleDateString()}
                                  </Typography>
                                )}
                              </Box>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </Box>
                  </Paper>
                ))}
              </Box>
            </Box>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Card>
            <CardHeader
              title="Daily Tasks (Core PRD Feature)"
              subheader="Maximum 1-3 tasks per day for focused work"
            />
            <CardContent>
              {loading ? (
                <LinearProgress />
              ) : getDailyTasks().length === 0 ? (
                <Alert severity="info">
                  No tasks in progress. Your daily tasks (1-3 max) will appear here for focused execution.
                </Alert>
              ) : (
                <Grid container spacing={3}>
                  {getDailyTasks().map((task, index) => (
                    <Grid item xs={12} md={4} key={task.task_module_wise_uuid}>
                      <Card elevation={3}>
                        <CardContent>
                          <Typography variant="overline" color="primary">
                            Task {index + 1} of {getDailyTasks().length}
                          </Typography>
                          <Typography variant="h6" sx={{ my: 1 }}>
                            {task.title}
                          </Typography>
                          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                            {task.description}
                          </Typography>

                          <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                            <Chip label={task.task_priority} size="small" color="primary" />
                            {task.module_name && <Chip icon={<Folder />} label={task.module_name} size="small" />}
                          </Box>

                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button variant="outlined" startIcon={<PlayArrow />} fullWidth>
                              Start Timer
                            </Button>
                            <Button variant="contained" startIcon={<CheckCircle />} fullWidth color="success">
                              Complete
                            </Button>
                          </Box>

                          <Button variant="text" fullWidth sx={{ mt: 1 }} size="small">
                            Request Reallocation
                          </Button>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </CardContent>
          </Card>
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          <Card>
            <CardHeader title="Calendar View" />
            <CardContent>
              <Alert severity="info">
                Calendar view will integrate with Google Calendar to show:
                <ul>
                  <li>Task deadlines and schedules</li>
                  <li>Team member availability</li>
                  <li>Meeting times and blocks</li>
                  <li>Resource allocation conflicts</li>
                </ul>
              </Alert>
            </CardContent>
          </Card>
        </TabPanel>

        <TabPanel value={tabValue} index={4}>
          <Card>
            <CardHeader title="All Tasks" />
            <CardContent>
              {loading ? (
                <LinearProgress />
              ) : tasks.length === 0 ? (
                <Alert severity="info">No tasks found</Alert>
              ) : (
                <Box>
                  {tasks.map((task) => (
                    <Box
                      key={task.task_module_wise_uuid}
                      sx={{
                        p: 2,
                        mb: 1,
                        bgcolor: 'background.neutral',
                        borderRadius: 1,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {task.title}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                          <Chip
                            label={task.status}
                            size="small"
                            sx={{ bgcolor: getStatusColor(task.status), color: 'white' }}
                          />
                          <Chip label={task.task_priority} size="small" />
                          {task.assigned_to_name && <Chip icon={<Person />} label={task.assigned_to_name} size="small" />}
                        </Box>
                      </Box>
                      <Box>
                        {task.due_date && (
                          <Typography variant="caption" color="textSecondary">
                            Due: {new Date(task.due_date).toLocaleDateString()}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </TabPanel>
      </Box>
    </Container>
  );
};

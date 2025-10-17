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
  LinearProgress,
  Alert,
  Avatar,
  Divider,
  IconButton,
  TextField,
} from '@mui/material';
import {
  PlayArrow,
  Pause,
  Stop,
  CheckCircle,
  SkipNext,
  SwapHoriz,
  Timer,
  Description,
  Folder,
  Person,
} from '@mui/icons-material';
import { CONFIG } from 'src/config-global';
import { useAppConfiguration } from 'src/providers';

interface DailyTask {
  task_module_wise_uuid: string;
  title: string;
  description: string;
  status: string;
  task_priority: string;
  assigned_to_name: string;
  due_date: string;
  module_name: string;
  time_spent?: number;
}

export default function DailyTasksView() {
  const { companyName } = useAppConfiguration();
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [timerActive, setTimerActive] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchDailyTasks();
  }, []);

  const fetchDailyTasks = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/v1/task/get-task-list?pageNo=1&itemPerPage=3');
      if (response.ok) {
        const data = await response.json();
        const inProgressTasks = (data.data || []).filter((task: any) => task.status === 'PROGRESS').slice(0, 3);
        setTasks(inProgressTasks);
      }
    } catch (error) {
      console.error('Error fetching daily tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTimer = (taskId: string) => {
    setTimerActive(taskId);
  };

  const handleStopTimer = () => {
    setTimerActive(null);
  };

  const handleCompleteTask = async (taskId: string) => {
    setTasks(tasks.filter((t) => t.task_module_wise_uuid !== taskId));
  };

  const handleSkipTask = (taskId: string) => {
    setTasks(tasks.filter((t) => t.task_module_wise_uuid !== taskId));
  };

  const handleRequestReallocation = (taskId: string) => {
    console.log('Request reallocation for task:', taskId);
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      HIGH: '#f44336',
      MEDIUM: '#ff9800',
      LOW: '#4caf50',
    };
    return colors[priority] || '#757575';
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <LinearProgress />
      </Container>
    );
  }

  return (
    <>
      <Helmet>
        <title>Daily Tasks - {companyName || CONFIG.appName}</title>
      </Helmet>

      <Container maxWidth="lg">
        <Box sx={{ mt: 4, mb: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h3" gutterBottom>
              Your Daily Tasks
            </Typography>
            <Typography variant="subtitle1" color="textSecondary">
              Focus on completing 1-3 tasks today for maximum productivity
            </Typography>
          </Box>

          {tasks.length === 0 ? (
            <Alert severity="success" sx={{ mb: 3 }}>
              <Typography variant="h6">🎉 Great job!</Typography>
              <Typography>
                You have no tasks in progress today. Check with your project manager for new assignments or take a
                well-deserved break!
              </Typography>
            </Alert>
          ) : (
            <>
              <Alert severity="info" sx={{ mb: 3 }}>
                <Typography variant="subtitle2">
                  📋 You have {tasks.length} task{tasks.length > 1 ? 's' : ''} to complete today
                </Typography>
                <Typography variant="caption">
                  Use the timer to track your time and mark tasks complete when done. Need help? Request a
                  reallocation.
                </Typography>
              </Alert>

              <Grid container spacing={3}>
                {tasks.map((task, index) => (
                  <Grid item xs={12} md={tasks.length === 1 ? 12 : tasks.length === 2 ? 6 : 4} key={task.task_module_wise_uuid}>
                    <Card
                      elevation={4}
                      sx={{
                        height: '100%',
                        border: timerActive === task.task_module_wise_uuid ? '2px solid' : 'none',
                        borderColor: 'primary.main',
                      }}
                    >
                      <CardHeader
                        avatar={
                          <Avatar sx={{ bgcolor: getPriorityColor(task.task_priority) }}>
                            {index + 1}
                          </Avatar>
                        }
                        action={
                          <Chip
                            label={task.task_priority || 'MEDIUM'}
                            size="small"
                            sx={{ bgcolor: getPriorityColor(task.task_priority), color: 'white' }}
                          />
                        }
                        title={
                          <Typography variant="overline" color="primary">
                            Task {index + 1} of {tasks.length}
                          </Typography>
                        }
                      />

                      <CardContent>
                        <Typography variant="h5" gutterBottom fontWeight="bold">
                          {task.title}
                        </Typography>

                        {task.description && (
                          <Box sx={{ mb: 2 }}>
                            <Typography variant="body2" color="textSecondary">
                              {task.description}
                            </Typography>
                          </Box>
                        )}

                        <Divider sx={{ my: 2 }} />

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                          {task.module_name && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Folder fontSize="small" color="action" />
                              <Typography variant="caption">Project: {task.module_name}</Typography>
                            </Box>
                          )}

                          {task.assigned_to_name && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Person fontSize="small" color="action" />
                              <Typography variant="caption">Assigned to: {task.assigned_to_name}</Typography>
                            </Box>
                          )}

                          {task.due_date && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Timer fontSize="small" color="action" />
                              <Typography variant="caption">
                                Due: {new Date(task.due_date).toLocaleDateString()}
                              </Typography>
                            </Box>
                          )}
                        </Box>

                        <Box
                          sx={{
                            p: 2,
                            bgcolor: timerActive === task.task_module_wise_uuid ? 'primary.lighter' : 'background.neutral',
                            borderRadius: 1,
                            mb: 2,
                          }}
                        >
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="h6">
                              {timerActive === task.task_module_wise_uuid ? '⏱️ Timer Running' : '⏰ Ready to Start'}
                            </Typography>
                            <Typography variant="h4" color="primary">
                              00:00:00
                            </Typography>
                          </Box>

                          <LinearProgress
                            variant="determinate"
                            value={timerActive === task.task_module_wise_uuid ? 45 : 0}
                            sx={{ mt: 1, height: 6, borderRadius: 3 }}
                          />
                        </Box>

                        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                          {timerActive === task.task_module_wise_uuid ? (
                            <>
                              <Button
                                variant="outlined"
                                startIcon={<Pause />}
                                fullWidth
                                onClick={handleStopTimer}
                              >
                                Pause
                              </Button>
                              <Button
                                variant="outlined"
                                startIcon={<Stop />}
                                fullWidth
                                color="error"
                                onClick={handleStopTimer}
                              >
                                Stop
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="contained"
                              startIcon={<PlayArrow />}
                              fullWidth
                              onClick={() => handleStartTimer(task.task_module_wise_uuid)}
                            >
                              Start Timer
                            </Button>
                          )}
                        </Box>

                        <TextField
                          fullWidth
                          multiline
                          rows={2}
                          placeholder="Add notes about your progress..."
                          variant="outlined"
                          size="small"
                          value={notes[task.task_module_wise_uuid] || ''}
                          onChange={(e) => setNotes({ ...notes, [task.task_module_wise_uuid]: e.target.value })}
                          sx={{ mb: 2 }}
                          InputProps={{
                            startAdornment: <Description sx={{ mr: 1, color: 'action.active' }} />,
                          }}
                        />

                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            variant="contained"
                            startIcon={<CheckCircle />}
                            fullWidth
                            color="success"
                            onClick={() => handleCompleteTask(task.task_module_wise_uuid)}
                          >
                            Complete
                          </Button>
                          <IconButton
                            color="warning"
                            onClick={() => handleSkipTask(task.task_module_wise_uuid)}
                            sx={{ border: 1, borderColor: 'warning.main' }}
                          >
                            <SkipNext />
                          </IconButton>
                        </Box>

                        <Button
                          variant="text"
                          startIcon={<SwapHoriz />}
                          fullWidth
                          size="small"
                          sx={{ mt: 1 }}
                          onClick={() => handleRequestReallocation(task.task_module_wise_uuid)}
                        >
                          Request Reallocation
                        </Button>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </>
          )}

          <Card sx={{ mt: 4 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                💡 Daily Task Tips
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <Box>
                    <Typography variant="subtitle2" color="primary" gutterBottom>
                      🎯 Stay Focused
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Work on one task at a time for maximum productivity
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Box>
                    <Typography variant="subtitle2" color="primary" gutterBottom>
                      ⏱️ Track Your Time
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Use the timer to track time spent for accurate reporting
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Box>
                    <Typography variant="subtitle2" color="primary" gutterBottom>
                      🤝 Ask for Help
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Request reallocation if you're blocked or need assistance
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Box>
      </Container>
    </>
  );
}

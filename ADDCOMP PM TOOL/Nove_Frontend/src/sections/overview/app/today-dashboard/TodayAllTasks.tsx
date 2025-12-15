import { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  IconButton,
  Avatar,
  alpha,
  useTheme,
  Tooltip,
  Collapse,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Skeleton,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { TodayTask } from '../services/today-dashboard.service';
import { useRouter } from 'src/routes/hooks';

interface TodayAllTasksProps {
  tasks: TodayTask[];
  loading?: boolean;
}

type FilterType = 'top3' | 'all';

const stringToColor = (string: string): string => {
  let hash = 0;
  for (let i = 0; i < string.length; i += 1) {
    hash = string.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = '#';
  for (let i = 0; i < 3; i += 1) {
    const value = (hash >> (i * 8)) & 0xff;
    color += `00${value.toString(16)}`.slice(-2);
  }
  return color;
};

const getPriorityOrder = (task: TodayTask): number => {
  if (task.priority_id) {
    return 10 - Math.min(task.priority_id, 10);
  }
  const lower = (task.priority_name || '').toLowerCase();
  if (lower.includes('immediate') || lower.includes('highest') || lower.includes('urgent')) return 0;
  if (lower.includes('high') || lower.includes('very')) return 1;
  if (lower.includes('normal') || lower.includes('medium')) return 2;
  if (lower.includes('low')) return 3;
  return 4;
};

export function TodayAllTasks({ tasks, loading }: TodayAllTasksProps) {
  const theme = useTheme();
  const router = useRouter();
  const [expanded, setExpanded] = useState(true);
  const [filter, setFilter] = useState<FilterType>('top3');

  const handleViewTask = (task: TodayTask) => {
    router.push(`/main/openproject/projects/${task.project_uuid}/work-packages/${task.id}`);
  };

  const handleFilterChange = (_: React.MouseEvent<HTMLElement>, newFilter: FilterType | null) => {
    if (newFilter !== null) {
      setFilter(newFilter);
    }
  };

  const sortedByPriority = [...tasks].sort((a, b) => 
    getPriorityOrder(a) - getPriorityOrder(b)
  );
  
  const displayTasks = filter === 'top3' ? sortedByPriority.slice(0, 3) : sortedByPriority;
  const title = filter === 'top3' ? "Top 3 Today's Priority Tasks" : "Today's All Tasks";

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>Top 3 Today's Priority Tasks</Typography>
          <Skeleton variant="rectangular" height={200} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent sx={{ pb: expanded ? 2 : '16px !important' }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box 
            sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}
            onClick={() => setExpanded(!expanded)}
          >
            <Iconify icon="solar:list-bold" sx={{ color: theme.palette.primary.main }} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {title}
            </Typography>
            <Chip
              label={`${displayTasks.length} tasks`}
              size="small"
              sx={{ bgcolor: alpha(theme.palette.primary.main, 0.1), color: theme.palette.primary.main }}
            />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ToggleButtonGroup
              value={filter}
              exclusive
              onChange={handleFilterChange}
              size="small"
              sx={{ height: 28 }}
            >
              <ToggleButton value="top3" sx={{ px: 1.5, py: 0.5, fontSize: 11 }}>
                Top 3
              </ToggleButton>
              <ToggleButton value="all" sx={{ px: 1.5, py: 0.5, fontSize: 11 }}>
                All Tasks
              </ToggleButton>
            </ToggleButtonGroup>
            <IconButton size="small" onClick={() => setExpanded(!expanded)}>
              <Iconify
                icon={expanded ? 'solar:alt-arrow-up-bold' : 'solar:alt-arrow-down-bold'}
                sx={{ transition: 'transform 0.2s' }}
              />
            </IconButton>
          </Box>
        </Box>

        <Collapse in={expanded}>
          {displayTasks.length === 0 ? (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                py: 4,
                color: 'text.secondary',
              }}
            >
              <Iconify icon="solar:calendar-minimalistic-bold-duotone" sx={{ width: 48, height: 48, mb: 1 }} />
              <Typography variant="body1">No tasks due today</Typography>
              <Typography variant="body2" color="text.secondary">
                Check your upcoming deadlines
              </Typography>
            </Box>
          ) : (
            <TableContainer sx={{ mt: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Task</TableCell>
                    <TableCell>Project</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Assignee</TableCell>
                    <TableCell align="right">Progress</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {displayTasks.map((task) => (
                    <TableRow
                      key={task.id}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() => handleViewTask(task)}
                    >
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            #{task.id}
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              maxWidth: 200,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {task.subject}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={task.project_name}
                          size="small"
                          sx={{
                            height: 22,
                            fontSize: 11,
                            bgcolor: alpha(theme.palette.info.main, 0.1),
                            color: theme.palette.info.main,
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={task.priority_name}
                          size="small"
                          sx={{
                            height: 22,
                            fontSize: 11,
                            bgcolor: alpha(task.priority_color || theme.palette.grey[500], 0.1),
                            color: task.priority_color || theme.palette.grey[700],
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={task.status_name}
                          size="small"
                          sx={{
                            height: 22,
                            fontSize: 11,
                            bgcolor: alpha(task.status_color || theme.palette.grey[500], 0.1),
                            color: task.status_color || theme.palette.grey[700],
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        {task.type_name && (
                          <Chip
                            label={task.type_name}
                            size="small"
                            sx={{
                              height: 22,
                              fontSize: 11,
                              bgcolor: alpha(task.type_color || theme.palette.grey[500], 0.1),
                              color: task.type_color || theme.palette.grey[700],
                            }}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {task.assigned_to_name && (
                          <Tooltip title={task.assigned_to_name}>
                            <Avatar
                              src={task.assigned_to_photo || undefined}
                              sx={{
                                width: 28,
                                height: 28,
                                bgcolor: stringToColor(task.assigned_to_name),
                                fontSize: 11,
                              }}
                            >
                              {task.assigned_to_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </Avatar>
                          </Tooltip>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'flex-end' }}>
                          <Box
                            sx={{
                              width: 40,
                              height: 6,
                              borderRadius: 3,
                              bgcolor: alpha(theme.palette.success.main, 0.2),
                              overflow: 'hidden',
                            }}
                          >
                            <Box
                              sx={{
                                width: `${task.done_ratio}%`,
                                height: '100%',
                                bgcolor: theme.palette.success.main,
                                transition: 'width 0.3s',
                              }}
                            />
                          </Box>
                          <Typography variant="caption" color="text.secondary">
                            {task.done_ratio}%
                          </Typography>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Collapse>
      </CardContent>
    </Card>
  );
}

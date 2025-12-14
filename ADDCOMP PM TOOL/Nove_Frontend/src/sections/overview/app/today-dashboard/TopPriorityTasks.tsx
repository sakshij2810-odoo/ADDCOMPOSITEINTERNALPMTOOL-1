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
  Skeleton,
} from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { TodayTask } from '../services/today-dashboard.service';
import { useRouter } from 'src/routes/hooks';

interface TopPriorityTasksProps {
  tasks: TodayTask[];
  loading?: boolean;
  onMarkComplete?: (taskId: number) => void;
}

const getPriorityIcon = (priority: string): string => {
  switch (priority?.toLowerCase()) {
    case 'immediate':
      return 'solar:fire-bold';
    case 'high':
      return 'solar:arrow-up-bold';
    case 'normal':
      return 'solar:minus-circle-bold';
    case 'low':
      return 'solar:arrow-down-bold';
    default:
      return 'solar:minus-circle-bold';
  }
};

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

export function TopPriorityTasks({ tasks, loading, onMarkComplete }: TopPriorityTasksProps) {
  const theme = useTheme();
  const router = useRouter();

  const handleViewTask = (task: TodayTask) => {
    router.push(`/main/openproject/projects/${task.project_uuid}/work-packages/${task.id}`);
  };

  if (loading) {
    return (
      <Card sx={{ height: '100%' }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Top 3 Priority Tasks
          </Typography>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rectangular" height={80} sx={{ mb: 2, borderRadius: 1 }} />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Iconify icon="solar:star-bold" sx={{ color: theme.palette.warning.main }} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Top Priority Tasks
            </Typography>
          </Box>
          <Chip
            label={`${tasks.length} tasks`}
            size="small"
            sx={{
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              color: theme.palette.primary.main,
            }}
          />
        </Box>

        {tasks.length === 0 ? (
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
            <Iconify
              icon="solar:check-circle-bold-duotone"
              sx={{ width: 48, height: 48, mb: 1, color: 'success.main' }}
            />
            <Typography variant="body1">No priority tasks for today!</Typography>
            <Typography variant="body2" color="text.secondary">
              Enjoy your productive day
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {tasks.map((task, index) => (
              <Box
                key={task.id}
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 2,
                  p: 2,
                  borderRadius: 2,
                  bgcolor: alpha(task.priority_color || theme.palette.grey[500], 0.08),
                  border: `1px solid ${alpha(task.priority_color || theme.palette.grey[500], 0.2)}`,
                  transition: 'all 0.2s ease-in-out',
                  cursor: 'pointer',
                  '&:hover': {
                    bgcolor: alpha(task.priority_color || theme.palette.grey[500], 0.15),
                    transform: 'translateX(4px)',
                  },
                }}
                onClick={() => handleViewTask(task)}
              >
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: alpha(task.priority_color || theme.palette.grey[500], 0.2),
                    color: task.priority_color || theme.palette.grey[500],
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  {index + 1}
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        flex: 1,
                      }}
                    >
                      {task.subject}
                    </Typography>
                    <Tooltip title={task.priority_name}>
                      <Iconify
                        icon={getPriorityIcon(task.priority_name)}
                        sx={{ color: task.priority_color, width: 18, height: 18 }}
                      />
                    </Tooltip>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Chip
                      label={task.project_name}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: 11,
                        bgcolor: alpha(theme.palette.info.main, 0.1),
                        color: theme.palette.info.main,
                      }}
                    />
                    <Chip
                      label={task.status_name}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: 11,
                        bgcolor: alpha(task.status_color || theme.palette.grey[500], 0.1),
                        color: task.status_color || theme.palette.grey[700],
                      }}
                    />
                    {task.type_name && (
                      <Chip
                        label={task.type_name}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: 11,
                          bgcolor: alpha(task.type_color || theme.palette.grey[500], 0.1),
                          color: task.type_color || theme.palette.grey[700],
                        }}
                      />
                    )}
                  </Box>
                </Box>

                {task.assigned_to_name && (
                  <Tooltip title={task.assigned_to_name}>
                    <Avatar
                      src={task.assigned_to_photo || undefined}
                      sx={{
                        width: 32,
                        height: 32,
                        bgcolor: stringToColor(task.assigned_to_name),
                        fontSize: 12,
                      }}
                    >
                      {task.assigned_to_name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)}
                    </Avatar>
                  </Tooltip>
                )}

                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  <Tooltip title="Mark Complete">
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMarkComplete?.(task.id);
                      }}
                      sx={{
                        bgcolor: alpha(theme.palette.success.main, 0.1),
                        '&:hover': { bgcolor: alpha(theme.palette.success.main, 0.2) },
                      }}
                    >
                      <Iconify
                        icon="solar:check-circle-bold"
                        sx={{ width: 18, height: 18, color: 'success.main' }}
                      />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

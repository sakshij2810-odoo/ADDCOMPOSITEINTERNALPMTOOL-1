import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  LinearProgress,
  alpha,
  useTheme,
  Skeleton,
} from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { TodayTask } from '../services/today-dashboard.service';
import { useRouter } from 'src/routes/hooks';

interface TodayListCardProps {
  tasks: TodayTask[];
  loading?: boolean;
  onMarkComplete?: (taskId: number) => void;
}

const getStatusBadgeStyle = (isCompleted: boolean, theme: any) => {
  if (isCompleted) {
    return {
      bgcolor: alpha(theme.palette.success.main, 0.12),
      color: theme.palette.success.main,
      label: 'Finished',
    };
  }
  return {
    bgcolor: alpha('#FF9800', 0.12),
    color: '#FF9800',
    label: 'On Going',
  };
};

export function TodayListCard({ tasks, loading, onMarkComplete }: TodayListCardProps) {
  const theme = useTheme();
  const router = useRouter();

  const handleViewTask = (task: TodayTask) => {
    router.push(`/main/openproject/projects/${task.project_uuid}/work-packages/${task.id}`);
  };

  if (loading) {
    return (
      <Card sx={{ height: '100%', borderRadius: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 3 }}>Today List</Typography>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rectangular" height={64} sx={{ mb: 2, borderRadius: 2 }} />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      sx={{ 
        height: '100%', 
        borderRadius: 3,
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
          Today List
        </Typography>

        {tasks.length === 0 ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              py: 6,
              color: 'text.secondary',
            }}
          >
            <Iconify 
              icon="solar:check-circle-bold-duotone" 
              sx={{ width: 56, height: 56, mb: 2, color: 'success.main' }} 
            />
            <Typography variant="body1" fontWeight={500}>All caught up!</Typography>
            <Typography variant="body2" color="text.secondary">
              No tasks due today
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {tasks.slice(0, 5).map((task) => {
              const statusStyle = getStatusBadgeStyle(task.status_is_closed, theme);
              const progress = task.done_ratio || 0;
              
              return (
                <Box
                  key={task.id}
                  onClick={() => handleViewTask(task)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    p: 2,
                    borderRadius: 2,
                    bgcolor: alpha(theme.palette.grey[500], 0.04),
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      bgcolor: alpha(theme.palette.primary.main, 0.08),
                      transform: 'translateX(4px)',
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: alpha(task.type_color || theme.palette.primary.main, 0.12),
                    }}
                  >
                    <Iconify 
                      icon="solar:document-text-bold" 
                      sx={{ 
                        width: 22, 
                        height: 22, 
                        color: task.type_color || theme.palette.primary.main 
                      }} 
                    />
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 600,
                        mb: 0.5,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {task.subject}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        {task.project_name}
                      </Typography>
                      {progress > 0 && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <LinearProgress
                            variant="determinate"
                            value={progress}
                            sx={{
                              width: 40,
                              height: 4,
                              borderRadius: 2,
                              bgcolor: alpha(theme.palette.success.main, 0.2),
                              '& .MuiLinearProgress-bar': {
                                bgcolor: theme.palette.success.main,
                                borderRadius: 2,
                              },
                            }}
                          />
                          <Typography variant="caption" color="text.secondary">
                            {progress}%
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </Box>

                  <Button
                    size="small"
                    variant="contained"
                    disableElevation
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!task.status_is_closed) {
                        onMarkComplete?.(task.id);
                      }
                    }}
                    sx={{
                      minWidth: 80,
                      height: 30,
                      borderRadius: 1.5,
                      fontSize: 12,
                      fontWeight: 600,
                      textTransform: 'none',
                      bgcolor: statusStyle.bgcolor,
                      color: statusStyle.color,
                      '&:hover': {
                        bgcolor: alpha(statusStyle.color, 0.2),
                      },
                    }}
                  >
                    {statusStyle.label}
                  </Button>
                </Box>
              );
            })}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

import { useState, useEffect } from 'react';
import { Box, Card, CardContent, Typography, IconButton, alpha, useTheme, Tooltip, Chip, Button, Skeleton } from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { UpcomingDeadline, TodayTask } from '../services/today-dashboard.service';
import { formatDistanceToNow, differenceInDays } from 'date-fns';
import { useRouter } from 'src/routes/hooks';

interface StreakTrackerProps {
  streak: number;
  loading?: boolean;
}

interface UpcomingDeadlinesProps {
  deadlines: UpcomingDeadline[];
  loading?: boolean;
}

interface QuickActionsProps {
  timeLoggedToday: number;
  onLogTime?: () => void;
  onFocusMode?: () => void;
}

export function StreakTracker({ streak, loading }: StreakTrackerProps) {
  const theme = useTheme();
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    if (streak > 0) {
      setAnimate(true);
      const timer = setTimeout(() => setAnimate(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [streak]);

  if (loading) {
    return (
      <Card>
        <CardContent sx={{ p: 2 }}>
          <Skeleton variant="rectangular" height={60} />
        </CardContent>
      </Card>
    );
  }

  const getStreakEmoji = () => {
    if (streak >= 30) return '👑';
    if (streak >= 14) return '💪';
    if (streak >= 7) return '🔥';
    if (streak >= 3) return '⭐';
    return '🌱';
  };

  const getStreakMessage = () => {
    if (streak >= 30) return 'Legendary! Keep it up!';
    if (streak >= 14) return 'Two week champion!';
    if (streak >= 7) return 'Week warrior!';
    if (streak >= 3) return 'Great momentum!';
    if (streak > 0) return 'Keep going!';
    return 'Start your streak today!';
  };

  return (
    <Card
      sx={{
        background: streak > 0
          ? `linear-gradient(135deg, ${alpha(theme.palette.warning.main, 0.1)} 0%, ${alpha(theme.palette.error.main, 0.1)} 100%)`
          : undefined,
        border: streak > 0 ? `1px solid ${alpha(theme.palette.warning.main, 0.3)}` : undefined,
      }}
    >
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 50,
              height: 50,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: alpha(theme.palette.warning.main, 0.2),
              fontSize: 24,
              animation: animate ? 'pulse 0.5s ease-in-out' : undefined,
              '@keyframes pulse': {
                '0%, 100%': { transform: 'scale(1)' },
                '50%': { transform: 'scale(1.2)' },
              },
            }}
          >
            {getStreakEmoji()}
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 700, color: theme.palette.warning.main }}>
              {streak} Day{streak !== 1 ? 's' : ''}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {getStreakMessage()}
            </Typography>
          </Box>
          <Iconify
            icon="solar:fire-bold"
            sx={{
              width: 32,
              height: 32,
              color: streak > 0 ? theme.palette.error.main : theme.palette.grey[400],
              animation: streak > 0 ? 'flicker 1.5s infinite' : undefined,
              '@keyframes flicker': {
                '0%, 100%': { opacity: 1 },
                '50%': { opacity: 0.7 },
              },
            }}
          />
        </Box>
      </CardContent>
    </Card>
  );
}

export function UpcomingDeadlinesCard({ deadlines, loading }: UpcomingDeadlinesProps) {
  const theme = useTheme();

  if (loading) {
    return (
      <Card sx={{ height: '100%' }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>Upcoming Deadlines</Typography>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rectangular" height={40} sx={{ mb: 1, borderRadius: 1 }} />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Iconify icon="solar:calendar-bold" sx={{ color: theme.palette.error.main }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Upcoming Deadlines
          </Typography>
        </Box>

        {deadlines.length === 0 ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              py: 3,
              color: 'text.secondary',
            }}
          >
            <Iconify icon="solar:calendar-check-bold-duotone" sx={{ width: 40, height: 40, mb: 1, color: 'success.main' }} />
            <Typography variant="body2">No upcoming deadlines</Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {deadlines.map((deadline) => {
              const daysUntil = differenceInDays(new Date(deadline.due_date), new Date());
              const isUrgent = daysUntil <= 1;

              return (
                <Box
                  key={deadline.id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    p: 1.5,
                    borderRadius: 1,
                    bgcolor: isUrgent
                      ? alpha(theme.palette.error.main, 0.08)
                      : alpha(theme.palette.grey[500], 0.08),
                    border: isUrgent
                      ? `1px solid ${alpha(theme.palette.error.main, 0.3)}`
                      : 'none',
                  }}
                >
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: isUrgent ? theme.palette.error.main : theme.palette.primary.main,
                      color: 'white',
                    }}
                  >
                    <Typography variant="caption" sx={{ fontSize: 8, lineHeight: 1 }}>
                      {new Date(deadline.due_date).toLocaleDateString('en-US', { month: 'short' })}
                    </Typography>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1 }}>
                      {new Date(deadline.due_date).getDate()}
                    </Typography>
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 500,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {deadline.subject}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {deadline.project_name}
                    </Typography>
                  </Box>

                  <Chip
                    label={formatDistanceToNow(new Date(deadline.due_date), { addSuffix: false })}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: 10,
                      bgcolor: isUrgent
                        ? alpha(theme.palette.error.main, 0.2)
                        : alpha(theme.palette.grey[500], 0.2),
                      color: isUrgent ? theme.palette.error.main : 'text.secondary',
                    }}
                  />
                </Box>
              );
            })}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

export function QuickActions({ timeLoggedToday, onLogTime, onFocusMode }: QuickActionsProps) {
  const theme = useTheme();

  return (
    <Card>
      <CardContent sx={{ p: 2 }}>
        <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
          Quick Actions
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Iconify icon="solar:clock-circle-bold" />}
            onClick={onLogTime}
            sx={{
              borderColor: alpha(theme.palette.primary.main, 0.3),
              '&:hover': { borderColor: theme.palette.primary.main },
            }}
          >
            Log Time
          </Button>
          <Tooltip title="Time logged today">
            <Chip
              icon={<Iconify icon="solar:clock-circle-bold" width={14} />}
              label={`${timeLoggedToday.toFixed(1)}h today`}
              size="small"
              sx={{
                bgcolor: alpha(theme.palette.success.main, 0.1),
                color: theme.palette.success.main,
              }}
            />
          </Tooltip>
        </Box>
      </CardContent>
    </Card>
  );
}

interface OverdueDeadlinesProps {
  tasks: TodayTask[];
  loading?: boolean;
}

export function OverdueDeadlinesCard({ tasks, loading }: OverdueDeadlinesProps) {
  const theme = useTheme();
  const router = useRouter();

  const handleViewTask = (task: TodayTask) => {
    router.push(`/main/openproject/projects/${task.project_uuid}/work-packages/${task.id}`);
  };

  if (loading) {
    return (
      <Card sx={{ height: '100%' }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>Past / Overdue Deadlines</Typography>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rectangular" height={40} sx={{ mb: 1, borderRadius: 1 }} />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Iconify icon="solar:danger-triangle-bold" sx={{ color: theme.palette.error.main }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Past / Overdue Deadlines
          </Typography>
        </Box>

        {tasks.length === 0 ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              py: 3,
              color: 'text.secondary',
            }}
          >
            <Iconify icon="solar:check-circle-bold-duotone" sx={{ width: 40, height: 40, mb: 1, color: 'success.main' }} />
            <Typography variant="body2">No overdue tasks</Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {tasks.slice(0, 5).map((task) => {
              const daysOverdue = task.due_date ? differenceInDays(new Date(), new Date(task.due_date)) : 0;

              return (
                <Box
                  key={task.id}
                  onClick={() => handleViewTask(task)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    p: 1.5,
                    borderRadius: 1,
                    cursor: 'pointer',
                    bgcolor: alpha(theme.palette.error.main, 0.08),
                    border: `1px solid ${alpha(theme.palette.error.main, 0.3)}`,
                    '&:hover': {
                      bgcolor: alpha(theme.palette.error.main, 0.12),
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: theme.palette.error.main,
                      color: 'white',
                    }}
                  >
                    {task.due_date && (
                      <>
                        <Typography variant="caption" sx={{ fontSize: 8, lineHeight: 1 }}>
                          {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short' })}
                        </Typography>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1 }}>
                          {new Date(task.due_date).getDate()}
                        </Typography>
                      </>
                    )}
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 500,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {task.subject}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {task.project_name}
                    </Typography>
                  </Box>

                  <Chip
                    label={`${daysOverdue} days ago`}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: 10,
                      bgcolor: alpha(theme.palette.error.main, 0.2),
                      color: theme.palette.error.main,
                    }}
                  />
                </Box>
              );
            })}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

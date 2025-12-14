import { Box, Card, CardContent, Typography, CircularProgress, LinearProgress, alpha, useTheme } from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { TodayStats } from '../services/today-dashboard.service';

interface TodayProgressCardProps {
  stats: TodayStats;
  loading?: boolean;
}

const getMotivationalMessage = (percentComplete: number): string => {
  if (percentComplete === 0) return "Let's get started! Your tasks are waiting.";
  if (percentComplete < 25) return "Great start! Keep the momentum going.";
  if (percentComplete < 50) return "You're making progress! Almost halfway there.";
  if (percentComplete < 75) return "Fantastic work! You're over halfway done.";
  if (percentComplete < 100) return "Almost there! Just a few more to go.";
  return "Amazing! You've completed all your tasks!";
};

export function TodayProgressCard({ stats, loading }: TodayProgressCardProps) {
  const theme = useTheme();
  const { total, completed, pending, overdue, percentComplete } = stats;

  if (loading) {
    return (
      <Card sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Card>
    );
  }

  return (
    <Card
      sx={{
        height: '100%',
        background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.1)} 0%, ${alpha(theme.palette.primary.dark, 0.2)} 100%)`,
        border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}`,
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 3 }}>
          <Box>
            <Typography variant="h6" sx={{ mb: 0.5, fontWeight: 600 }}>
              Today's Progress
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {getMotivationalMessage(percentComplete)}
            </Typography>
          </Box>
          <Box
            sx={{
              position: 'relative',
              display: 'inline-flex',
              width: 80,
              height: 80,
            }}
          >
            <CircularProgress
              variant="determinate"
              value={100}
              size={80}
              thickness={4}
              sx={{ color: alpha(theme.palette.primary.main, 0.2), position: 'absolute' }}
            />
            <CircularProgress
              variant="determinate"
              value={percentComplete}
              size={80}
              thickness={4}
              sx={{
                color: percentComplete === 100 ? theme.palette.success.main : theme.palette.primary.main,
                '& .MuiCircularProgress-circle': {
                  strokeLinecap: 'round',
                  transition: 'stroke-dashoffset 0.5s ease-in-out',
                },
              }}
            />
            <Box
              sx={{
                top: 0,
                left: 0,
                bottom: 0,
                right: 0,
                position: 'absolute',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Typography variant="h6" component="div" sx={{ fontWeight: 700 }}>
                {percentComplete}%
              </Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ mb: 2 }}>
          <LinearProgress
            variant="determinate"
            value={percentComplete}
            sx={{
              height: 8,
              borderRadius: 4,
              backgroundColor: alpha(theme.palette.primary.main, 0.2),
              '& .MuiLinearProgress-bar': {
                borderRadius: 4,
                backgroundColor: percentComplete === 100 ? theme.palette.success.main : theme.palette.primary.main,
                transition: 'transform 0.5s ease-in-out',
              },
            }}
          />
        </Box>

        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <StatItem
            icon="solar:check-circle-bold"
            label="Completed"
            value={completed}
            color={theme.palette.success.main}
          />
          <StatItem
            icon="solar:clock-circle-bold"
            label="Pending"
            value={pending}
            color={theme.palette.warning.main}
          />
          <StatItem
            icon="solar:danger-triangle-bold"
            label="Overdue"
            value={overdue}
            color={theme.palette.error.main}
          />
          <StatItem
            icon="solar:list-check-bold"
            label="Total"
            value={total}
            color={theme.palette.info.main}
          />
        </Box>
      </CardContent>
    </Card>
  );
}

interface StatItemProps {
  icon: string;
  label: string;
  value: number;
  color: string;
}

function StatItem({ icon, label, value, color }: StatItemProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 1.5,
        py: 1,
        borderRadius: 1,
        bgcolor: alpha(color, 0.1),
        flex: '1 1 auto',
        minWidth: 100,
      }}
    >
      <Iconify icon={icon} sx={{ color, width: 20, height: 20 }} />
      <Box>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color }}>
          {value}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
      </Box>
    </Box>
  );
}

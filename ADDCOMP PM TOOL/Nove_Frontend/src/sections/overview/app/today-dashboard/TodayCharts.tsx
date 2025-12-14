import { Box, Card, CardContent, Typography, alpha, useTheme, Skeleton } from '@mui/material';
import { StatusDistribution, WeeklyHour } from '../services/today-dashboard.service';

interface TaskDistributionChartProps {
  data: StatusDistribution[];
  loading?: boolean;
}

interface WeeklyHoursChartProps {
  data: WeeklyHour[];
  loading?: boolean;
}

export function TaskDistributionChart({ data, loading }: TaskDistributionChartProps) {
  const theme = useTheme();
  const total = data.reduce((sum, item) => sum + Number(item.count), 0);

  if (loading) {
    return (
      <Card sx={{ height: '100%' }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>Task Distribution</Typography>
          <Skeleton variant="circular" width={150} height={150} sx={{ mx: 'auto' }} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          Task Distribution
        </Typography>

        {data.length === 0 || total === 0 ? (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 150,
              color: 'text.secondary',
            }}
          >
            <Typography variant="body2">No active tasks</Typography>
          </Box>
        ) : (
          <>
            <Box
              sx={{
                position: 'relative',
                width: 140,
                height: 140,
                mx: 'auto',
                mb: 2,
              }}
            >
              <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                {(() => {
                  let cumulativePercent = 0;
                  return data.map((item, index) => {
                    const percent = (Number(item.count) / total) * 100;
                    const dashArray = `${percent} ${100 - percent}`;
                    const dashOffset = -cumulativePercent;
                    cumulativePercent += percent;

                    return (
                      <circle
                        key={index}
                        cx="18"
                        cy="18"
                        r="15.915"
                        fill="transparent"
                        stroke={item.status_color || theme.palette.grey[400]}
                        strokeWidth="3"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        style={{ transition: 'stroke-dasharray 0.5s ease' }}
                      />
                    );
                  });
                })()}
              </svg>
              <Box
                sx={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textAlign: 'center',
                }}
              >
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {total}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Tasks
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {data.slice(0, 5).map((item, index) => (
                <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      bgcolor: item.status_color || theme.palette.grey[400],
                    }}
                  />
                  <Typography variant="caption" sx={{ flex: 1 }}>
                    {item.status_name}
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>
                    {item.count}
                  </Typography>
                </Box>
              ))}
            </Box>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function WeeklyHoursChart({ data, loading }: WeeklyHoursChartProps) {
  const theme = useTheme();
  const maxHours = Math.max(...data.map((d) => d.hours), 8);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const today = new Date();
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (6 - i));
    return date.toISOString().split('T')[0];
  });

  const chartData = last7Days.map((date) => {
    const found = data.find((d) => d.date === date);
    return {
      date,
      hours: found?.hours || 0,
      dayName: days[new Date(date).getDay() === 0 ? 6 : new Date(date).getDay() - 1],
    };
  });

  const totalHours = chartData.reduce((sum, d) => sum + d.hours, 0);

  if (loading) {
    return (
      <Card sx={{ height: '100%' }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>Weekly Hours</Typography>
          <Skeleton variant="rectangular" height={120} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Weekly Hours
          </Typography>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h5" sx={{ fontWeight: 700, color: theme.palette.primary.main }}>
              {totalHours.toFixed(1)}h
            </Typography>
            <Typography variant="caption" color="text.secondary">
              This week
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 100, mt: 2 }}>
          {chartData.map((item, index) => {
            const height = maxHours > 0 ? (item.hours / maxHours) * 100 : 0;
            const isToday = item.date === today.toISOString().split('T')[0];

            return (
              <Box
                key={index}
                sx={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 0.5,
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 500, color: 'text.secondary' }}>
                  {item.hours > 0 ? `${item.hours.toFixed(1)}h` : ''}
                </Typography>
                <Box
                  sx={{
                    width: '100%',
                    height: Math.max(height, 4),
                    borderRadius: 1,
                    bgcolor: isToday
                      ? theme.palette.primary.main
                      : item.hours > 0
                        ? alpha(theme.palette.primary.main, 0.5)
                        : alpha(theme.palette.grey[400], 0.3),
                    transition: 'height 0.3s ease',
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: isToday ? 600 : 400,
                    color: isToday ? theme.palette.primary.main : 'text.secondary',
                  }}
                >
                  {item.dayName}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </CardContent>
    </Card>
  );
}

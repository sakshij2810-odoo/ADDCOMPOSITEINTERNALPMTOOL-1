import { Box, Card, CardContent, Typography, Avatar, alpha, useTheme, Skeleton } from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { TodayActivity } from '../services/today-dashboard.service';
import { formatDistanceToNow } from 'date-fns';

interface TodayActivityTimelineProps {
  activities: TodayActivity[];
  loading?: boolean;
}

const getActivityIcon = (type: string, action: string): string => {
  if (type === 'time_entry') return 'solar:clock-circle-bold';
  switch (action) {
    case 'created':
      return 'solar:add-circle-bold';
    case 'updated':
      return 'solar:pen-bold';
    case 'logged':
      return 'solar:clock-circle-bold';
    default:
      return 'solar:document-bold';
  }
};

const getActivityColor = (action: string, theme: any): string => {
  switch (action) {
    case 'created':
      return theme.palette.success.main;
    case 'updated':
      return theme.palette.info.main;
    case 'logged':
      return theme.palette.warning.main;
    default:
      return theme.palette.grey[500];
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

export function TodayActivityTimeline({ activities, loading }: TodayActivityTimelineProps) {
  const theme = useTheme();

  if (loading) {
    return (
      <Card sx={{ height: '100%' }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>Today's Activity</Typography>
          {[1, 2, 3, 4, 5].map((i) => (
            <Box key={i} sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <Skeleton variant="circular" width={40} height={40} />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant="text" width="60%" />
                <Skeleton variant="text" width="40%" />
              </Box>
            </Box>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Iconify icon="solar:history-bold" sx={{ color: theme.palette.primary.main }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Today's Activity
          </Typography>
        </Box>

        {activities.length === 0 ? (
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
            <Iconify icon="solar:ghost-smile-bold-duotone" sx={{ width: 48, height: 48, mb: 1 }} />
            <Typography variant="body1">No activity yet today</Typography>
            <Typography variant="body2" color="text.secondary">
              Activities will appear here
            </Typography>
          </Box>
        ) : (
          <Box sx={{ position: 'relative' }}>
            <Box
              sx={{
                position: 'absolute',
                left: 19,
                top: 20,
                bottom: 20,
                width: 2,
                bgcolor: alpha(theme.palette.grey[500], 0.2),
              }}
            />

            {activities.slice(0, 10).map((activity, index) => {
              const color = getActivityColor(activity.action, theme);
              const icon = getActivityIcon(activity.activity_type, activity.action);
              const timeAgo = formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true });

              return (
                <Box
                  key={`${activity.entity_uuid}-${index}`}
                  sx={{
                    display: 'flex',
                    gap: 2,
                    mb: 2,
                    position: 'relative',
                    '&:last-child': { mb: 0 },
                  }}
                >
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: alpha(color, 0.1),
                      border: `2px solid ${theme.palette.background.paper}`,
                      zIndex: 1,
                    }}
                  >
                    <Iconify icon={icon} sx={{ color, width: 20, height: 20 }} />
                  </Box>

                  <Box sx={{ flex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {activity.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {activity.action} in {activity.project_name}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap', ml: 1 }}>
                        {timeAgo}
                      </Typography>
                    </Box>

                    {activity.user_name && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                        <Avatar
                          src={activity.user_photo || undefined}
                          sx={{
                            width: 20,
                            height: 20,
                            bgcolor: stringToColor(activity.user_name),
                            fontSize: 9,
                          }}
                        >
                          {activity.user_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </Avatar>
                        <Typography variant="caption" color="text.secondary">
                          {activity.user_name}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

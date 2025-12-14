import { useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  alpha,
  useTheme,
  Skeleton,
  Avatar,
} from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { UpcomingDeadline, TodayTask } from '../services/today-dashboard.service';

interface WeeklyScheduleProps {
  deadlines: UpcomingDeadline[];
  todaysTasks: TodayTask[];
  currentDate: string;
  loading?: boolean;
}

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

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

export function WeeklySchedule({ deadlines, todaysTasks, currentDate, loading }: WeeklyScheduleProps) {
  const theme = useTheme();

  const weekDays = useMemo(() => {
    const today = new Date(currentDate);
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + 1);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      days.push({
        day: dayNames[date.getDay()],
        date: date.getDate(),
        fullDate: date.toISOString().split('T')[0],
        isToday: date.toISOString().split('T')[0] === currentDate,
      });
    }
    return days;
  }, [currentDate]);

  const monthYear = useMemo(() => {
    const today = new Date(currentDate);
    return `${monthNames[today.getMonth()]} ${today.getFullYear()}`;
  }, [currentDate]);

  const groupedByProject = useMemo(() => {
    const allItems = [...todaysTasks.slice(0, 3), ...deadlines.slice(0, 2)];
    const groups: { [key: string]: { projectName: string; color: string; items: any[] } } = {};

    allItems.forEach((item) => {
      const projectName = item.project_name || 'General';
      if (!groups[projectName]) {
        groups[projectName] = {
          projectName,
          color: stringToColor(projectName),
          items: [],
        };
      }
      groups[projectName].items.push(item);
    });

    return Object.values(groups).slice(0, 3);
  }, [todaysTasks, deadlines]);

  if (loading) {
    return (
      <Card sx={{ height: '100%', borderRadius: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Skeleton variant="text" width={120} height={28} sx={{ mb: 2 }} />
          <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <Skeleton key={i} variant="circular" width={36} height={36} />
            ))}
          </Box>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rectangular" height={60} sx={{ mb: 2, borderRadius: 2 }} />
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
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {monthYear}
          </Typography>
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            <Iconify 
              icon="solar:alt-arrow-left-line-duotone" 
              sx={{ width: 20, height: 20, color: 'text.secondary', cursor: 'pointer' }} 
            />
            <Iconify 
              icon="solar:alt-arrow-right-line-duotone" 
              sx={{ width: 20, height: 20, color: 'text.secondary', cursor: 'pointer' }} 
            />
          </Box>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          {weekDays.map((day) => (
            <Box
              key={day.fullDate}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 0.5,
              }}
            >
              <Typography 
                variant="caption" 
                sx={{ 
                  color: day.isToday ? theme.palette.primary.main : 'text.secondary',
                  fontWeight: day.isToday ? 600 : 400,
                }}
              >
                {day.day}
              </Typography>
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: day.isToday ? theme.palette.primary.main : 'transparent',
                  color: day.isToday ? 'white' : 'text.primary',
                  fontWeight: day.isToday ? 700 : 500,
                  fontSize: 13,
                }}
              >
                {day.date}
              </Box>
            </Box>
          ))}
        </Box>

        {groupedByProject.length === 0 ? (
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
              icon="solar:calendar-minimalistic-bold-duotone" 
              sx={{ width: 40, height: 40, mb: 1 }} 
            />
            <Typography variant="body2">No scheduled items</Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {groupedByProject.map((group) => (
              <Box key={group.projectName}>
                <Typography 
                  variant="subtitle2" 
                  sx={{ 
                    fontWeight: 600, 
                    mb: 1.5,
                    color: group.color,
                  }}
                >
                  {group.projectName}
                </Typography>
                {group.items.map((item, idx) => (
                  <Box
                    key={`${item.id || item.wp_uuid}-${idx}`}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      p: 1.5,
                      mb: 1,
                      borderRadius: 2,
                      bgcolor: alpha(group.color, 0.08),
                      borderLeft: `3px solid ${group.color}`,
                    }}
                  >
                    <Avatar
                      sx={{
                        width: 32,
                        height: 32,
                        bgcolor: alpha(group.color, 0.2),
                        color: group.color,
                      }}
                    >
                      <Iconify icon="solar:document-text-bold" sx={{ width: 16, height: 16 }} />
                    </Avatar>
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
                        {item.subject}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Iconify icon="solar:clock-circle-outline" sx={{ width: 12, height: 12, color: 'text.secondary' }} />
                        <Typography variant="caption" color="text.secondary">
                          Due: {item.due_date}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                ))}
              </Box>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

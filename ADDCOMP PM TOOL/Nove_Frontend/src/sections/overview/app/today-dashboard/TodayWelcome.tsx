import { Box, Typography, alpha, useTheme } from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { format } from 'date-fns';

interface TodayWelcomeProps {
  userName: string;
  currentDate: string;
}

const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const getGreetingIcon = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'solar:sun-bold';
  if (hour < 17) return 'solar:sun-2-bold';
  return 'solar:moon-bold';
};

export function TodayWelcome({ userName, currentDate }: TodayWelcomeProps) {
  const theme = useTheme();
  const greeting = getGreeting();
  const greetingIcon = getGreetingIcon();

  const formattedDate = format(new Date(currentDate), 'EEEE, MMMM d, yyyy');

  return (
    <Box
      sx={{
        p: 3,
        borderRadius: 2,
        background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
        color: 'white',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          right: -50,
          top: -50,
          width: 200,
          height: 200,
          borderRadius: '50%',
          bgcolor: alpha('#fff', 0.05),
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          right: 30,
          bottom: -30,
          width: 120,
          height: 120,
          borderRadius: '50%',
          bgcolor: alpha('#fff', 0.08),
        }}
      />

      <Box sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Iconify icon={greetingIcon} sx={{ width: 28, height: 28, color: alpha('#fff', 0.9) }} />
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {greeting}, {userName}!
          </Typography>
        </Box>
        <Typography variant="body1" sx={{ color: alpha('#fff', 0.8), display: 'flex', alignItems: 'center', gap: 1 }}>
          <Iconify icon="solar:calendar-bold" sx={{ width: 18, height: 18 }} />
          {formattedDate}
        </Typography>
      </Box>
    </Box>
  );
}

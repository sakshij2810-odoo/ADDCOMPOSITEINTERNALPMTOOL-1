import type { BoxProps } from '@mui/material/Box';

import Box from '@mui/material/Box';
import { useTheme, alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { format } from 'date-fns';

import { CONFIG } from 'src/config-global';
import { varAlpha, bgGradient } from 'src/theme/styles';
import { Iconify } from 'src/components/iconify';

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

const getStreakEmoji = (streak: number) => {
  if (streak >= 30) return '👑';
  if (streak >= 14) return '💪';
  if (streak >= 7) return '🔥';
  if (streak >= 3) return '⭐';
  return '🌱';
};

const getStreakMessage = (streak: number) => {
  if (streak >= 30) return 'Legendary! Keep it up!';
  if (streak >= 14) return 'Two week champion!';
  if (streak >= 7) return 'Week warrior!';
  if (streak >= 3) return 'Great momentum!';
  if (streak > 0) return 'Keep going!';
  return 'Start your streak today!';
};

type Props = BoxProps & {
  title?: string;
  description?: string;
  img?: React.ReactNode;
  action?: React.ReactNode;
  userName?: string;
  currentDate?: string;
  streak?: number;
  showStreak?: boolean;
};

export function AppWelcome({ 
  title, 
  description, 
  action, 
  img, 
  userName,
  currentDate,
  streak = 0,
  showStreak = true,
  sx, 
  ...other 
}: Props) {
  const theme = useTheme();
  const greeting = getGreeting();
  const greetingIcon = getGreetingIcon();
  const formattedDate = currentDate 
    ? format(new Date(currentDate), 'EEEE, MMMM d, yyyy')
    : format(new Date(), 'EEEE, MMMM d, yyyy');

  return (
    <Box
      sx={{
        ...bgGradient({
          color: `to right, ${varAlpha(theme.vars.palette.grey['900Channel'], 0.88)} 0%, ${theme.vars.palette.grey[900]} 75%`,
          imgUrl: `${CONFIG.assetsDir}/assets/background/background-5.webp`,
        }),
        pt: 5,
        pb: 5,
        pr: 3,
        gap: 5,
        borderRadius: 2,
        display: 'flex',
        height: { md: 1 },
        position: 'relative',
        pl: { xs: 3, md: 5 },
        alignItems: 'center',
        color: 'common.white',
        textAlign: { xs: 'center', md: 'left' },
        flexDirection: { xs: 'column', md: 'row' },
        border: `solid 1px ${theme.vars.palette.grey[800]}`,
        ...sx,
      }}
      {...other}
    >
      <Box
        sx={{
          display: 'flex',
          flex: '1 1 auto',
          flexDirection: 'column',
          alignItems: { xs: 'center', md: 'flex-start' },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Iconify icon={greetingIcon} sx={{ width: 28, height: 28, color: alpha('#fff', 0.9) }} />
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {greeting}, {userName || 'User'}!
          </Typography>
        </Box>

        <Typography 
          variant="body1" 
          sx={{ 
            opacity: 0.8, 
            display: 'flex', 
            alignItems: 'center', 
            gap: 1,
            mb: showStreak ? 3 : 0,
          }}
        >
          <Iconify icon="solar:calendar-bold" sx={{ width: 18, height: 18 }} />
          {formattedDate}
        </Typography>

        {showStreak && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              p: 1.5,
              px: 2,
              borderRadius: 2,
              bgcolor: alpha('#fff', 0.1),
              backdropFilter: 'blur(8px)',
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
                bgcolor: streak > 0 ? alpha('#FFB300', 0.3) : alpha('#fff', 0.15),
                fontSize: 20,
              }}
            >
              {getStreakEmoji(streak)}
            </Box>
            <Box>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 700, 
                  color: streak > 0 ? '#FFD54F' : 'inherit',
                  lineHeight: 1.2,
                }}
              >
                {streak} Day{streak !== 1 ? 's' : ''}
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.7 }}>
                {getStreakMessage(streak)}
              </Typography>
            </Box>
            <Iconify
              icon="solar:fire-bold"
              sx={{
                width: 24,
                height: 24,
                ml: 1,
                color: streak > 0 ? '#FF7043' : alpha('#fff', 0.4),
              }}
            />
          </Box>
        )}

        {action && <Box sx={{ mt: 2 }}>{action}</Box>}
      </Box>

      {img && <Box sx={{ maxWidth: 260 }}>{img}</Box>}
    </Box>
  );
}

import type { BoxProps } from '@mui/material/Box';

import Box from '@mui/material/Box';
import { useTheme, alpha } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { format } from 'date-fns';

import { CONFIG } from 'src/config-global';
import { varAlpha, bgGradient } from 'src/theme/styles';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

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
  showGreeting?: boolean;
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
  showGreeting = true,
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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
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
          <Typography variant="h4" sx={{ whiteSpace: 'pre-line', mb: 1 }}>
            {title}
          </Typography>

          <Typography variant="body2" sx={{ opacity: 0.64, maxWidth: 360, ...(action && { mb: 3 }) }}>
            {description}
          </Typography>

          {action && action}
        </Box>

        {img && <Box sx={{ maxWidth: 260 }}>{img}</Box>}
      </Box>

      {(showGreeting || showStreak) && (
        <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
          {showGreeting && userName && (
            <Box
              sx={{
                flex: showStreak ? 2 : 1,
                p: 2.5,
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
                  width: 150,
                  height: 150,
                  borderRadius: '50%',
                  bgcolor: alpha('#fff', 0.05),
                }}
              />
              <Box
                sx={{
                  position: 'absolute',
                  right: 20,
                  bottom: -20,
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  bgcolor: alpha('#fff', 0.08),
                }}
              />

              <Box sx={{ position: 'relative', zIndex: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <Iconify icon={greetingIcon} sx={{ width: 24, height: 24, color: alpha('#fff', 0.9) }} />
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {greeting}, {userName}!
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ color: alpha('#fff', 0.8), display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Iconify icon="solar:calendar-bold" sx={{ width: 16, height: 16 }} />
                  {formattedDate}
                </Typography>
              </Box>
            </Box>
          )}

          {showStreak && (
            <Box
              sx={{
                flex: 1,
                p: 2.5,
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                background: streak > 0
                  ? `linear-gradient(135deg, ${alpha(theme.palette.warning.main, 0.15)} 0%, ${alpha(theme.palette.success.main, 0.15)} 100%)`
                  : alpha(theme.palette.grey[500], 0.08),
                border: streak > 0 ? `1px solid ${alpha(theme.palette.warning.main, 0.3)}` : `1px solid ${alpha(theme.palette.grey[500], 0.2)}`,
              }}
            >
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: streak > 0 ? alpha(theme.palette.warning.main, 0.2) : alpha(theme.palette.grey[500], 0.2),
                  fontSize: 22,
                }}
              >
                {getStreakEmoji(streak)}
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 700, 
                    color: streak > 0 ? theme.palette.success.main : theme.palette.text.secondary 
                  }}
                >
                  {streak} Day{streak !== 1 ? 's' : ''}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {getStreakMessage(streak)}
                </Typography>
              </Box>
              <Iconify
                icon="solar:fire-bold"
                sx={{
                  width: 28,
                  height: 28,
                  color: streak > 0 ? theme.palette.error.main : theme.palette.grey[400],
                }}
              />
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}

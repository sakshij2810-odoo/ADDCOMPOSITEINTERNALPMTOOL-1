import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Chip,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Home as HomeIcon,
  Business as OfficeIcon,
  Refresh as RefreshIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import { MuiStandardCard } from 'src/mui-components/MuiStandardCard';
import openProjectService from 'src/services/openProjectService';

interface WorkingHoursData {
  [key: string]: {
    start: string;
    end: string;
    enabled: boolean;
    location?: string;
  };
}

interface WorkingHoursSectionProps {
  userUuid: string;
}

const DAYS_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_LABELS: { [key: string]: string } = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};
const DAY_ABBREVIATIONS: { [key: string]: string } = {
  monday: 'M',
  tuesday: 'T',
  wednesday: 'W',
  thursday: 'T',
  friday: 'F',
  saturday: 'S',
  sunday: 'S',
};

const formatTime = (time: string): string => {
  if (!time) return '';
  const [hours, minutes] = time.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'pm' : 'am';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutes}${ampm}`;
};

export const WorkingHoursSection: React.FC<WorkingHoursSectionProps> = ({ userUuid }) => {
  const [workingHours, setWorkingHours] = useState<WorkingHoursData | null>(null);
  const [workLocation, setWorkLocation] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);

  const fetchWorkingHours = async () => {
    if (!userUuid) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await openProjectService.fetchUserWorkingHours(userUuid);
      if (response.success && response.data) {
        setWorkingHours(response.data.workingHours || null);
        setWorkLocation(response.data.workLocation || '');
        setSyncedAt(response.data.syncedAt || null);
      } else {
        setError('Failed to fetch working hours');
      }
    } catch (err) {
      console.error('Error fetching working hours:', err);
      setError('Unable to load working hours from Google Calendar');
    } finally {
      setLoading(false);
    }
  };

  const syncWorkingHours = async () => {
    if (!userUuid) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await openProjectService.syncUserWorkingHours(userUuid);
      if (response.success && response.data) {
        const syncedData = response.data.workingHours;
        if (syncedData) {
          const converted: WorkingHoursData = {};
          for (const [key, value] of Object.entries(syncedData)) {
            if (key === 'timezone') continue;
            if (value && typeof value === 'object' && 'start' in value) {
              converted[key] = {
                start: value.start,
                end: value.end,
                enabled: true,
                location: value.location,
              };
            }
          }
          setWorkingHours(converted);
        }
        setSyncedAt(new Date().toISOString());
      } else {
        setError('Failed to sync working hours from Google Calendar');
      }
    } catch (err: any) {
      console.error('Error syncing working hours:', err);
      const message = err.response?.data?.message || 'Unable to sync working hours from Google Calendar';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkingHours();
  }, [userUuid]);

  const enabledDays = workingHours
    ? DAYS_ORDER.filter((day) => workingHours[day]?.enabled)
    : [];

  const getLocationIcon = (location?: string) => {
    if (location?.toLowerCase() === 'office') {
      return <OfficeIcon sx={{ fontSize: 16, color: 'text.secondary', mr: 0.5 }} />;
    }
    return <HomeIcon sx={{ fontSize: 16, color: 'text.secondary', mr: 0.5 }} />;
  };

  const getLocationLabel = (location?: string) => {
    if (!location) return 'Home';
    return location.charAt(0).toUpperCase() + location.slice(1);
  };

  return (
    <MuiStandardCard 
      title="Working Hours & Location" 
      sx={{ mt: 2 }}
      action={
        <Tooltip title="Sync from Google Calendar">
          <IconButton size="small" onClick={syncWorkingHours} disabled={loading}>
            <RefreshIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Tooltip>
      }
    >
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress size={32} />
        </Box>
      ) : error ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : !workingHours ? (
        <Alert severity="info">
          No working hours data available. Working hours will be synced from Google Calendar.
        </Alert>
      ) : (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <ScheduleIcon sx={{ fontSize: 20, color: 'primary.main', mr: 1 }} />
            <Typography variant="body2" color="text.secondary">
              Location synced from Google Calendar
            </Typography>
          </Box>
          
          <Alert severity="info" sx={{ mb: 2, py: 0.5 }}>
            <Typography variant="caption">
              Note: Google Calendar API only provides working location (Home/Office). 
              Working hours times must be configured manually below.
            </Typography>
          </Alert>

          <Box sx={{ display: 'flex', gap: 0.5, mb: 3 }}>
            {DAYS_ORDER.map((day) => {
              const isEnabled = workingHours[day]?.enabled;
              return (
                <Chip
                  key={day}
                  label={DAY_ABBREVIATIONS[day]}
                  size="small"
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    backgroundColor: isEnabled ? 'primary.main' : 'action.disabledBackground',
                    color: isEnabled ? 'primary.contrastText' : 'text.disabled',
                    fontWeight: 600,
                    '& .MuiChip-label': {
                      px: 0,
                    },
                  }}
                />
              );
            })}
          </Box>

          <Box sx={{ display: 'flex', mb: 2, gap: 4 }}>
            <Typography variant="caption" color="text.secondary" sx={{ width: 100 }}>
              
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ width: 200, textAlign: 'center' }}>
              WORKING HOURS
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ width: 120 }}>
              WORKING LOCATION
            </Typography>
          </Box>

          {DAYS_ORDER.map((day) => {
            const dayData = workingHours[day];
            if (!dayData?.enabled) return null;

            return (
              <Box
                key={day}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  py: 1.5,
                  gap: 4,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  '&:last-child': {
                    borderBottom: 'none',
                  },
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    width: 100,
                    fontWeight: 500,
                    color: 'text.primary',
                  }}
                >
                  {DAY_LABELS[day]}
                </Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: 200, justifyContent: 'center' }}>
                  <Box
                    sx={{
                      px: 1.5,
                      py: 0.5,
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1,
                      bgcolor: 'background.paper',
                      minWidth: 70,
                      textAlign: 'center',
                    }}
                  >
                    <Typography variant="body2">{formatTime(dayData.start)}</Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    to
                  </Typography>
                  <Box
                    sx={{
                      px: 1.5,
                      py: 0.5,
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1,
                      bgcolor: 'background.paper',
                      minWidth: 70,
                      textAlign: 'center',
                    }}
                  >
                    <Typography variant="body2">{formatTime(dayData.end)}</Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', width: 120 }}>
                  {getLocationIcon(dayData.location || workLocation)}
                  <Typography variant="body2" color="text.secondary">
                    {getLocationLabel(dayData.location || workLocation)}
                  </Typography>
                </Box>
              </Box>
            );
          })}

          {enabledDays.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              No working days configured
            </Typography>
          )}

          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
            Only people who can view your free/busy availability can see your working hours and location.
          </Typography>
        </Box>
      )}
    </MuiStandardCard>
  );
};

export default WorkingHoursSection;

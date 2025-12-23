import React, { useState, useEffect, useMemo } from 'react';
import dayjs from 'dayjs';
import {
  Box,
  Button,
  Popover,
  Typography,
  CircularProgress,
  Alert,
} from '@mui/material';
import { TimePicker, renderTimeViewClock } from '@mui/x-date-pickers';
import { useTheme } from '@mui/material/styles';
import openProjectService from 'src/services/openProjectService';

interface TimeSlotConflict {
  type: 'time_overlap' | 'full_day_task' | 'outside_working_hours';
  wpUuid?: string;
  wpSubject?: string;
  statusName?: string;
  message: string;
  startTime?: string;
  endTime?: string;
  dateSpan?: {
    startDate: string;
    endDate: string;
    isMultiDay: boolean;
  };
}

interface FreeSlot {
  start: string;
  end: string;
}

interface DurationTimeRangePopoverProps {
  anchorEl: HTMLElement | null;
  onClose: () => void;
  taskUuid: string;
  taskSubject?: string;
  assigneeUuid?: string;
  startDate?: string;
  dueDate?: string;
  currentStartTime?: string;
  currentEndTime?: string;
  currentEstimatedHours?: number;
  projectUuid?: string;
  onSave: (data: { startTime: string; endTime: string; estimatedHours: number }) => Promise<void>;
  onConflictsDetected?: (
    conflicts: TimeSlotConflict[], 
    freeSlots: FreeSlot[], 
    summary: any,
    pendingData: { startTime: string; endTime: string; estimatedHours: number }
  ) => void;
}

export const DurationTimeRangePopover: React.FC<DurationTimeRangePopoverProps> = ({
  anchorEl,
  onClose,
  taskUuid,
  taskSubject,
  assigneeUuid,
  startDate,
  dueDate,
  currentStartTime,
  currentEndTime,
  currentEstimatedHours,
  projectUuid,
  onSave,
  onConflictsDetected,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [startTime, setStartTime] = useState<dayjs.Dayjs | null>(null);
  const [endTime, setEndTime] = useState<dayjs.Dayjs | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const colors = useMemo(() => ({
    surface: isDark ? '#1e1e1e' : '#ffffff',
    text: isDark ? '#e6e6e6' : '#323338',
    textSecondary: isDark ? '#9fadbc' : '#676879',
    border: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
    primary: '#0073ea',
  }), [isDark]);

  useEffect(() => {
    if (anchorEl) {
      if (currentStartTime) {
        setStartTime(dayjs(currentStartTime, 'HH:mm'));
      } else {
        setStartTime(dayjs('09:00', 'HH:mm'));
      }
      if (currentEndTime) {
        setEndTime(dayjs(currentEndTime, 'HH:mm'));
      } else if (currentEstimatedHours) {
        const start = currentStartTime ? dayjs(currentStartTime, 'HH:mm') : dayjs('09:00', 'HH:mm');
        setEndTime(start.add(currentEstimatedHours, 'hour'));
      } else {
        setEndTime(dayjs('17:00', 'HH:mm'));
      }
      setError(null);
    }
  }, [anchorEl, currentStartTime, currentEndTime, currentEstimatedHours]);

  const calculatedDuration = useMemo(() => {
    if (!startTime || !endTime || !startTime.isValid() || !endTime.isValid()) return null;
    const diffMinutes = endTime.diff(startTime, 'minute');
    if (diffMinutes <= 0) return null;
    const hours = Math.round((diffMinutes / 60) * 4) / 4;
    return Math.max(0.25, hours);
  }, [startTime, endTime]);

  const durationWarning = useMemo(() => {
    if (!startTime || !endTime) return 'Please select both start and end times';
    if (!startTime.isValid()) return 'Invalid start time';
    if (!endTime.isValid()) return 'Invalid end time';
    const diffMinutes = endTime.diff(startTime, 'minute');
    if (diffMinutes <= 0) return 'End time must be after start time';
    return null;
  }, [startTime, endTime]);

  const formatDurationDisplay = (hours: number | null): string => {
    if (!hours) return '-';
    if (hours >= 8 && hours % 8 === 0) {
      return `${hours / 8} day${hours / 8 > 1 ? 's' : ''}`;
    }
    return `${hours}h`;
  };

  const handleApply = async () => {
    if (!startTime || !endTime || !startTime.isValid() || !endTime.isValid()) {
      setError('Please select both start and end times');
      return;
    }

    const startTimeStr = startTime.format('HH:mm');
    const endTimeStr = endTime.format('HH:mm');

    if (endTime.isBefore(startTime) || endTime.isSame(startTime)) {
      setError('End time must be after start time');
      return;
    }

    const durationHours = calculatedDuration;
    if (!durationHours || durationHours <= 0) {
      setError('Invalid duration');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (assigneeUuid && startDate) {
        const conflictResponse = await openProjectService.checkTimeSlotConflicts({
          assigneeUuid,
          date: startDate,
          startTime: startTimeStr,
          endTime: endTimeStr,
          excludeWpUuid: taskUuid,
        });

        if (conflictResponse.success && conflictResponse.data) {
          const { hasConflicts, isDayBlocked, conflicts, freeSlots, summary } = conflictResponse.data;

          if (hasConflicts || isDayBlocked) {
            if (onConflictsDetected) {
              onConflictsDetected(conflicts, freeSlots, summary, {
                startTime: startTimeStr,
                endTime: endTimeStr,
                estimatedHours: durationHours,
              });
            }
            setLoading(false);
            return;
          }
        }
      }

      await onSave({
        startTime: startTimeStr,
        endTime: endTimeStr,
        estimatedHours: durationHours,
      });

      onClose();
    } catch (err: any) {
      console.error('Error saving duration:', err);
      setError(err.message || 'Failed to save duration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Popover
      open={Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      transformOrigin={{ vertical: 'top', horizontal: 'center' }}
      PaperProps={{
        sx: {
          bgcolor: colors.surface,
          p: 2,
          minWidth: 320,
          borderRadius: 1.5,
          boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 20px rgba(0,0,0,0.15)',
        },
      }}
    >
      <Typography sx={{ color: colors.text, fontWeight: 600, fontSize: '0.9rem', mb: 2 }}>
        Set Time Range
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2, py: 0.5 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <Box sx={{ flex: 1 }}>
          <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', mb: 0.5 }}>
            Start Time
          </Typography>
          <TimePicker
            value={startTime}
            onChange={(newValue) => setStartTime(newValue)}
            viewRenderers={{
              hours: renderTimeViewClock,
              minutes: renderTimeViewClock,
            }}
            slotProps={{
              textField: {
                size: 'small',
                fullWidth: true,
                sx: {
                  '& .MuiInputBase-root': {
                    bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                    fontSize: '0.875rem',
                  },
                  '& .MuiInputBase-input': { color: colors.text, py: 0.75 },
                },
              },
            }}
          />
        </Box>

        <Box sx={{ flex: 1 }}>
          <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', mb: 0.5 }}>
            End Time
          </Typography>
          <TimePicker
            value={endTime}
            onChange={(newValue) => setEndTime(newValue)}
            viewRenderers={{
              hours: renderTimeViewClock,
              minutes: renderTimeViewClock,
            }}
            slotProps={{
              textField: {
                size: 'small',
                fullWidth: true,
                sx: {
                  '& .MuiInputBase-root': {
                    bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                    fontSize: '0.875rem',
                  },
                  '& .MuiInputBase-input': { color: colors.text, py: 0.75 },
                },
              },
            }}
          />
        </Box>
      </Box>

      <Box sx={{ 
        display: 'flex', 
        flexDirection: 'column',
        mb: 2,
        p: 1.5,
        bgcolor: durationWarning 
          ? (isDark ? 'rgba(211,47,47,0.1)' : 'rgba(211,47,47,0.05)') 
          : (isDark ? 'rgba(0,115,234,0.1)' : 'rgba(0,115,234,0.05)'),
        borderRadius: 1,
        border: durationWarning ? '1px solid' : 'none',
        borderColor: durationWarning ? 'error.main' : 'transparent',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem' }}>
            Duration:
          </Typography>
          <Typography sx={{ 
            color: durationWarning ? 'error.main' : colors.primary, 
            fontWeight: 600, 
            fontSize: '0.9rem' 
          }}>
            {formatDurationDisplay(calculatedDuration)}
          </Typography>
        </Box>
        {durationWarning && (
          <Typography sx={{ color: 'error.main', fontSize: '0.75rem', mt: 0.5 }}>
            {durationWarning}
          </Typography>
        )}
      </Box>

      {assigneeUuid && (
        <Typography sx={{ color: colors.textSecondary, fontSize: '0.7rem', mb: 1.5, fontStyle: 'italic' }}>
          Availability will be checked before saving
        </Typography>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
        <Button
          size="small"
          onClick={onClose}
          disabled={loading}
          sx={{ color: colors.textSecondary, textTransform: 'none' }}
        >
          Cancel
        </Button>
        <Button
          size="small"
          variant="contained"
          onClick={handleApply}
          disabled={loading || !calculatedDuration}
          sx={{ 
            bgcolor: colors.primary, 
            textTransform: 'none',
            minWidth: 80,
            '&:hover': { bgcolor: '#0060b9' },
          }}
        >
          {loading ? <CircularProgress size={16} color="inherit" /> : 'Apply'}
        </Button>
      </Box>
    </Popover>
  );
};

export default DurationTimeRangePopover;

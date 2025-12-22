import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Tooltip,
  Select,
  MenuItem,
  FormControl,
  Chip,
  CircularProgress,
  Alert,
  TextField,
} from '@mui/material';
import {
  Home as HomeIcon,
  Business as OfficeIcon,
  Add as AddIcon,
  ContentCopy as CopyIcon,
  Close as CloseIcon,
  Check as CheckIcon,
} from '@mui/icons-material';
import openProjectService from 'src/services/openProjectService';

interface DaySchedule {
  start: string;
  end: string;
  location: string;
  enabled: boolean;
}

interface WorkingHoursData {
  [key: string]: DaySchedule | null;
  timezone?: string;
}

interface WorkingHoursEditorProps {
  userUuid: string;
  initialData: WorkingHoursData | null;
  onSave: (data: WorkingHoursData) => void;
  onCancel: () => void;
}

const DAYS_ORDER = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY_LABELS: { [key: string]: string } = {
  sunday: 'Sunday',
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
};
const DAY_ABBREVIATIONS: { [key: string]: string } = {
  sunday: 'S',
  monday: 'M',
  tuesday: 'T',
  wednesday: 'W',
  thursday: 'T',
  friday: 'F',
  saturday: 'S',
};

const defaultSchedule: DaySchedule = {
  start: '09:00',
  end: '17:00',
  location: 'office',
  enabled: false,
};

export const WorkingHoursEditor: React.FC<WorkingHoursEditorProps> = ({
  userUuid,
  initialData,
  onSave,
  onCancel,
}) => {
  const [workingHours, setWorkingHours] = useState<{ [key: string]: DaySchedule }>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initial: { [key: string]: DaySchedule } = {};
    for (const day of DAYS_ORDER) {
      const dayData = initialData?.[day];
      if (dayData && typeof dayData === 'object' && 'start' in dayData) {
        initial[day] = {
          start: dayData.start || '09:00',
          end: dayData.end || '17:00',
          location: dayData.location || 'office',
          enabled: dayData.enabled !== undefined ? dayData.enabled : true,
        };
      } else {
        initial[day] = { ...defaultSchedule };
      }
    }
    setWorkingHours(initial);
  }, [initialData]);

  const toggleDay = (day: string) => {
    setWorkingHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        enabled: !prev[day].enabled,
      },
    }));
  };

  const updateDayField = (day: string, field: keyof DaySchedule, value: string | boolean) => {
    setWorkingHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value,
      },
    }));
  };

  const copyToAll = (sourceDay: string) => {
    const source = workingHours[sourceDay];
    if (!source.enabled) return;

    setWorkingHours((prev) => {
      const updated = { ...prev };
      for (const day of DAYS_ORDER) {
        if (day !== sourceDay && prev[day].enabled) {
          updated[day] = {
            ...prev[day],
            start: source.start,
            end: source.end,
            location: source.location,
          };
        }
      }
      return updated;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);

    try {
      const dataToSave: WorkingHoursData = {
        timezone: initialData?.timezone || 'Europe/Helsinki',
      };

      for (const day of DAYS_ORDER) {
        const dayData = workingHours[day];
        if (dayData.enabled) {
          dataToSave[day] = {
            start: dayData.start,
            end: dayData.end,
            location: dayData.location,
            enabled: true,
          };
        } else {
          dataToSave[day] = null;
        }
      }

      const response = await openProjectService.saveUserWorkingHours(userUuid, dataToSave);
      if (response.success) {
        onSave(dataToSave);
      } else {
        setError('Failed to save working hours');
      }
    } catch (err: any) {
      console.error('Error saving working hours:', err);
      setError(err.response?.data?.message || 'Unable to save working hours');
    } finally {
      setSaving(false);
    }
  };

  const enabledDays = DAYS_ORDER.filter((day) => workingHours[day]?.enabled);
  const firstEnabledDay = enabledDays[0];

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 0.5, mb: 3 }}>
        {DAYS_ORDER.map((day) => {
          const isEnabled = workingHours[day]?.enabled;
          return (
            <Tooltip key={day} title={`${isEnabled ? 'Disable' : 'Enable'} ${DAY_LABELS[day]}`}>
              <Chip
                label={DAY_ABBREVIATIONS[day]}
                size="small"
                onClick={() => toggleDay(day)}
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  backgroundColor: isEnabled ? 'primary.main' : 'action.disabledBackground',
                  color: isEnabled ? 'primary.contrastText' : 'text.disabled',
                  fontWeight: 600,
                  cursor: 'pointer',
                  '&:hover': {
                    backgroundColor: isEnabled ? 'primary.dark' : 'action.hover',
                  },
                  '& .MuiChip-label': {
                    px: 0,
                  },
                }}
              />
            </Tooltip>
          );
        })}
      </Box>

      <Box sx={{ display: 'flex', mb: 2, gap: 2, alignItems: 'center' }}>
        <Typography variant="caption" color="text.secondary" sx={{ width: 100 }}>
          
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ width: 240, textAlign: 'center' }}>
          WORKING HOURS
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ width: 120 }}>
          WORKING LOCATION
        </Typography>
        <Box sx={{ width: 40 }} />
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
              py: 1,
              gap: 2,
              borderBottom: '1px solid',
              borderColor: 'divider',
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

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: 240 }}>
              <TextField
                type="time"
                size="small"
                value={dayData.start}
                onChange={(e) => updateDayField(day, 'start', e.target.value)}
                sx={{
                  width: 100,
                  '& .MuiInputBase-input': {
                    py: 0.75,
                    px: 1,
                    fontSize: '0.875rem',
                  },
                }}
              />
              <Typography variant="body2" color="text.secondary">
                to
              </Typography>
              <TextField
                type="time"
                size="small"
                value={dayData.end}
                onChange={(e) => updateDayField(day, 'end', e.target.value)}
                sx={{
                  width: 100,
                  '& .MuiInputBase-input': {
                    py: 0.75,
                    px: 1,
                    fontSize: '0.875rem',
                  },
                }}
              />
            </Box>

            <FormControl size="small" sx={{ width: 120 }}>
              <Select
                value={dayData.location}
                onChange={(e) => updateDayField(day, 'location', e.target.value)}
                sx={{
                  '& .MuiSelect-select': {
                    py: 0.75,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                  },
                }}
              >
                <MenuItem value="home">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <HomeIcon sx={{ fontSize: 16 }} />
                    Home
                  </Box>
                </MenuItem>
                <MenuItem value="office">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <OfficeIcon sx={{ fontSize: 16 }} />
                    Office
                  </Box>
                </MenuItem>
              </Select>
            </FormControl>

            {day === firstEnabledDay && enabledDays.length > 1 && (
              <Tooltip title="Copy to all enabled days">
                <IconButton size="small" onClick={() => copyToAll(day)}>
                  <CopyIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        );
      })}

      {enabledDays.length === 0 && (
        <Alert severity="info" sx={{ my: 2 }}>
          Click on the day circles above to enable working days
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
        <Button variant="outlined" onClick={onCancel} disabled={saving} startIcon={<CloseIcon />}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={saving}
          startIcon={saving ? <CircularProgress size={16} /> : <CheckIcon />}
        >
          {saving ? 'Saving...' : 'Save changes'}
        </Button>
      </Box>
    </Box>
  );
};

export default WorkingHoursEditor;

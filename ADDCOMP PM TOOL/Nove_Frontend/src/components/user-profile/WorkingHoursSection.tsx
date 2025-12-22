import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Chip,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  Button,
  Select,
  MenuItem,
  FormControl,
  TextField,
} from '@mui/material';
import {
  Home as HomeIcon,
  Business as OfficeIcon,
  Refresh as RefreshIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  ContentCopy as CopyIcon,
  LocationOn as LocationIcon,
  QuestionMark as UnspecifiedIcon,
  Place as PlaceIcon,
} from '@mui/icons-material';
import { MuiStandardCard } from 'src/mui-components/MuiStandardCard';
import openProjectService from 'src/services/openProjectService';

interface WorkingPeriod {
  start: string;
  end: string;
  location: string;
}

interface DaySchedule {
  enabled: boolean;
  periods: WorkingPeriod[];
}

interface WorkingHoursData {
  [key: string]: DaySchedule | string | undefined;
  timezone?: string;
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

const LOCATION_OPTIONS = [
  { value: 'office', label: 'Office', icon: OfficeIcon },
  { value: 'home', label: 'Home', icon: HomeIcon },
  { value: 'unspecified', label: 'Unspecified', icon: UnspecifiedIcon },
  { value: 'another_office', label: 'Another office', icon: LocationIcon },
  { value: 'somewhere_else', label: 'Somewhere else', icon: PlaceIcon },
];

const defaultPeriod: WorkingPeriod = {
  start: '09:00',
  end: '17:00',
  location: 'home',
};

const defaultDaySchedule: DaySchedule = {
  enabled: false,
  periods: [{ ...defaultPeriod }],
};

const getLocationIcon = (location: string) => {
  const option = LOCATION_OPTIONS.find((opt) => opt.value === location);
  const Icon = option?.icon || HomeIcon;
  return <Icon sx={{ fontSize: 16 }} />;
};

export const WorkingHoursSection: React.FC<WorkingHoursSectionProps> = ({ userUuid }) => {
  const [workingHours, setWorkingHours] = useState<{ [key: string]: DaySchedule }>({});
  const [timezone, setTimezone] = useState<string>('Europe/Helsinki');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  const initializeDefaults = () => {
    const initial: { [key: string]: DaySchedule } = {};
    for (const day of DAYS_ORDER) {
      const isWeekday = !['saturday', 'sunday'].includes(day);
      initial[day] = {
        enabled: isWeekday,
        periods: [{ ...defaultPeriod }],
      };
    }
    return initial;
  };

  const fetchWorkingHours = async () => {
    if (!userUuid) return;

    setLoading(true);
    setError(null);

    try {
      const response = await openProjectService.fetchUserWorkingHours(userUuid);
      if (response.success && response.data) {
        const raw = response.data.workingHours;
        if (raw && typeof raw === 'object') {
          const converted: { [key: string]: DaySchedule } = {};
          setTimezone(raw.timezone || 'Europe/Helsinki');

          for (const day of DAYS_ORDER) {
            const dayData = raw[day];
            if (dayData && typeof dayData === 'object') {
              if ('periods' in dayData && Array.isArray(dayData.periods)) {
                const periods = dayData.periods.length > 0
                  ? dayData.periods.map((p: any) => ({
                      start: p.start || '09:00',
                      end: p.end || '17:00',
                      location: p.location || 'home',
                    }))
                  : [{ ...defaultPeriod }];
                converted[day] = {
                  enabled: dayData.enabled !== false,
                  periods,
                };
              } else if ('start' in dayData) {
                converted[day] = {
                  enabled: dayData.enabled !== false,
                  periods: [
                    {
                      start: dayData.start || '09:00',
                      end: dayData.end || '17:00',
                      location: dayData.location || 'home',
                    },
                  ],
                };
              } else {
                converted[day] = { ...defaultDaySchedule, periods: [{ ...defaultPeriod }] };
              }
            } else {
              const isWeekday = !['saturday', 'sunday'].includes(day);
              converted[day] = {
                enabled: isWeekday,
                periods: [{ ...defaultPeriod }],
              };
            }
          }
          setWorkingHours(converted);
        } else {
          setWorkingHours(initializeDefaults());
        }
      } else {
        setWorkingHours(initializeDefaults());
      }
    } catch (err) {
      console.error('Error fetching working hours:', err);
      setWorkingHours(initializeDefaults());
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
        await fetchWorkingHours();
      } else {
        setError('Failed to sync from Google Calendar');
      }
    } catch (err: any) {
      console.error('Error syncing working hours:', err);
      setError(err.response?.data?.message || 'Unable to sync from Google Calendar');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkingHours();
  }, [userUuid]);

  const toggleDay = (day: string) => {
    setWorkingHours((prev) => {
      const currentDay = prev[day] || { enabled: false, periods: [] };
      const willBeEnabled = !currentDay.enabled;
      const periods = willBeEnabled && (!currentDay.periods || currentDay.periods.length === 0)
        ? [{ ...defaultPeriod }]
        : [...(currentDay.periods || [])];
      if (willBeEnabled && periods.length === 0) {
        periods.push({ ...defaultPeriod });
      }
      return {
        ...prev,
        [day]: {
          enabled: willBeEnabled,
          periods,
        },
      };
    });
    setHasChanges(true);
  };

  const updatePeriod = (day: string, periodIndex: number, field: keyof WorkingPeriod, value: string) => {
    setWorkingHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        periods: prev[day].periods.map((p, i) => (i === periodIndex ? { ...p, [field]: value } : p)),
      },
    }));
    setHasChanges(true);
  };

  const addPeriod = (day: string) => {
    setWorkingHours((prev) => {
      const lastPeriod = prev[day].periods[prev[day].periods.length - 1];
      const newStart = lastPeriod ? lastPeriod.end : '17:00';
      const newEnd = '21:00';
      return {
        ...prev,
        [day]: {
          ...prev[day],
          periods: [...prev[day].periods, { start: newStart, end: newEnd, location: lastPeriod?.location || 'home' }],
        },
      };
    });
    setHasChanges(true);
  };

  const removePeriod = (day: string, periodIndex: number) => {
    setWorkingHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        periods: prev[day].periods.filter((_, i) => i !== periodIndex),
      },
    }));
    setHasChanges(true);
  };

  const copyToAll = () => {
    const enabledDays = DAYS_ORDER.filter((d) => workingHours[d]?.enabled);
    if (enabledDays.length === 0) return;
    
    const firstEnabled = enabledDays[0];
    const sourcePeriods = workingHours[firstEnabled].periods;

    setWorkingHours((prev) => {
      const updated = { ...prev };
      for (const day of enabledDays) {
        if (day !== firstEnabled) {
          updated[day] = {
            ...prev[day],
            periods: sourcePeriods.map((p) => ({ ...p })),
          };
        }
      }
      return updated;
    });
    setHasChanges(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);

    try {
      const dataToSave: WorkingHoursData = { timezone };

      for (const day of DAYS_ORDER) {
        const dayData = workingHours[day];
        if (dayData.enabled && dayData.periods.length > 0) {
          dataToSave[day] = {
            enabled: true,
            periods: dayData.periods,
          };
        } else {
          dataToSave[day] = {
            enabled: false,
            periods: [],
          };
        }
      }

      const response = await openProjectService.saveUserWorkingHours(userUuid, dataToSave);
      if (response.success) {
        setHasChanges(false);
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

  return (
    <MuiStandardCard
      title="Working Hours & Location"
      sx={{ mt: 2 }}
      action={
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <Tooltip title="Sync location from Google Calendar">
            <IconButton size="small" onClick={syncWorkingHours} disabled={loading || saving}>
              <RefreshIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
        </Box>
      }
    >
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress size={32} />
        </Box>
      ) : (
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

          {enabledDays.length > 0 && (
            <>
              <Box sx={{ display: 'flex', mb: 1, gap: 2, alignItems: 'center' }}>
                <Typography variant="caption" color="text.secondary" sx={{ width: 90 }}>
                  
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ width: 200, textAlign: 'center' }}>
                  WORKING HOURS
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ width: 150 }}>
                  WORKING LOCATION
                </Typography>
                <Box sx={{ width: 80 }} />
              </Box>

              {DAYS_ORDER.map((day) => {
                const dayData = workingHours[day];
                if (!dayData?.enabled) return null;

                return (
                  <Box key={day} sx={{ mb: 1 }}>
                    {dayData.periods.map((period, periodIndex) => (
                      <Box
                        key={periodIndex}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          py: 0.75,
                          gap: 2,
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{
                            width: 90,
                            fontWeight: periodIndex === 0 ? 500 : 400,
                            color: periodIndex === 0 ? 'text.primary' : 'transparent',
                          }}
                        >
                          {periodIndex === 0 ? DAY_LABELS[day] : ''}
                        </Typography>

                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: 200 }}>
                          <TextField
                            type="time"
                            size="small"
                            value={period.start}
                            onChange={(e) => updatePeriod(day, periodIndex, 'start', e.target.value)}
                            sx={{
                              width: 90,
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
                            value={period.end}
                            onChange={(e) => updatePeriod(day, periodIndex, 'end', e.target.value)}
                            sx={{
                              width: 90,
                              '& .MuiInputBase-input': {
                                py: 0.75,
                                px: 1,
                                fontSize: '0.875rem',
                              },
                            }}
                          />
                        </Box>

                        <FormControl size="small" sx={{ width: 150 }}>
                          <Select
                            value={period.location}
                            onChange={(e) => updatePeriod(day, periodIndex, 'location', e.target.value)}
                            sx={{
                              '& .MuiSelect-select': {
                                py: 0.75,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.5,
                              },
                            }}
                            renderValue={(value) => {
                              const opt = LOCATION_OPTIONS.find((o) => o.value === value);
                              return (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                  {getLocationIcon(value)}
                                  {opt?.label || value}
                                </Box>
                              );
                            }}
                          >
                            {LOCATION_OPTIONS.map((opt) => (
                              <MenuItem key={opt.value} value={opt.value}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <opt.icon sx={{ fontSize: 18, color: 'text.secondary' }} />
                                  {opt.label}
                                </Box>
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>

                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, width: 80 }}>
                          <Tooltip title="Add another working hours period to this day">
                            <IconButton
                              size="small"
                              onClick={() => addPeriod(day)}
                              sx={{ p: 0.5 }}
                            >
                              <AddIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                          </Tooltip>
                          {dayData.periods.length > 1 && (
                            <Tooltip title="Remove this period">
                              <IconButton
                                size="small"
                                onClick={() => removePeriod(day, periodIndex)}
                                sx={{ p: 0.5 }}
                              >
                                <RemoveIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </Tooltip>
                          )}
                          {periodIndex === 0 && day === enabledDays[0] && enabledDays.length > 1 && (
                            <Tooltip title="Copy to all">
                              <IconButton size="small" onClick={copyToAll} sx={{ p: 0.5 }}>
                                <CopyIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </Box>
                    ))}
                  </Box>
                );
              })}
            </>
          )}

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

          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2, mb: 2 }}>
            Only people who can view your free/busy availability can see your working hours and location.
          </Typography>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              onClick={handleSave}
              disabled={saving || !hasChanges}
              sx={{ minWidth: 120 }}
            >
              {saving ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Save changes'}
            </Button>
          </Box>
        </Box>
      )}
    </MuiStandardCard>
  );
};

export default WorkingHoursSection;

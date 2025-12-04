import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Container,
  Stack,
  Button,
  IconButton,
  Grid,
  Chip,
  Avatar,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tooltip,
  LinearProgress,
  Paper,
  Divider,
  ToggleButton,
  ToggleButtonGroup,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  AccessTime as TimeIcon,
  ChevronLeft,
  ChevronRight,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CalendarMonth,
  ViewWeek,
  Today,
  PlayArrow,
  Stop,
} from '@mui/icons-material';
import { useDispatch } from 'react-redux';
import { openSnackbarDialog } from 'src/redux/child-reducers/loading-and-snackbar/loading-and-snackbar.reducer';
import { openProjectService, Project, WorkPackage } from 'src/services/openProjectService';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { MuiFormFields } from 'src/mui-components';
import { OpenProjectAutoSearch } from 'src/components/AutoCompleteSearches';
import { useAuthContext } from 'src/auth/hooks';

const TIMER_STORAGE_KEY_PREFIX = 'nove_time_tracker_timer_';

const stringToColor = (string: string) => {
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

interface TimeEntry {
  id: number;
  entry_uuid: string;
  work_package_id?: number;
  project_id?: number;
  user_uuid: string;
  activity_id?: number;
  hours: number;
  comments?: string;
  spent_on: string;
  work_package_subject?: string;
  wp_number?: string;
  wp_uuid?: string;
  project_name?: string;
  project_uuid?: string;
  activity_name?: string;
  user_name?: string;
  user_photo?: string;
}

interface Activity {
  id: number;
  name: string;
  is_default: boolean;
}

interface DaySummary {
  total_hours: number;
  entry_count: number;
}

interface CalendarData {
  year: number;
  month: number;
  entries_by_date: Record<string, TimeEntry[]>;
  daily_summary: Record<string, DaySummary>;
  month_summary: {
    total_hours: number;
    total_entries: number;
    working_days: number;
    average_hours_per_day: number;
  };
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const getWeeksInMonth = (year: number, month: number): Date[][] => {
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  
  const weeks: Date[][] = [];
  let currentWeek: Date[] = [];
  
  const firstDayOfWeek = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const prevDate = new Date(year, month - 1, -i);
    currentWeek.push(prevDate);
  }
  
  for (let day = 1; day <= lastDay.getDate(); day++) {
    const date = new Date(year, month - 1, day);
    currentWeek.push(date);
    
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }
  
  if (currentWeek.length > 0) {
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    let nextDay = 1;
    while (currentWeek.length < 7) {
      currentWeek.push(new Date(nextYear, nextMonth - 1, nextDay++));
    }
    weeks.push(currentWeek);
  }
  
  return weeks;
};

const formatDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const TimeEntryDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onSave: (entry: Partial<TimeEntry & { project_uuid?: string; wp_uuid?: string }>) => void;
  entry?: TimeEntry | null;
  selectedDate?: string;
  activities: Activity[];
  timerHours?: number;
}> = ({ open, onClose, onSave, entry, selectedDate, activities, timerHours }) => {
  const [formData, setFormData] = useState<{
    hours: number;
    comments: string;
    activity_id: number | string;
    spent_on: string;
  }>({
    hours: timerHours || entry?.hours || 1,
    comments: entry?.comments || '',
    activity_id: entry?.activity_id || '',
    spent_on: entry?.spent_on || selectedDate || formatDateKey(new Date()),
  });
  
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedWorkPackage, setSelectedWorkPackage] = useState<WorkPackage | null>(null);
  const [loadingWorkPackages, setLoadingWorkPackages] = useState(false);

  useEffect(() => {
    if (entry) {
      setFormData({
        hours: entry.hours,
        comments: entry.comments || '',
        activity_id: entry.activity_id || '',
        spent_on: entry.spent_on,
      });
      if (entry.project_uuid && entry.project_name) {
        setSelectedProject({
          project_uuid: entry.project_uuid,
          name: entry.project_name,
        } as Project);
      }
    } else {
      setFormData({
        hours: timerHours || 1,
        comments: '',
        activity_id: activities.find(a => a.is_default)?.id || '',
        spent_on: selectedDate || formatDateKey(new Date()),
      });
      setSelectedProject(null);
      setSelectedWorkPackage(null);
    }
  }, [entry, selectedDate, activities, timerHours]);

  useEffect(() => {
    if (selectedProject?.project_uuid) {
      fetchWorkPackages(selectedProject.project_uuid);
    } else {
      setWorkPackages([]);
      setSelectedWorkPackage(null);
    }
  }, [selectedProject]);

  const fetchWorkPackages = async (projectUuid: string) => {
    setLoadingWorkPackages(true);
    try {
      const response = await openProjectService.getWorkPackages(projectUuid, { limit: 100 });
      if (response.success) {
        setWorkPackages(response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch work packages:', error);
    } finally {
      setLoadingWorkPackages(false);
    }
  };

  const handleSubmit = () => {
    onSave({
      ...formData,
      activity_id: typeof formData.activity_id === 'number' ? formData.activity_id : undefined,
      project_uuid: selectedProject?.project_uuid,
      wp_uuid: selectedWorkPackage?.wp_uuid,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{entry ? 'Edit Time Entry' : 'Log Time'}</DialogTitle>
      <DialogContent>
        <Stack spacing={3} sx={{ mt: 2 }}>
          <OpenProjectAutoSearch
            label="Project"
            placeholder="Search projects..."
            value={selectedProject}
            onChange={(project) => setSelectedProject(project)}
            width="100%"
            status="all"
          />
          
          <MuiFormFields.MuiAutocomplete
            name="work_package"
            label="Work Package"
            placeholder={selectedProject ? "Select a work package" : "Select a project first"}
            value={selectedWorkPackage}
            onChange={(_, value) => setSelectedWorkPackage(value as WorkPackage | null)}
            options={workPackages}
            getOptionLabel={(option) => `#${(option as WorkPackage).wp_number || (option as WorkPackage).id} ${(option as WorkPackage).subject}`}
            loading={loadingWorkPackages}
            disabled={!selectedProject}
            renderOption={(props, option) => (
              <li {...props}>
                <Stack>
                  <Typography variant="body2" fontWeight={600}>
                    #{(option as WorkPackage).wp_number || (option as WorkPackage).id} {(option as WorkPackage).subject}
                  </Typography>
                  {(option as WorkPackage).type_name && (
                    <Typography variant="caption" color="text.secondary">
                      {(option as WorkPackage).type_name}
                    </Typography>
                  )}
                </Stack>
              </li>
            )}
          />
          
          <MuiFormFields.MuiDatePickerV3
            label="Date"
            value={formData.spent_on || ''}
            onChange={(date) => setFormData({ ...formData, spent_on: date || '' })}
          />
          
          <MuiFormFields.MuiNumberField
            name="hours"
            label="Hours"
            value={formData.hours}
            onChange={(e) => setFormData({ ...formData, hours: parseFloat(e.target.value) || 0 })}
            inputProps={{ min: 0.25, max: 24, step: 0.25 }}
          />
          
          <FormControl fullWidth>
            <InputLabel>Activity</InputLabel>
            <Select
              value={formData.activity_id}
              onChange={(e) => setFormData({ ...formData, activity_id: e.target.value as number })}
              label="Activity"
            >
              <MenuItem value="">
                <em>None</em>
              </MenuItem>
              {activities.map((activity) => (
                <MenuItem key={activity.id} value={activity.id}>
                  {activity.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <MuiFormFields.MuiTextField
            name="comments"
            label="Comments"
            value={formData.comments}
            onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
            multiline
            rows={3}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={formData.hours <= 0}>
          {entry ? 'Update' : 'Log Time'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const TimeTrackingView: React.FC = () => {
  const dispatch = useDispatch();
  const { user } = useAuthContext();
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState<CalendarData | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<TimeEntry | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerStartTime, setTimerStartTime] = useState<number | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerHoursForDialog, setTimerHoursForDialog] = useState<number | undefined>(undefined);

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;

  const timerStorageKey = useMemo(() => 
    user?.user_uuid ? `${TIMER_STORAGE_KEY_PREFIX}${user.user_uuid}` : null
  , [user?.user_uuid]);

  // Load timer state from localStorage on mount (scoped per user)
  useEffect(() => {
    if (!timerStorageKey) return;
    
    try {
      const savedTimer = localStorage.getItem(timerStorageKey);
      if (savedTimer) {
        const { startTime, running } = JSON.parse(savedTimer);
        if (running && startTime) {
          const elapsedSeconds = Math.floor((Date.now() - startTime) / 1000);
          setTimerStartTime(startTime);
          setTimerSeconds(elapsedSeconds);
          setTimerRunning(true);
        }
      }
    } catch (error) {
      console.error('Error loading timer state:', error);
    }
  }, [timerStorageKey]);

  // Save timer state to localStorage when it changes (scoped per user)
  useEffect(() => {
    if (!timerStorageKey) return;
    
    try {
      if (timerRunning && timerStartTime) {
        localStorage.setItem(timerStorageKey, JSON.stringify({
          startTime: timerStartTime,
          running: true,
        }));
      } else {
        localStorage.removeItem(timerStorageKey);
      }
    } catch (error) {
      console.error('Error saving timer state:', error);
    }
  }, [timerRunning, timerStartTime, timerStorageKey]);

  const fetchCalendarData = useCallback(async () => {
    setLoading(true);
    try {
      const [calendarResponse, activitiesResponse] = await Promise.all([
        openProjectService.getTimeCalendarData(currentYear, currentMonth),
        openProjectService.getTimeEntryActivities(),
      ]);

      if (calendarResponse.success) {
        setCalendarData(calendarResponse.data);
      }
      if (activitiesResponse.success) {
        setActivities(activitiesResponse.data);
      }
    } catch (error) {
      console.error('Error fetching calendar data:', error);
      dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to load time tracking data' }));
    } finally {
      setLoading(false);
    }
  }, [currentYear, currentMonth, dispatch]);

  useEffect(() => {
    fetchCalendarData();
  }, [fetchCalendarData]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerRunning && timerStartTime) {
      interval = setInterval(() => {
        const elapsedSeconds = Math.floor((Date.now() - timerStartTime) / 1000);
        setTimerSeconds(elapsedSeconds);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning, timerStartTime]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 2, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleDayClick = (date: Date) => {
    setSelectedDate(formatDateKey(date));
    setSelectedEntry(null);
    setDialogOpen(true);
  };

  const handleEntryClick = (entry: TimeEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedEntry(entry);
    setSelectedDate(entry.spent_on);
    setDialogOpen(true);
  };

  const handleDeleteEntry = async (entry: TimeEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this time entry?')) {
      try {
        const response = await openProjectService.deleteTimeEntry(entry.entry_uuid);
        if (response.success) {
          dispatch(openSnackbarDialog({ variant: 'success', message: 'Time entry deleted' }));
          fetchCalendarData();
        }
      } catch (error) {
        dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to delete time entry' }));
      }
    }
  };

  const handleSaveEntry = async (entryData: Partial<TimeEntry & { project_uuid?: string; wp_uuid?: string }>) => {
    try {
      if (selectedEntry) {
        const response = await openProjectService.updateTimeEntry(selectedEntry.entry_uuid, {
          hours: entryData.hours,
          comments: entryData.comments,
          activity_id: entryData.activity_id,
          spent_on: entryData.spent_on,
        });
        if (response.success) {
          dispatch(openSnackbarDialog({ variant: 'success', message: 'Time entry updated' }));
        }
      } else {
        const response = await openProjectService.createTimeEntry({
          hours: entryData.hours!,
          comments: entryData.comments,
          activity_id: entryData.activity_id,
          spent_on: entryData.spent_on!,
          project_uuid: entryData.project_uuid,
          wp_uuid: entryData.wp_uuid,
        });
        if (response.success) {
          dispatch(openSnackbarDialog({ variant: 'success', message: 'Time entry created' }));
        }
      }
      setDialogOpen(false);
      fetchCalendarData();
    } catch (error) {
      dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to save time entry' }));
    }
  };

  const handleStartTimer = () => {
    const now = Date.now();
    setTimerStartTime(now);
    setTimerSeconds(0);
    setTimerRunning(true);
    dispatch(openSnackbarDialog({ variant: 'info', message: 'Timer started. It will keep running even if you navigate away.' }));
  };

  const handleStopTimer = () => {
    setTimerRunning(false);
    setTimerStartTime(null);
    
    // Calculate hours from timer (round to nearest 0.25 hour, minimum 0.25 if any time tracked)
    const hours = timerSeconds >= 60 ? Math.max(0.25, Math.round((timerSeconds / 3600) * 4) / 4) : 0;
    
    if (hours > 0) {
      // Set the timer hours for dialog to pre-fill
      setTimerHoursForDialog(hours);
      setSelectedDate(formatDateKey(new Date()));
      setSelectedEntry(null);
      setDialogOpen(true);
    } else {
      dispatch(openSnackbarDialog({ variant: 'warning', message: 'Timer was less than 1 minute. No time entry created.' }));
      setTimerSeconds(0);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setTimerHoursForDialog(undefined);
  };

  const formatTimer = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const weeks = useMemo(() => getWeeksInMonth(currentYear, currentMonth), [currentYear, currentMonth]);
  const today = formatDateKey(new Date());

  const getHoursColor = (hours: number): string => {
    if (hours >= 8) return 'success.main';
    if (hours >= 4) return 'warning.main';
    return 'error.main';
  };

  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <CustomBreadcrumbs
          heading="My Time Tracking"
          links={[
            { name: 'Dashboard', href: '/' },
            { name: 'My Time Tracking' },
          ]}
          action={
            <Stack direction="row" spacing={2}>
              {timerRunning ? (
                <Button
                  variant="contained"
                  color="error"
                  startIcon={<Stop />}
                  onClick={handleStopTimer}
                >
                  Stop ({formatTimer(timerSeconds)})
                </Button>
              ) : (
                <Button
                  variant="outlined"
                  startIcon={<PlayArrow />}
                  onClick={handleStartTimer}
                >
                  Start Timer
                </Button>
              )}
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => {
                  setTimerHoursForDialog(undefined);
                  setSelectedDate(formatDateKey(new Date()));
                  setSelectedEntry(null);
                  setDialogOpen(true);
                }}
              >
                Log Time
              </Button>
            </Stack>
          }
        />

        <Grid container spacing={3}>
          <Grid item xs={12} md={9}>
            <Card>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <IconButton onClick={handlePrevMonth}>
                      <ChevronLeft />
                    </IconButton>
                    <Typography variant="h5" sx={{ minWidth: 180, textAlign: 'center' }}>
                      {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </Typography>
                    <IconButton onClick={handleNextMonth}>
                      <ChevronRight />
                    </IconButton>
                    <Button variant="outlined" size="small" startIcon={<Today />} onClick={handleToday}>
                      Today
                    </Button>
                  </Stack>
                  <ToggleButtonGroup
                    value={viewMode}
                    exclusive
                    onChange={(_, value) => value && setViewMode(value)}
                    size="small"
                  >
                    <ToggleButton value="month">
                      <CalendarMonth sx={{ mr: 1 }} /> Month
                    </ToggleButton>
                    <ToggleButton value="week">
                      <ViewWeek sx={{ mr: 1 }} /> Week
                    </ToggleButton>
                  </ToggleButtonGroup>
                </Stack>

                {loading ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress />
                  </Box>
                ) : (
                  <Box>
                    <Grid container spacing={0}>
                      {WEEKDAYS.map((day) => (
                        <Grid item xs key={day} sx={{ textAlign: 'center', py: 1, bgcolor: 'grey.100' }}>
                          <Typography variant="subtitle2" color="text.secondary">
                            {day}
                          </Typography>
                        </Grid>
                      ))}
                    </Grid>
                    {weeks.map((week, weekIndex) => (
                      <Grid container spacing={0} key={weekIndex}>
                        {week.map((date, dayIndex) => {
                          const dateKey = formatDateKey(date);
                          const isCurrentMonth = date.getMonth() + 1 === currentMonth;
                          const isToday = dateKey === today;
                          const daySummary = calendarData?.daily_summary[dateKey];
                          const entries = calendarData?.entries_by_date[dateKey] || [];
                          const isWeekend = dayIndex >= 5;

                          return (
                            <Grid
                              item
                              xs
                              key={dateKey}
                              sx={{
                                minHeight: 120,
                                border: '1px solid',
                                borderColor: 'divider',
                                bgcolor: isWeekend ? 'grey.50' : 'background.paper',
                                opacity: isCurrentMonth ? 1 : 0.5,
                                cursor: 'pointer',
                                '&:hover': { bgcolor: 'action.hover' },
                                position: 'relative',
                              }}
                              onClick={() => handleDayClick(date)}
                            >
                              <Box sx={{ p: 1 }}>
                                <Stack direction="row" justifyContent="space-between" alignItems="center">
                                  <Typography
                                    variant="body2"
                                    sx={{
                                      fontWeight: isToday ? 700 : 400,
                                      color: isToday ? 'primary.main' : 'text.primary',
                                      width: 24,
                                      height: 24,
                                      borderRadius: '50%',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      bgcolor: isToday ? 'primary.main' : 'transparent',
                                      ...(isToday && { color: 'primary.contrastText' }),
                                    }}
                                  >
                                    {date.getDate()}
                                  </Typography>
                                  {daySummary && (
                                    <Chip
                                      label={`${daySummary.total_hours}h`}
                                      size="small"
                                      sx={{
                                        height: 20,
                                        fontSize: 11,
                                        bgcolor: getHoursColor(daySummary.total_hours),
                                        color: 'white',
                                      }}
                                    />
                                  )}
                                </Stack>
                                <Stack spacing={0.5} sx={{ mt: 1, maxHeight: 60, overflow: 'hidden' }}>
                                  {entries.slice(0, 2).map((entry) => (
                                    <Paper
                                      key={entry.entry_uuid}
                                      elevation={0}
                                      sx={{
                                        p: 0.5,
                                        bgcolor: 'primary.lighter',
                                        borderRadius: 0.5,
                                        cursor: 'pointer',
                                        '&:hover': { bgcolor: 'primary.light' },
                                      }}
                                      onClick={(e) => handleEntryClick(entry, e)}
                                    >
                                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                                        <Typography variant="caption" noWrap sx={{ maxWidth: 80 }}>
                                          {entry.activity_name || entry.project_name || 'Time'}
                                        </Typography>
                                        <Typography variant="caption" fontWeight={600}>
                                          {entry.hours}h
                                        </Typography>
                                      </Stack>
                                    </Paper>
                                  ))}
                                  {entries.length > 2 && (
                                    <Typography variant="caption" color="text.secondary">
                                      +{entries.length - 2} more
                                    </Typography>
                                  )}
                                </Stack>
                              </Box>
                            </Grid>
                          );
                        })}
                      </Grid>
                    ))}
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={3}>
            <Stack spacing={2}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Month Summary
                  </Typography>
                  {calendarData?.month_summary && (
                    <Stack spacing={2}>
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          Total Hours
                        </Typography>
                        <Typography variant="h4" color="primary.main">
                          {calendarData.month_summary.total_hours}h
                        </Typography>
                      </Box>
                      <Divider />
                      <Grid container spacing={2}>
                        <Grid item xs={6}>
                          <Typography variant="body2" color="text.secondary">
                            Entries
                          </Typography>
                          <Typography variant="h6">
                            {calendarData.month_summary.total_entries}
                          </Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="body2" color="text.secondary">
                            Work Days
                          </Typography>
                          <Typography variant="h6">
                            {calendarData.month_summary.working_days}
                          </Typography>
                        </Grid>
                      </Grid>
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          Avg Hours/Day
                        </Typography>
                        <Typography variant="h6">
                          {calendarData.month_summary.average_hours_per_day}h
                        </Typography>
                      </Box>
                    </Stack>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Quick Actions
                  </Typography>
                  <Stack spacing={1}>
                    <Button
                      fullWidth
                      variant="outlined"
                      startIcon={<AddIcon />}
                      onClick={() => {
                        setSelectedDate(formatDateKey(new Date()));
                        setSelectedEntry(null);
                        setDialogOpen(true);
                      }}
                    >
                      Log Time for Today
                    </Button>
                  </Stack>
                </CardContent>
              </Card>

              {activities.length > 0 && (
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Activities
                    </Typography>
                    <Stack spacing={1}>
                      {activities.map((activity) => (
                        <Chip
                          key={activity.id}
                          label={activity.name}
                          size="small"
                          variant={activity.is_default ? 'filled' : 'outlined'}
                          color={activity.is_default ? 'primary' : 'default'}
                        />
                      ))}
                    </Stack>
                  </CardContent>
                </Card>
              )}
            </Stack>
          </Grid>
        </Grid>

        <TimeEntryDialog
          open={dialogOpen}
          onClose={handleDialogClose}
          onSave={handleSaveEntry}
          entry={selectedEntry}
          selectedDate={selectedDate || undefined}
          activities={activities}
          timerHours={timerHoursForDialog}
        />
      </Stack>
    </Container>
  );
};

export default TimeTrackingView;

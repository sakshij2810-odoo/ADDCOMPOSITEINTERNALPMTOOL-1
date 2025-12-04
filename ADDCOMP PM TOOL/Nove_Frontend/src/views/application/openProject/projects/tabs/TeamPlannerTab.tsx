import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  IconButton,
  Avatar,
  Tooltip,
  ToggleButton,
  ToggleButtonGroup,
  CircularProgress,
  Chip,
  LinearProgress,
} from '@mui/material';
import {
  Groups as TeamIcon,
  ChevronLeft,
  ChevronRight,
  Today,
  PersonAdd,
  Close,
} from '@mui/icons-material';
import { useDispatch } from 'react-redux';
import { openSnackbarDialog } from 'src/redux/child-reducers/loading-and-snackbar/loading-and-snackbar.reducer';
import { openProjectService } from 'src/services/openProjectService';
import { UserAutoSearchMultiSelect } from 'src/components/AutoCompleteSearches';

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

interface WorkPackage {
  id: number;
  wp_uuid: string;
  subject: string;
  start_date?: string;
  due_date?: string;
  estimated_hours?: number;
  done_ratio?: number;
  type_name?: string;
  type_color?: string;
  status_name?: string;
  status_color?: string;
  priority_name?: string;
  project_name?: string;
}

interface AssigneeWorkload {
  user_uuid?: string;
  user_name: string;
  user_photo?: string;
  work_packages: WorkPackage[];
  total_estimated_hours: number;
  work_package_count: number;
}

interface Day {
  date: string;
  dayName: string;
  dayShort: string;
  isWeekend: boolean;
}

interface WorkloadData {
  view: string;
  start_date: string;
  end_date: string;
  days: Day[];
  assignees: AssigneeWorkload[];
  total_work_packages: number;
}

type ViewType = '1week' | '2weeks' | '4weeks' | '8weeks';

const VIEW_OPTIONS: { value: ViewType; label: string }[] = [
  { value: '1week', label: '1 Week' },
  { value: '2weeks', label: '2 Weeks' },
  { value: '4weeks', label: '4 Weeks' },
  { value: '8weeks', label: '8 Weeks' },
];

interface TeamPlannerTabProps {
  project: any;
}

const getMondayOfWeek = (date: Date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d;
};

const formatDateKey = (date: Date) => {
  return date.toISOString().split('T')[0];
};

interface WorkPackageChipProps {
  wp: WorkPackage;
  compact?: boolean;
}

const WorkPackageChip: React.FC<WorkPackageChipProps> = ({ wp, compact }) => {
  return (
    <Tooltip
      title={
        <Box>
          <Typography variant="subtitle2">{wp.subject}</Typography>
          <Typography variant="caption" display="block">
            Type: {wp.type_name || 'Unknown'}
          </Typography>
          <Typography variant="caption" display="block">
            Status: {wp.status_name || 'Unknown'}
          </Typography>
          {wp.estimated_hours && (
            <Typography variant="caption" display="block">
              Est: {wp.estimated_hours}h
            </Typography>
          )}
        </Box>
      }
      arrow
    >
      <Chip
        size="small"
        label={compact ? wp.subject.substring(0, 15) + (wp.subject.length > 15 ? '...' : '') : wp.subject}
        sx={{
          bgcolor: wp.type_color || '#1976d2',
          color: 'white',
          fontSize: '0.7rem',
          height: 24,
          maxWidth: compact ? 80 : 150,
          '& .MuiChip-label': {
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          },
        }}
      />
    </Tooltip>
  );
};

interface AssigneeRowProps {
  assignee: AssigneeWorkload;
  days: Day[];
  today: string;
}

const AssigneeRow: React.FC<AssigneeRowProps> = ({ assignee, days, today }) => {
  const getWorkPackagesForDay = (date: string) => {
    return (assignee.work_packages || []).filter((wp) => {
      if (!wp.start_date && !wp.due_date) return false;
      const start = wp.start_date || wp.due_date;
      const end = wp.due_date || wp.start_date;
      return start && end && date >= start && date <= end;
    });
  };

  return (
    <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box
        sx={{
          width: 200,
          minWidth: 200,
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          borderRight: '1px solid',
          borderColor: 'divider',
          position: 'sticky',
          left: 0,
          bgcolor: 'background.paper',
          zIndex: 1,
        }}
      >
        <Avatar
          src={assignee.user_photo}
          sx={{
            width: 32,
            height: 32,
            bgcolor: stringToColor(assignee.user_name),
            fontSize: 14,
          }}
        >
          {assignee.user_name.charAt(0)}
        </Avatar>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="body2" noWrap fontWeight={500}>
            {assignee.user_name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {assignee.work_package_count} task{assignee.work_package_count !== 1 ? 's' : ''}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', flex: 1 }}>
        {days.map((day) => {
          const dayWps = getWorkPackagesForDay(day.date);
          const isToday = day.date === today;
          return (
            <Box
              key={day.date}
              sx={{
                width: 100,
                minWidth: 100,
                p: 0.5,
                borderRight: '1px solid',
                borderColor: 'divider',
                bgcolor: day.isWeekend
                  ? 'grey.100'
                  : isToday
                  ? 'primary.lighter'
                  : 'background.paper',
                minHeight: 60,
              }}
            >
              <Stack spacing={0.5}>
                {dayWps.slice(0, 3).map((wp) => (
                  <WorkPackageChip key={wp.wp_uuid} wp={wp} compact />
                ))}
                {dayWps.length > 3 && (
                  <Typography variant="caption" color="text.secondary" sx={{ pl: 0.5 }}>
                    +{dayWps.length - 3} more
                  </Typography>
                )}
              </Stack>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};

export const TeamPlannerTab: React.FC<TeamPlannerTabProps> = ({ project }) => {
  const dispatch = useDispatch();
  const [view, setView] = useState<ViewType>('2weeks');
  const [startDate, setStartDate] = useState(() => getMondayOfWeek(new Date()));
  const [workloadData, setWorkloadData] = useState<WorkloadData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedUsers, setSelectedUsers] = useState<{ user_uuid: string; user_name: string; user_email: string }[]>([]);

  const fetchData = useCallback(async () => {
    if (!project?.project_uuid) return;

    setLoading(true);
    try {
      const response = await openProjectService.getTeamWorkload({
        start_date: formatDateKey(startDate),
        view,
        project_uuid: project.project_uuid,
        user_uuids: selectedUsers.length > 0 ? selectedUsers.map(u => u.user_uuid).join(',') : undefined,
      });

      if (response.success && response.data) {
        setWorkloadData(response.data);
      } else {
        setWorkloadData(null);
      }
    } catch (error) {
      console.error('Error fetching team planner data:', error);
      dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to load team planner data' }));
    } finally {
      setLoading(false);
    }
  }, [startDate, view, project?.project_uuid, selectedUsers, dispatch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePrevPeriod = () => {
    const newDate = new Date(startDate);
    switch (view) {
      case '1week':
        newDate.setDate(newDate.getDate() - 7);
        break;
      case '2weeks':
        newDate.setDate(newDate.getDate() - 14);
        break;
      case '4weeks':
        newDate.setDate(newDate.getDate() - 28);
        break;
      case '8weeks':
        newDate.setDate(newDate.getDate() - 56);
        break;
    }
    setStartDate(newDate);
  };

  const handleNextPeriod = () => {
    const newDate = new Date(startDate);
    switch (view) {
      case '1week':
        newDate.setDate(newDate.getDate() + 7);
        break;
      case '2weeks':
        newDate.setDate(newDate.getDate() + 14);
        break;
      case '4weeks':
        newDate.setDate(newDate.getDate() + 28);
        break;
      case '8weeks':
        newDate.setDate(newDate.getDate() + 56);
        break;
    }
    setStartDate(newDate);
  };

  const handleToday = () => {
    setStartDate(getMondayOfWeek(new Date()));
  };

  const today = formatDateKey(new Date());

  if (!project) {
    return null;
  }

  return (
    <Box sx={{ p: 2 }}>
      <Card>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <IconButton onClick={handlePrevPeriod} size="small">
                <ChevronLeft />
              </IconButton>
              <Typography variant="h6" sx={{ minWidth: 180, textAlign: 'center' }}>
                {workloadData?.start_date && workloadData?.end_date && (
                  <>
                    {new Date(workloadData.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    {' - '}
                    {new Date(workloadData.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </>
                )}
              </Typography>
              <IconButton onClick={handleNextPeriod} size="small">
                <ChevronRight />
              </IconButton>
              <Button variant="outlined" size="small" startIcon={<Today />} onClick={handleToday}>
                Today
              </Button>
            </Stack>

            <Stack direction="row" spacing={2} alignItems="center">
              <ToggleButtonGroup
                value={view}
                exclusive
                onChange={(_, value) => value && setView(value)}
                size="small"
              >
                {VIEW_OPTIONS.map(opt => (
                  <ToggleButton key={opt.value} value={opt.value}>
                    {opt.label}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>

              <Box sx={{ width: 250 }}>
                <UserAutoSearchMultiSelect
                  value={selectedUsers}
                  onSelect={(users) => setSelectedUsers(users)}
                  placeholder="Filter by assignee..."
                  mode="button"
                  buttonLabel="Add assignee"
                />
              </Box>
            </Stack>
          </Stack>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Box sx={{ overflow: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
              <Box sx={{ display: 'flex', position: 'sticky', top: 0, zIndex: 2 }}>
                <Box
                  sx={{
                    width: 200,
                    minWidth: 200,
                    p: 1,
                    bgcolor: 'grey.200',
                    borderRight: '1px solid',
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    position: 'sticky',
                    left: 0,
                    zIndex: 3,
                  }}
                >
                  <Typography variant="subtitle2">Assignee</Typography>
                </Box>
                <Box sx={{ display: 'flex', bgcolor: 'grey.200', borderBottom: '1px solid', borderColor: 'divider' }}>
                  {(workloadData?.days || []).map((day) => {
                    const isToday = day.date === today;
                    return (
                      <Box
                        key={day.date}
                        sx={{
                          width: 100,
                          minWidth: 100,
                          p: 1,
                          textAlign: 'center',
                          borderRight: '1px solid',
                          borderColor: 'divider',
                          bgcolor: day.isWeekend ? 'grey.300' : isToday ? 'primary.light' : 'grey.200',
                        }}
                      >
                        <Typography
                          variant="caption"
                          color={isToday ? 'primary.contrastText' : day.isWeekend ? 'text.secondary' : 'text.primary'}
                          fontWeight={isToday ? 700 : 400}
                        >
                          {day.dayShort}
                        </Typography>
                        <Typography
                          variant="body2"
                          fontWeight={isToday ? 700 : 500}
                          color={isToday ? 'primary.contrastText' : 'text.primary'}
                        >
                          {new Date(day.date).getDate()}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
              </Box>

              {(workloadData?.assignees || []).map((assignee) => (
                <AssigneeRow
                  key={assignee.user_uuid || 'unassigned'}
                  assignee={assignee}
                  days={workloadData?.days || []}
                  today={today}
                />
              ))}

              {(!workloadData?.assignees || workloadData.assignees.length === 0) && (
                <Box sx={{ p: 4, textAlign: 'center' }}>
                  <TeamIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary">
                    No team members with scheduled work
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Assign work packages to team members to see them in this view
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

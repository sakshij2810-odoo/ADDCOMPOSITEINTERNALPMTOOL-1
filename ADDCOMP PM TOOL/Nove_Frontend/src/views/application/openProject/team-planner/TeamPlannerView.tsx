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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tooltip,
  Paper,
  Divider,
  ToggleButton,
  ToggleButtonGroup,
  CircularProgress,
  LinearProgress,
} from '@mui/material';
import {
  Group as TeamIcon,
  ChevronLeft,
  ChevronRight,
  Add as AddIcon,
  Today,
  Fullscreen,
  FullscreenExit,
  FilterList,
  PersonAdd,
  Close,
} from '@mui/icons-material';
import { useDispatch, useSelector } from 'react-redux';
import { openSnackbarDialog } from 'src/redux/child-reducers/loading-and-snackbar/loading-and-snackbar.reducer';
import { openProjectService } from 'src/services/openProjectService';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { UserAutoSearchMultiSelect } from 'src/components/AutoCompleteSearches';
import { AssignmentConflictModal, ConflictItem } from 'src/components/availability/AssignmentConflictModal';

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
  wp_number?: string;
  start_date?: string;
  due_date?: string;
  estimated_hours?: number;
  spent_hours?: number;
  done_ratio?: number;
  type_name?: string;
  type_color?: string;
  status_name?: string;
  status_color?: string;
  priority_name?: string;
  priority_color?: string;
  project_uuid?: string;
  project_name?: string;
  assigned_to_uuid?: string;
  assigned_to_name?: string;
  assigned_to_photo?: string;
}

interface TeamMember {
  user_uuid: string;
  full_name: string;
  email?: string;
  photo?: string;
  job_title?: string;
  department?: string;
}

interface AssigneeWorkload {
  user_uuid?: string;
  user_name: string;
  user_photo?: string;
  user_email?: string;
  work_packages: WorkPackage[];
  total_estimated_hours: number;
  total_spent_hours: number;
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

const getMondayOfWeek = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};

const formatDateKey = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseDate = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const isDateInRange = (date: string, start?: string, end?: string): boolean => {
  if (!start && !end) return false;
  const d = parseDate(date);
  const s = start ? parseDate(start) : null;
  const e = end ? parseDate(end) : null;
  
  if (s && e) {
    return d >= s && d <= e;
  } else if (s) {
    return d.getTime() === s.getTime();
  } else if (e) {
    return d.getTime() === e.getTime();
  }
  return false;
};

const getWorkPackageSpan = (wp: WorkPackage, days: Day[]): { startIndex: number; endIndex: number } | null => {
  const startDate = wp.start_date || wp.due_date;
  const endDate = wp.due_date || wp.start_date;
  
  if (!startDate && !endDate) return null;
  
  let startIndex = days.findIndex(d => d.date === startDate);
  let endIndex = days.findIndex(d => d.date === endDate);
  
  if (startIndex === -1) {
    const wpStart = parseDate(startDate!);
    const viewStart = parseDate(days[0].date);
    if (wpStart < viewStart) {
      startIndex = 0;
    } else {
      return null;
    }
  }
  
  if (endIndex === -1) {
    const wpEnd = parseDate(endDate!);
    const viewEnd = parseDate(days[days.length - 1].date);
    if (wpEnd > viewEnd) {
      endIndex = days.length - 1;
    } else if (startIndex >= 0) {
      endIndex = startIndex;
    } else {
      return null;
    }
  }
  
  return { startIndex, endIndex };
};

const WorkPackageCard: React.FC<{
  wp: WorkPackage;
  span: number;
  onClick?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  draggable?: boolean;
}> = ({ wp, span, onClick, onDragStart, draggable = true }) => {
  const bgColor = wp.type_color || wp.status_color || '#1976d2';
  
  return (
    <Paper
      elevation={1}
      onClick={onClick}
      draggable={draggable}
      onDragStart={onDragStart}
      sx={{
        p: 0.75,
        bgcolor: bgColor,
        color: 'white',
        borderRadius: 1,
        cursor: draggable ? 'grab' : 'pointer',
        overflow: 'hidden',
        minHeight: 36,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        '&:hover': {
          filter: 'brightness(0.9)',
          transform: 'scale(1.01)',
        },
        '&:active': {
          cursor: 'grabbing',
        },
        transition: 'all 0.15s ease',
        userSelect: 'none',
      }}
    >
      <Typography
        variant="caption"
        sx={{
          fontWeight: 600,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {wp.wp_number && `#${wp.wp_number} `}{wp.subject}
      </Typography>
      {span > 1 && (
        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.25 }}>
          {wp.type_name && (
            <Typography variant="caption" sx={{ opacity: 0.85, fontSize: 10 }}>
              {wp.type_name}
            </Typography>
          )}
          {wp.done_ratio !== undefined && wp.done_ratio > 0 && (
            <Chip
              label={`${wp.done_ratio}%`}
              size="small"
              sx={{
                height: 14,
                fontSize: 9,
                bgcolor: 'rgba(255,255,255,0.3)',
                color: 'white',
              }}
            />
          )}
        </Stack>
      )}
    </Paper>
  );
};

const AssigneeRow: React.FC<{
  assignee: AssigneeWorkload;
  days: Day[];
  onRemove?: () => void;
  onDragStart?: (wp: WorkPackage) => void;
  onDrop?: (date: string, assigneeUuid?: string) => void;
  dragOverDate?: string | null;
  setDragOverDate?: (date: string | null) => void;
}> = ({ assignee, days, onRemove, onDragStart, onDrop, dragOverDate, setDragOverDate }) => {
  const workPackagesByDay = useMemo(() => {
    const result: Record<string, { wp: WorkPackage; span: number; isStart: boolean }[]> = {};
    days.forEach(d => { result[d.date] = []; });
    
    assignee.work_packages.forEach(wp => {
      const spanInfo = getWorkPackageSpan(wp, days);
      if (spanInfo) {
        const { startIndex, endIndex } = spanInfo;
        const span = endIndex - startIndex + 1;
        result[days[startIndex].date].push({ wp, span, isStart: true });
      }
    });
    
    return result;
  }, [assignee.work_packages, days]);

  return (
    <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box
        sx={{
          width: 200,
          minWidth: 200,
          p: 1.5,
          borderRight: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          bgcolor: 'grey.50',
          position: 'sticky',
          left: 0,
          zIndex: 1,
        }}
      >
        <Avatar
          src={assignee.user_photo}
          sx={{
            width: 36,
            height: 36,
            bgcolor: stringToColor(assignee.user_name),
            fontSize: 14,
          }}
        >
          {assignee.user_name.charAt(0).toUpperCase()}
        </Avatar>
        <Box sx={{ flex: 1, overflow: 'hidden' }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {assignee.user_name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {assignee.work_package_count} tasks
          </Typography>
        </Box>
        {onRemove && (
          <IconButton size="small" onClick={onRemove} sx={{ opacity: 0.5, '&:hover': { opacity: 1 } }}>
            <Close fontSize="small" />
          </IconButton>
        )}
      </Box>

      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {days.map((day, index) => {
          const dayWps = workPackagesByDay[day.date] || [];
          const today = formatDateKey(new Date());
          const isToday = day.date === today;
          const isDragOver = dragOverDate === day.date;
          
          return (
            <Box
              key={day.date}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverDate?.(day.date);
              }}
              onDragLeave={() => setDragOverDate?.(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverDate?.(null);
                onDrop?.(day.date, assignee.user_uuid);
              }}
              sx={{
                width: 100,
                minWidth: 100,
                minHeight: 60,
                p: 0.5,
                borderRight: '1px solid',
                borderColor: isDragOver ? 'primary.main' : 'divider',
                bgcolor: isDragOver 
                  ? 'primary.lighter' 
                  : day.isWeekend 
                    ? 'grey.100' 
                    : isToday 
                      ? 'primary.lighter' 
                      : 'background.paper',
                position: 'relative',
                transition: 'background-color 0.15s ease',
              }}
            >
              {dayWps.map(({ wp, span, isStart }, i) => {
                if (!isStart) return null;
                return (
                  <Box
                    key={wp.wp_uuid}
                    sx={{
                      position: 'absolute',
                      top: 4 + (i * 42),
                      left: 4,
                      width: `calc(${span * 100}px - 8px)`,
                      zIndex: 2,
                    }}
                  >
                    <WorkPackageCard 
                      wp={wp} 
                      span={span}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', wp.wp_uuid);
                        onDragStart?.(wp);
                      }}
                    />
                  </Box>
                );
              })}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};

interface PendingDropData {
  date: string;
  assigneeUuid?: string;
  assigneeName?: string;
  updateData: { start_date?: string; due_date?: string; assigned_to_uuid?: string };
}

export const TeamPlannerView: React.FC = () => {
  const dispatch = useDispatch();
  const currentUser = useSelector((state: any) => state?.auth?.user);
  const [view, setView] = useState<ViewType>('2weeks');
  const [startDate, setStartDate] = useState(() => getMondayOfWeek(new Date()));
  const [workloadData, setWorkloadData] = useState<WorkloadData | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [draggedWorkPackage, setDraggedWorkPackage] = useState<WorkPackage | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [pendingDropData, setPendingDropData] = useState<PendingDropData | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [workloadResponse, membersResponse] = await Promise.all([
        openProjectService.getTeamWorkload({
          start_date: formatDateKey(startDate),
          view,
          user_uuids: selectedMembers.length > 0 ? selectedMembers.join(',') : undefined,
        }),
        openProjectService.getTeamMembers({ include_all: 'true' }),
      ]);

      console.log('[TEAM PLANNER] Workload Response:', workloadResponse);
      console.log('[TEAM PLANNER] Members Response:', membersResponse);
      
      if (workloadResponse.success) {
        setWorkloadData(workloadResponse.data);
      }
      if (membersResponse.success && Array.isArray(membersResponse.data)) {
        console.log('[TEAM PLANNER] Setting team members:', membersResponse.data.length);
        setTeamMembers(membersResponse.data);
      } else {
        console.log('[TEAM PLANNER] Members response not valid, setting empty:', membersResponse);
        setTeamMembers([]);
      }
    } catch (error) {
      console.error('Error fetching team planner data:', error);
      dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to load team planner data' }));
    } finally {
      setLoading(false);
    }
  }, [startDate, view, selectedMembers, dispatch]);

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

  const handleRemoveMember = (userUuid: string) => {
    setSelectedMembers(selectedMembers.filter(id => id !== userUuid));
  };

  const handleDragStart = (wp: WorkPackage) => {
    setDraggedWorkPackage(wp);
  };

  const executeSchedule = async (updateData: { start_date?: string; due_date?: string; assigned_to_uuid?: string }) => {
    if (!draggedWorkPackage) return;
    
    setScheduling(true);
    try {
      const response = await openProjectService.scheduleWorkPackage(draggedWorkPackage.wp_uuid, updateData);
      
      if (response.success) {
        dispatch(openSnackbarDialog({ variant: 'success', message: 'Work package rescheduled' }));
        fetchData();
      } else {
        dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to reschedule work package' }));
      }
    } catch (error) {
      console.error('Error rescheduling work package:', error);
      dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to reschedule work package' }));
    } finally {
      setScheduling(false);
      setDraggedWorkPackage(null);
      setDragOverDate(null);
      setPendingDropData(null);
    }
  };

  const handleDrop = async (date: string, assigneeUuid?: string) => {
    if (!draggedWorkPackage) return;
    
    const updateData: { start_date?: string; due_date?: string; assigned_to_uuid?: string } = {
      start_date: date,
    };
    
    if (draggedWorkPackage.start_date && draggedWorkPackage.due_date) {
      const originalStart = parseDate(draggedWorkPackage.start_date);
      const originalEnd = parseDate(draggedWorkPackage.due_date);
      const duration = Math.floor((originalEnd.getTime() - originalStart.getTime()) / (1000 * 60 * 60 * 24));
      const newEndDate = new Date(parseDate(date));
      newEndDate.setDate(newEndDate.getDate() + duration);
      updateData.due_date = formatDateKey(newEndDate);
    } else {
      updateData.due_date = date;
    }
    
    if (assigneeUuid && assigneeUuid !== draggedWorkPackage.assigned_to_uuid) {
      updateData.assigned_to_uuid = assigneeUuid;
    }

    const targetAssigneeUuid = assigneeUuid || draggedWorkPackage.assigned_to_uuid;
    if (!targetAssigneeUuid) {
      await executeSchedule(updateData);
      return;
    }

    setScheduling(true);
    try {
      const conflictResponse = await openProjectService.checkAssignmentConflicts(
        targetAssigneeUuid,
        updateData.start_date,
        updateData.due_date,
        draggedWorkPackage.wp_uuid
      );

      if (conflictResponse.success && conflictResponse.data?.hasConflicts && conflictResponse.data.conflicts.length > 0) {
        const assignee = workloadData?.assignees.find(a => a.user_uuid === targetAssigneeUuid);
        setPendingDropData({
          date,
          assigneeUuid: targetAssigneeUuid,
          assigneeName: assignee?.user_name || 'Unknown',
          updateData,
        });
        setConflicts(conflictResponse.data.conflicts);
        setConflictModalOpen(true);
        setScheduling(false);
      } else {
        await executeSchedule(updateData);
      }
    } catch (error) {
      console.error('Error checking availability:', error);
      await executeSchedule(updateData);
    }
  };

  const handleAssignAnyway = async () => {
    if (!pendingDropData) return;
    await executeSchedule(pendingDropData.updateData);
  };

  const handleRequestApproval = async () => {
    if (!pendingDropData || !draggedWorkPackage) return;
    
    try {
      const response = await openProjectService.checkAndRequestApproval({
        workPackageId: draggedWorkPackage.id,
        projectId: undefined,
        assigneeUuid: pendingDropData.assigneeUuid || '',
        requesterUuid: currentUser?.user_uuid || '',
        requesterName: `${currentUser?.first_name || ''} ${currentUser?.last_name || ''}`.trim() || 'Unknown',
        startDate: pendingDropData.updateData.start_date,
        dueDate: pendingDropData.updateData.due_date,
        forceAssign: false,
      });

      if (response.success) {
        dispatch(openSnackbarDialog({ 
          variant: 'info', 
          message: 'Approval request sent. The assignee will be notified.' 
        }));
      } else {
        dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to send approval request' }));
      }
    } catch (error) {
      console.error('Error requesting approval:', error);
      dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to send approval request' }));
    } finally {
      setDraggedWorkPackage(null);
      setPendingDropData(null);
    }
  };

  const today = formatDateKey(new Date());

  return (
    <Container maxWidth={false} sx={{ py: 2 }}>
      <Stack spacing={2}>
        <CustomBreadcrumbs
          heading="Team Planner"
          links={[
            { name: 'Dashboard', href: '/' },
            { name: 'Team Planner' },
          ]}
          action={
            <Stack direction="row" spacing={2}>
              <IconButton onClick={() => setIsFullscreen(!isFullscreen)}>
                {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
              </IconButton>
            </Stack>
          }
        />

        <Card>
          <CardContent>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Stack direction="row" spacing={2} alignItems="center">
                <IconButton onClick={handlePrevPeriod}>
                  <ChevronLeft />
                </IconButton>
                <Typography variant="h6" sx={{ minWidth: 200, textAlign: 'center' }}>
                  {workloadData?.start_date && workloadData?.end_date && (
                    <>
                      {new Date(workloadData.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      {' - '}
                      {new Date(workloadData.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </>
                  )}
                </Typography>
                <IconButton onClick={handleNextPeriod}>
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
                    value={selectedMembers.map(uuid => {
                      const member = teamMembers.find(m => m.user_uuid === uuid);
                      return {
                        user_uuid: uuid,
                        user_name: member?.full_name || 'Unknown',
                        user_email: member?.email || '',
                      };
                    })}
                    onSelect={(users) => {
                      setSelectedMembers(users.map(u => u.user_uuid));
                    }}
                    placeholder="Add assignee..."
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
                    onRemove={assignee.user_uuid ? () => handleRemoveMember(assignee.user_uuid!) : undefined}
                    onDragStart={handleDragStart}
                    onDrop={handleDrop}
                    dragOverDate={dragOverDate}
                    setDragOverDate={setDragOverDate}
                  />
                ))}

                {(!workloadData?.assignees || workloadData.assignees.length === 0) && (
                  <Box sx={{ p: 4, textAlign: 'center' }}>
                    <TeamIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                    <Typography variant="h6" color="text.secondary">
                      No team members with scheduled work
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Use the "Add assignee" dropdown to add team members to this view
                    </Typography>
                  </Box>
                )}
              </Box>
            )}
          </CardContent>
        </Card>

        {workloadData && workloadData.total_work_packages > 0 && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Summary
              </Typography>
              <Grid container spacing={3}>
                <Grid item xs={6} md={3}>
                  <Typography variant="body2" color="text.secondary">
                    Team Members
                  </Typography>
                  <Typography variant="h4">
                    {workloadData.assignees.length}
                  </Typography>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Typography variant="body2" color="text.secondary">
                    Total Work Packages
                  </Typography>
                  <Typography variant="h4">
                    {workloadData.total_work_packages}
                  </Typography>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Typography variant="body2" color="text.secondary">
                    Total Estimated Hours
                  </Typography>
                  <Typography variant="h4">
                    {workloadData.assignees.reduce((sum, a) => sum + a.total_estimated_hours, 0).toFixed(1)}h
                  </Typography>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Typography variant="body2" color="text.secondary">
                    Total Spent Hours
                  </Typography>
                  <Typography variant="h4">
                    {workloadData.assignees.reduce((sum, a) => sum + a.total_spent_hours, 0).toFixed(1)}h
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        )}
      </Stack>

      <AssignmentConflictModal
        open={conflictModalOpen}
        onClose={() => {
          setConflictModalOpen(false);
          setConflicts([]);
          setPendingDropData(null);
          setDraggedWorkPackage(null);
        }}
        conflicts={conflicts}
        assigneeName={pendingDropData?.assigneeName || ''}
        workPackageSubject={draggedWorkPackage?.subject}
        onAssignAnyway={handleAssignAnyway}
        onRequestApproval={handleRequestApproval}
        loading={scheduling}
      />
    </Container>
  );
};

export default TeamPlannerView;

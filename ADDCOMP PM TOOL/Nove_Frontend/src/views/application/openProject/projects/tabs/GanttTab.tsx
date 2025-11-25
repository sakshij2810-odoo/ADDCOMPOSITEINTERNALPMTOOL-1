import React, { useEffect, useState, useMemo } from 'react';
import {
  Box,
  Card,
  Typography,
  Stack,
  CircularProgress,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Avatar,
  Tooltip,
  Divider,
} from '@mui/material';
import {
  Timeline as GanttIcon,
  Refresh as RefreshIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material';
import { openProjectService, WorkPackage, Project, ProjectMember } from 'src/services/openProjectService';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';

interface GanttTabProps {
  project?: Project;
  isGlobalView?: boolean;
}

type ZoomLevel = 'day' | 'week' | 'month';

export const GanttTab: React.FC<GanttTabProps> = ({
  project,
  isGlobalView = false,
}) => {
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedWP, setSelectedWP] = useState<WorkPackage | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [zoom, setZoom] = useState<ZoomLevel>('week');
  const [startDate, setStartDate] = useState<Date>(new Date());

  const { state, onPageChange } = useTableV2State({
    filtersInitialState: {},
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 100,
      apiFetchRowCount: 101,
      extraFetchFactor: 1,
    },
  });

  const { pagination } = state;

  // Fetch project members and work packages
  useEffect(() => {
    const fetchGanttData = async () => {
      setLoading(true);
      setError(null);
      try {
        let membersData: ProjectMember[] = [];
        let wpData: WorkPackage[] = [];

        if (!isGlobalView && project?.project_uuid) {
          // Fetch project members for per-project view
          const membersResponse = await openProjectService.getProjectMembers(project.project_uuid);
          if (membersResponse?.success) {
            membersData = membersResponse.data || [];
          }

          // Fetch work packages for this project
          const wpResponse = await openProjectService.getWorkPackages(project.project_uuid, {
            limit: pagination.rowsInPerPage,
            offset: pagination.pageNumber * pagination.rowsInPerPage - pagination.rowsInPerPage,
          });
          if (wpResponse?.success) {
            wpData = wpResponse.data || [];
          }
        } else if (isGlobalView) {
          // For global view, fetch all work packages
          const wpResponse = await openProjectService.getAllWorkPackages({
            limit: pagination.rowsInPerPage,
            offset: pagination.pageNumber * pagination.rowsInPerPage - pagination.rowsInPerPage,
          });
          if (wpResponse?.success) {
            wpData = wpResponse.data || [];
            // Extract unique members from work packages
            const uniqueMembers = new Map<string, ProjectMember>();
            wpData.forEach((wp) => {
              if (wp.assigned_to_uuid) {
                uniqueMembers.set(wp.assigned_to_uuid, {
                  id: 0,
                  project_id: wp.project_id || 0,
                  user_uuid: wp.assigned_to_uuid,
                  full_name: wp.assigned_to_name,
                  photo: wp.assigned_to_photo,
                });
              }
            });
            membersData = Array.from(uniqueMembers.values());
          }
        }

        setMembers(membersData);
        setWorkPackages(wpData);

        // Set start date to earliest task or today
        if (wpData && wpData.length > 0) {
          const validDates = wpData
            .filter((wp) => wp.start_date)
            .map((wp) => new Date(wp.start_date!));
          if (validDates.length > 0) {
            const earliestDate = new Date(Math.min(...validDates.map((d) => d.getTime())));
            setStartDate(new Date(earliestDate.getFullYear(), earliestDate.getMonth(), 1));
          }
        }
      } catch (err) {
        console.error('❌ [GANTT] Error fetching data:', err);
        setError('Failed to load Gantt chart data');
      } finally {
        setLoading(false);
      }
    };

    if (isGlobalView || project?.project_uuid) {
      fetchGanttData();
    }
  }, [isGlobalView, project?.project_uuid, pagination]);

  // Generate date headers based on zoom level
  const dateHeaders = useMemo(() => {
    const headers: Date[] = [];
    const current = new Date(startDate);

    if (zoom === 'month') {
      for (let i = 0; i < 12; i++) {
        headers.push(new Date(current));
        current.setMonth(current.getMonth() + 1);
      }
    } else if (zoom === 'week') {
      for (let i = 0; i < 12; i++) {
        headers.push(new Date(current));
        current.setDate(current.getDate() + 7);
      }
    } else {
      for (let i = 0; i < 42; i++) {
        headers.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }
    }
    return headers;
  }, [startDate, zoom]);

  // Get tasks assigned to a specific member
  const getTasksForMember = (memberUuid: string): WorkPackage[] => {
    return workPackages.filter((wp) => wp.assigned_to_uuid === memberUuid && (wp.start_date || wp.due_date));
  };

  // Calculate bar position and width
  const getBarPosition = (wp: WorkPackage) => {
    if (!wp.start_date || !wp.due_date) return null;

    const wpStart = new Date(wp.start_date);
    const wpEnd = new Date(wp.due_date);
    const timelineStart = dateHeaders[0];
    const timelineEnd = dateHeaders[dateHeaders.length - 1];

    if (wpEnd < timelineStart || wpStart > timelineEnd) return null;

    const cellWidth = zoom === 'day' ? 30 : zoom === 'week' ? 80 : 100;
    const unitDays = zoom === 'day' ? 1 : zoom === 'week' ? 7 : 30;

    const startOffset = Math.max(0, (wpStart.getTime() - timelineStart.getTime()) / (1000 * 60 * 60 * 24)) / unitDays;
    const duration = Math.max(0.1, (wpEnd.getTime() - wpStart.getTime()) / (1000 * 60 * 60 * 24)) / unitDays;

    return {
      left: `${startOffset * cellWidth}px`,
      width: `${Math.max(30, duration * cellWidth)}px`,
    };
  };

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'Immediate': return '#FF5252';
      case 'High': return '#FF9800';
      case 'Low': return '#4CAF50';
      default: return '#2196F3';
    }
  };

  const formatHeaderDate = (date: Date): string => {
    if (zoom === 'month') {
      return date.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    } else if (zoom === 'week') {
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 6);
      return `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}-${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const isToday = (date: Date): boolean => {
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  };

  const getInitials = (name: string): string => {
    if (!name) return '?';
    const parts = name.split(' ');
    return parts.map((p) => p[0].toUpperCase()).join('').slice(0, 2);
  };

  if (!isGlobalView && !project) {
    return null;
  }

  return (
    <Box sx={{ p: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card sx={{ p: 3 }}>
        <Stack spacing={2}>
          {/* Header */}
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Stack direction="row" alignItems="center" spacing={1}>
              <GanttIcon sx={{ fontSize: 32, color: 'primary.main' }} />
              <Box>
                <Typography variant="h5" fontWeight={600}>
                  Gantt Chart
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {isGlobalView
                    ? `${workPackages.length} work packages across all projects`
                    : `${workPackages.length} work packages in ${project?.name}`}
                </Typography>
              </Box>
            </Stack>
          </Stack>

          {/* Controls */}
          <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap' }}>
            <Button
              size="small"
              variant={zoom === 'day' ? 'contained' : 'outlined'}
              onClick={() => setZoom('day')}
            >
              Day
            </Button>
            <Button
              size="small"
              variant={zoom === 'week' ? 'contained' : 'outlined'}
              onClick={() => setZoom('week')}
            >
              Week
            </Button>
            <Button
              size="small"
              variant={zoom === 'month' ? 'contained' : 'outlined'}
              onClick={() => setZoom('month')}
            >
              Month
            </Button>

            <Box sx={{ flex: 1 }} />

            <Button
              size="small"
              startIcon={<ChevronLeftIcon />}
              onClick={() => {
                const newDate = new Date(startDate);
                if (zoom === 'month') newDate.setMonth(newDate.getMonth() - 1);
                else if (zoom === 'week') newDate.setDate(newDate.getDate() - 7);
                else newDate.setDate(newDate.getDate() - 1);
                setStartDate(newDate);
              }}
            >
              Prev
            </Button>

            <Button
              size="small"
              onClick={() => setStartDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
            >
              Today
            </Button>

            <Button
              size="small"
              endIcon={<ChevronRightIcon />}
              onClick={() => {
                const newDate = new Date(startDate);
                if (zoom === 'month') newDate.setMonth(newDate.getMonth() + 1);
                else if (zoom === 'week') newDate.setDate(newDate.getDate() + 7);
                else newDate.setDate(newDate.getDate() + 1);
                setStartDate(newDate);
              }}
            >
              Next
            </Button>

            <Button
              size="small"
              startIcon={<RefreshIcon />}
              onClick={() => onPageChange(1)}
            >
              Refresh
            </Button>
          </Stack>

          {/* Gantt Chart */}
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : members.length > 0 && workPackages.filter((wp) => wp.start_date || wp.due_date).length > 0 ? (
            <Box
              sx={{
                display: 'flex',
                gap: 2,
                overflowX: 'auto',
                bgcolor: '#f5f5f5',
                borderRadius: 1,
                p: 2,
                minHeight: 400,
              }}
            >
              {/* Left panel - Member cards */}
              <Box
                sx={{
                  minWidth: 280,
                  flexShrink: 0,
                  pr: 2,
                  borderRight: '2px solid #e0e0e0',
                  overflowY: 'auto',
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2, color: '#666' }}>
                  Team Members
                </Typography>
                <Stack spacing={1}>
                  {members.map((member) => {
                    const memberTasks = getTasksForMember(member.user_uuid);
                    const taskCount = memberTasks.length;

                    return (
                      <Box
                        key={member.user_uuid}
                        sx={{
                          p: 2,
                          bgcolor: 'white',
                          borderRadius: 1,
                          border: '1px solid #e0e0e0',
                          '&:hover': { bgcolor: '#fafafa', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' },
                          transition: 'all 0.2s',
                        }}
                      >
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          {/* Avatar */}
                          <Tooltip title={member.full_name || 'Unknown'}>
                            <Avatar
                              src={member.photo}
                              alt={member.full_name}
                              sx={{
                                width: 48,
                                height: 48,
                                flexShrink: 0,
                                bgcolor: 'primary.main',
                                fontSize: '0.9rem',
                                fontWeight: 600,
                              }}
                            >
                              {!member.photo && getInitials(member.full_name || '')}
                            </Avatar>
                          </Tooltip>

                          {/* Member info */}
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {member.full_name || 'Unassigned'}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                color: 'text.secondary',
                                display: 'block',
                              }}
                            >
                              {taskCount} task{taskCount !== 1 ? 's' : ''}
                            </Typography>
                            {member.job_title && (
                              <Typography
                                variant="caption"
                                sx={{
                                  color: 'text.secondary',
                                  display: 'block',
                                  fontSize: '0.7rem',
                                }}
                              >
                                {member.job_title}
                              </Typography>
                            )}
                          </Box>
                        </Stack>
                      </Box>
                    );
                  })}

                  {/* Unassigned tasks */}
                  {workPackages.filter((wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date)).length > 0 && (
                    <>
                      <Divider sx={{ my: 1 }} />
                      <Box
                        sx={{
                          p: 2,
                          bgcolor: '#f9f9f9',
                          borderRadius: 1,
                          border: '1px solid #e0e0e0',
                        }}
                      >
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar
                            sx={{
                              width: 48,
                              height: 48,
                              flexShrink: 0,
                              bgcolor: '#ccc',
                              fontSize: '0.9rem',
                              fontWeight: 600,
                            }}
                          >
                            ?
                          </Avatar>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              Unassigned
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                color: 'text.secondary',
                                display: 'block',
                              }}
                            >
                              {workPackages.filter((wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date)).length} task
                              {workPackages.filter((wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date)).length !== 1 ? 's' : ''}
                            </Typography>
                          </Box>
                        </Stack>
                      </Box>
                    </>
                  )}
                </Stack>
              </Box>

              {/* Right panel - Timeline */}
              <Box sx={{ flex: 1, position: 'relative', minWidth: '800px' }}>
                {/* Date header */}
                <Box
                  sx={{
                    display: 'flex',
                    mb: 2,
                    position: 'sticky',
                    top: 0,
                    zIndex: 10,
                    backgroundColor: '#f5f5f5',
                  }}
                >
                  {dateHeaders.map((date, idx) => {
                    const cellWidth = zoom === 'day' ? 30 : zoom === 'week' ? 80 : 100;
                    return (
                      <Box
                        key={idx}
                        sx={{
                          width: `${cellWidth}px`,
                          minWidth: `${cellWidth}px`,
                          px: 0.5,
                          py: 1,
                          borderRight: '1px solid #ddd',
                          textAlign: 'center',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          bgcolor: isToday(date) ? '#fff3e0' : 'white',
                          borderTop: isToday(date) ? '3px solid #ff9800' : 'none',
                        }}
                      >
                        {formatHeaderDate(date)}
                      </Box>
                    );
                  })}
                </Box>

                {/* Grid with members and tasks */}
                <Stack spacing={2}>
                  {members.map((member) => {
                    const memberTasks = getTasksForMember(member.user_uuid);

                    return (
                      <Box
                        key={member.user_uuid}
                        sx={{
                          pb: 2,
                          borderBottom: '1px solid #eee',
                        }}
                      >
                        {/* Member row header */}
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            height: 40,
                            mb: 1,
                            fontWeight: 500,
                            fontSize: '0.9rem',
                            color: '#666',
                          }}
                        >
                          {member.full_name || 'Unassigned'}
                        </Box>

                        {/* Tasks for this member */}
                        <Stack spacing={0.5}>
                          {memberTasks.length > 0 ? (
                            memberTasks.map((wp) => {
                              const barPos = getBarPosition(wp);
                              const cellWidth = zoom === 'day' ? 30 : zoom === 'week' ? 80 : 100;

                              return (
                                <Box
                                  key={wp.wp_uuid}
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    height: 36,
                                    position: 'relative',
                                    borderBottom: '1px solid #f0f0f0',
                                  }}
                                >
                                  {/* Grid background */}
                                  <Box
                                    sx={{
                                      position: 'absolute',
                                      top: 0,
                                      left: 0,
                                      right: 0,
                                      bottom: 0,
                                      display: 'flex',
                                      zIndex: 0,
                                    }}
                                  >
                                    {dateHeaders.map((date, idx) => (
                                      <Box
                                        key={idx}
                                        sx={{
                                          width: `${cellWidth}px`,
                                          minWidth: `${cellWidth}px`,
                                          borderRight: '1px solid #f0f0f0',
                                          bgcolor: isToday(date) ? 'rgba(255, 152, 0, 0.05)' : 'transparent',
                                        }}
                                      />
                                    ))}
                                  </Box>

                                  {/* Task bar */}
                                  {barPos && (
                                    <Tooltip title={`${wp.subject} - ${wp.done_ratio || 0}%`}>
                                      <Box
                                        onClick={() => {
                                          setSelectedWP(wp);
                                          setDialogOpen(true);
                                        }}
                                        sx={{
                                          position: 'absolute',
                                          left: barPos.left,
                                          width: barPos.width,
                                          height: 28,
                                          bgcolor: getPriorityColor(wp.priority_name || 'Normal'),
                                          borderRadius: '4px',
                                          cursor: 'pointer',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'space-between',
                                          px: 1,
                                          color: 'white',
                                          fontSize: '0.7rem',
                                          fontWeight: 600,
                                          zIndex: 5,
                                          overflow: 'hidden',
                                          transition: 'all 0.2s',
                                          '&:hover': {
                                            boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
                                            transform: 'translateY(-2px)',
                                          },
                                          // Progress bar effect
                                          backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.1) ${wp.done_ratio || 0}%, transparent ${wp.done_ratio || 0}%, transparent 100%)`,
                                        }}
                                      >
                                        <Typography
                                          variant="caption"
                                          sx={{
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            flex: 1,
                                          }}
                                        >
                                          {wp.subject}
                                        </Typography>
                                      </Box>
                                    </Tooltip>
                                  )}
                                </Box>
                              );
                            })
                          ) : (
                            <Typography
                              variant="caption"
                              sx={{
                                color: 'text.secondary',
                                fontStyle: 'italic',
                                py: 1,
                              }}
                            >
                              No tasks assigned
                            </Typography>
                          )}
                        </Stack>
                      </Box>
                    );
                  })}

                  {/* Unassigned tasks */}
                  {workPackages.filter((wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date)).length > 0 && (
                    <Box
                      sx={{
                        pb: 2,
                        borderBottom: '1px solid #eee',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          height: 40,
                          mb: 1,
                          fontWeight: 500,
                          fontSize: '0.9rem',
                          color: '#999',
                        }}
                      >
                        Unassigned
                      </Box>

                      <Stack spacing={0.5}>
                        {workPackages
                          .filter((wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date))
                          .map((wp) => {
                            const barPos = getBarPosition(wp);
                            const cellWidth = zoom === 'day' ? 30 : zoom === 'week' ? 80 : 100;

                            return (
                              <Box
                                key={wp.wp_uuid}
                                sx={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  height: 36,
                                  position: 'relative',
                                  borderBottom: '1px solid #f0f0f0',
                                }}
                              >
                                {/* Grid background */}
                                <Box
                                  sx={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    display: 'flex',
                                    zIndex: 0,
                                  }}
                                >
                                  {dateHeaders.map((date, idx) => (
                                    <Box
                                      key={idx}
                                      sx={{
                                        width: `${cellWidth}px`,
                                        minWidth: `${cellWidth}px`,
                                        borderRight: '1px solid #f0f0f0',
                                        bgcolor: isToday(date) ? 'rgba(255, 152, 0, 0.05)' : 'transparent',
                                      }}
                                    />
                                  ))}
                                </Box>

                                {/* Task bar */}
                                {barPos && (
                                  <Tooltip title={`${wp.subject} - ${wp.done_ratio || 0}%`}>
                                    <Box
                                      onClick={() => {
                                        setSelectedWP(wp);
                                        setDialogOpen(true);
                                      }}
                                      sx={{
                                        position: 'absolute',
                                        left: barPos.left,
                                        width: barPos.width,
                                        height: 28,
                                        bgcolor: getPriorityColor(wp.priority_name || 'Normal'),
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        px: 1,
                                        color: 'white',
                                        fontSize: '0.7rem',
                                        fontWeight: 600,
                                        zIndex: 5,
                                        overflow: 'hidden',
                                        transition: 'all 0.2s',
                                        '&:hover': {
                                          boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
                                          transform: 'translateY(-2px)',
                                        },
                                        backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.1) ${wp.done_ratio || 0}%, transparent ${wp.done_ratio || 0}%, transparent 100%)`,
                                      }}
                                    >
                                      <Typography
                                        variant="caption"
                                        sx={{
                                          whiteSpace: 'nowrap',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                          flex: 1,
                                        }}
                                      >
                                        {wp.subject}
                                      </Typography>
                                    </Box>
                                  </Tooltip>
                                )}
                              </Box>
                            );
                          })}
                      </Stack>
                    </Box>
                  )}
                </Stack>
              </Box>
            </Box>
          ) : (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="body2" color="text.secondary">
                {members.length === 0
                  ? 'No team members found in this project.'
                  : 'No work packages with dates found. Add start or due dates to tasks to see them on the Gantt chart.'}
              </Typography>
            </Box>
          )}
        </Stack>
      </Card>

      {/* Work Package Details Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>{selectedWP?.subject}</DialogTitle>
        <DialogContent>
          {selectedWP && (
            <Stack spacing={2} sx={{ mt: 2 }}>
              <TextField
                label="Subject"
                value={selectedWP.subject}
                fullWidth
                disabled
                size="small"
              />
              {isGlobalView && (
                <TextField
                  label="Project"
                  value={selectedWP.project_name || '—'}
                  fullWidth
                  disabled
                  size="small"
                />
              )}
              <TextField
                label="Assigned To"
                value={selectedWP.assigned_to_name || 'Unassigned'}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="Start Date"
                value={selectedWP.start_date ? new Date(selectedWP.start_date).toLocaleDateString() : '—'}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="End Date"
                value={selectedWP.due_date ? new Date(selectedWP.due_date).toLocaleDateString() : '—'}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="Progress"
                value={`${selectedWP.done_ratio || 0}%`}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="Priority"
                value={selectedWP.priority_name || 'Normal'}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="Status"
                value={selectedWP.status_name || 'Unknown'}
                fullWidth
                disabled
                size="small"
              />
              {selectedWP.description && (
                <TextField
                  label="Description"
                  value={selectedWP.description}
                  fullWidth
                  disabled
                  multiline
                  rows={3}
                  size="small"
                />
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

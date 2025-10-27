import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  Stack,
  Typography,
  TextField,
  MenuItem,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Tooltip,
  Avatar,
  Tab,
  Tabs,
  ButtonGroup,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import FullCalendar from '@fullcalendar/react';
import resourceTimelinePlugin from '@fullcalendar/resource-timeline';
import interactionPlugin from '@fullcalendar/interaction';
import { useSelector } from 'react-redux';
import { useDispatchWrapper } from 'src/hooks';
import { IStoreState } from 'src/redux/root.types';
import { fetchTaskbaordAsync } from 'src/redux/child-reducers/taskBoard/taskBoard.actions';
import { fetchMultipleUsersAsync } from 'src/redux/child-reducers/user-profile/user-profile.actions';
import { useBillingCompanyContext } from 'src/providers';
import { ITaskBoardItem } from 'src/redux/child-reducers/taskBoard/taskBoard.types';
import { Iconify } from 'src/components/iconify';
import dayjs from 'dayjs';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { paths } from 'src/routes/paths';
import { getEmployeePhoto } from 'src/utils/get-employee-photo';
import { Label } from 'src/components/label';
import { varAlpha } from 'src/theme/styles';
import { useTaskStatuses } from 'src/hooks/use-task-statuses';
import { generalApiService, RecordCountItem } from 'src/services/general-api';

// Status color mapping to match Odoo Gantt
const STATUS_COLORS: Record<string, string> = {
  TODO: '#90CAF9',
  NOT_ASSIGNED: '#90CAF9',
  ASSIGNED: '#64B5F6',
  PROGRESS: '#FFB74D',
  WORKING_ON_IT: '#FFB74D',
  HOLD: '#E57373',
  STUCK: '#E57373',
  COMPLETED: '#81C784',
  DONE: '#81C784',
  ARCHIVE: '#B0BEC5',
  CANCELLED: '#B0BEC5',
};

interface GanttEvent {
  id: string;
  resourceId: string;
  title: string;
  start: Date;
  end: Date;
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  extendedProps: ITaskBoardItem;
}

interface GanttResource {
  id: string;
  title: string;
  photoUrl?: string;
  eventColor?: string;
}

export const TaskGanttView: React.FC = () => {
  const { data, loading } = useSelector((storeState: IStoreState) => storeState.tasks.taskBoard);
  const { data: users = [] } = useSelector((storeState: IStoreState) => storeState.management.userProfiles.user_profile_list);
  const dispatch = useDispatchWrapper();
  const { company } = useBillingCompanyContext();
  const { statusOptions } = useTaskStatuses();

  console.log('📊 [GANTT] Users from Redux:', users.length, users);

  // Date range state
  const [startDate, setStartDate] = useState<Date>(dayjs().subtract(1, 'month').toDate());
  const [endDate, setEndDate] = useState<Date>(dayjs().add(2, 'months').toDate());
  const [currentView, setCurrentView] = useState<'day' | 'week' | 'month'>('month');

  // Filter states
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string[]>(
    statusOptions.filter(opt => opt.value !== '-1' && opt.value !== 'ALL_EXCEPT_COMPLETED').map(opt => opt.value)
  );
  const [selectedTask, setSelectedTask] = useState<ITaskBoardItem | null>(null);
  const [openTaskDetail, setOpenTaskDetail] = useState(false);
  const calendarRef = React.useRef<FullCalendar>(null);

  // Record counts state
  const [recordCounts, setRecordCounts] = useState<RecordCountItem[]>([]);
  const [countsLoading, setCountsLoading] = useState(false);

  // Fetch record counts
  const fetchRecordCounts = async () => {
    setCountsLoading(true);
    try {
      const response = await generalApiService.getRecordCounts({
        table_name: 'task_module_wise',
        duration_type: 'CUSTOM',
        from_date: dayjs(startDate).format('YYYY-MM-DD'),
        to_date: dayjs(endDate).format('YYYY-MM-DD'),
      });
      
      if (response.success) {
        setRecordCounts(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch record counts:', error);
    } finally {
      setCountsLoading(false);
    }
  };

  // Get count for a specific status from database counts
  const getStatusCount = (statusValue: string): number => {
    const countItem = recordCounts.find(item => item.status === statusValue);
    return countItem ? countItem.count : 0;
  };

  // Get total count of all statuses from database
  const getTotalCount = (): number => {
    return recordCounts.reduce((sum, item) => sum + item.count, 0);
  };

  // Fetch all users on mount
  useEffect(() => {
    dispatch(fetchMultipleUsersAsync());
  }, []);

  // Fetch tasks and record counts on mount and when date range changes
  useEffect(() => {
    if (company.customer_uuid) {
      dispatch(
        fetchTaskbaordAsync({
          filterOptions: {
            fromDate: dayjs(startDate).format('YYYY-MM-DD'),
            toDate: dayjs(endDate).format('YYYY-MM-DD'),
          },
          billing_company_uuid: company.customer_uuid,
        })
      );
      fetchRecordCounts();
    }
  }, [company.customer_uuid, startDate, endDate]);

  // Create a map of user photos
  const userPhotoMap = useMemo(() => {
    const photoMap = new Map<string, string>();
    users.forEach((user) => {
      if (user.user_uuid && user.photo) {
        photoMap.set(user.user_uuid, getEmployeePhoto(user.photo));
      }
    });
    return photoMap;
  }, [users]);

  // Transform tasks to events and resources
  const { events, resources } = useMemo(() => {
    const eventsList: GanttEvent[] = [];
    const resourcesMap = new Map<string, GanttResource>();
    
    // Collect all tasks from all status buckets
    const allTasks: ITaskBoardItem[] = [];
    if (data) {
      Object.keys(data).forEach(key => {
        if (Array.isArray(data[key])) {
          allTasks.push(...data[key]);
        }
      });
    }

    // First, add ALL active users as resources
    users.forEach((user) => {
      if (user.status === 'ACTIVE' && user.user_uuid) {
        resourcesMap.set(user.user_uuid, {
          id: user.user_uuid,
          title: user.full_name || `${user.first_name} ${user.last_name}`.trim() || user.email,
          photoUrl: userPhotoMap.get(user.user_uuid),
        });
      }
    });

    // Add unassigned resource
    resourcesMap.set('unassigned', {
      id: 'unassigned',
      title: 'Unassigned',
      photoUrl: undefined,
    });

    // Now process tasks and create events
    allTasks.forEach((task) => {
      // Apply filters
      if (projectFilter !== 'all' && task.type_uuid !== projectFilter) return;
      if (statusFilter.length > 0 && !statusFilter.includes(task.status)) return;

      const backgroundColor = STATUS_COLORS[task.status] || '#90CAF9';
      const borderColor = backgroundColor;

      // Group by assignee
      if (task.assignee && task.assignee.length > 0) {
        task.assignee.forEach((assignee) => {
          const resourceId = assignee.assignee_uuid || 'unassigned';

          // Create event
          const taskStart = task.schedule_date || task.create_ts || dayjs().format('YYYY-MM-DD');
          const taskEnd = task.due_date || dayjs(taskStart).add(1, 'day').format('YYYY-MM-DD');

          eventsList.push({
            id: `${task.task_uuid}-${resourceId}`,
            resourceId,
            title: task.title,
            start: new Date(taskStart),
            end: new Date(taskEnd),
            backgroundColor,
            borderColor,
            textColor: '#000000',
            extendedProps: task,
          });
        });
      } else {
        // Handle tasks without assignees
        const taskStart = task.schedule_date || task.create_ts || dayjs().format('YYYY-MM-DD');
        const taskEnd = task.due_date || dayjs(taskStart).add(1, 'day').format('YYYY-MM-DD');

        eventsList.push({
          id: `${task.task_uuid}-unassigned`,
          resourceId: 'unassigned',
          title: task.title,
          start: new Date(taskStart),
          end: new Date(taskEnd),
          backgroundColor,
          borderColor,
          textColor: '#000000',
          extendedProps: task,
        });
      }
    });

    // Sort resources: unassigned first, then alphabetically by name
    const resourcesList = Array.from(resourcesMap.values()).sort((a, b) => {
      if (a.id === 'unassigned') return -1;
      if (b.id === 'unassigned') return 1;
      return a.title.localeCompare(b.title);
    });

    return {
      events: eventsList,
      resources: resourcesList,
    };
  }, [data, projectFilter, statusFilter, userPhotoMap, users]);

  // Get unique projects for filter
  const projects = useMemo(() => {
    const projectsMap = new Map<string, string>();
    
    // Collect all tasks from all status buckets
    const allTasks: ITaskBoardItem[] = [];
    if (data) {
      Object.keys(data).forEach(key => {
        if (Array.isArray(data[key])) {
          allTasks.push(...data[key]);
        }
      });
    }

    allTasks.forEach((task) => {
      if (task.type_uuid && task.type_name) {
        projectsMap.set(task.type_uuid, task.type_name);
      }
    });

    return Array.from(projectsMap.entries()).map(([uuid, name]) => ({ uuid, name }));
  }, [data]);

  // Handle event click
  const handleEventClick = (clickInfo: any) => {
    const task = clickInfo.event.extendedProps as ITaskBoardItem;
    setSelectedTask(task);
    setOpenTaskDetail(true);
  };

  // Handle date range change
  const handleDateRangeChange = () => {
    if (company.customer_uuid) {
      dispatch(
        fetchTaskbaordAsync({
          filterOptions: {
            fromDate: dayjs(startDate).format('YYYY-MM-DD'),
            toDate: dayjs(endDate).format('YYYY-MM-DD'),
          },
          billing_company_uuid: company.customer_uuid,
        })
      );
      fetchRecordCounts();
    }
  };

  return (
    <DashboardContent metaTitle="Task Gantt View">
      <CustomBreadcrumbs
        heading="Task Gantt View"
        links={[{ name: 'Tasks', href: paths.dashboard.users }, { name: 'Task Gantt View' }]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* Filters and Controls */}
        <Card sx={{ p: 2, mb: 2 }}>
          <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center">
            <Typography variant="h6" sx={{ minWidth: 120 }}>
              Gantt View
            </Typography>

            <DatePicker
              label="From"
              value={dayjs(startDate)}
              onChange={(newValue) => newValue && setStartDate(newValue.toDate())}
              slotProps={{ textField: { size: 'small', sx: { minWidth: 150 } } }}
            />

            <DatePicker
              label="To"
              value={dayjs(endDate)}
              onChange={(newValue) => newValue && setEndDate(newValue.toDate())}
              slotProps={{ textField: { size: 'small', sx: { minWidth: 150 } } }}
            />

            <Button
              variant="contained"
              size="small"
              onClick={handleDateRangeChange}
              startIcon={<Iconify icon="eva:refresh-fill" />}
            >
              Refresh
            </Button>

            <TextField
              select
              label="Project"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              size="small"
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="all">All Projects</MenuItem>
              {projects.map((project) => (
                <MenuItem key={project.uuid} value={project.uuid}>
                  {project.name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </Card>

        {/* Status Tabs */}
        <Card sx={{ mt: 2 }}>
          <Tabs
            value={
              !statusFilter || statusFilter.length === 0 ||
              statusFilter.length === statusOptions.filter(opt => opt.value !== '-1' && opt.value !== 'ALL_EXCEPT_COMPLETED').map(opt => opt.value).length
                ? 'all'
                : statusFilter.length === 1
                ? statusFilter[0]
                : false
            }
            onChange={(event, newValue) => {
              if (newValue === 'all') {
                setStatusFilter(statusOptions.filter(opt => opt.value !== '-1' && opt.value !== 'ALL_EXCEPT_COMPLETED').map(opt => opt.value));
              } else if (newValue) {
                setStatusFilter([newValue]);
              }
            }}
            sx={{
              px: 2.5,
              boxShadow: (theme) =>
                `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
            }}
          >
            <Tab
              key="all"
              iconPosition="end"
              value="all"
              label="All"
              icon={
                <Label
                  variant={
                    !statusFilter || statusFilter.length === 0 ||
                    statusFilter.length === statusOptions.filter(opt => opt.value !== '-1' && opt.value !== 'ALL_EXCEPT_COMPLETED').map(opt => opt.value).length
                      ? 'filled'
                      : 'soft'
                  }
                  color="default"
                >
                  {getTotalCount()}
                </Label>
              }
            />
            {statusOptions
              .filter((opt) => opt.value !== '-1' && opt.value !== 'ALL_EXCEPT_COMPLETED')
              .map((status) => (
                <Tab
                  key={status.value}
                  iconPosition="end"
                  value={status.value}
                  label={status.label}
                  icon={
                    <Label
                      variant={
                        statusFilter.length === 1 &&
                        statusFilter[0] === status.value
                          ? 'filled'
                          : 'soft'
                      }
                      color={
                        (status.value === 'DONE' && 'success') ||
                        (status.value === 'WORKING_ON_IT' && 'warning') ||
                        (status.value === 'STUCK' && 'error') ||
                        'default'
                      }
                    >
                      {getStatusCount(status.value)}
                    </Label>
                  }
                />
              ))}
          </Tabs>
        </Card>

        {/* Gantt Chart */}
        <Card sx={{ flexGrow: 1, overflow: 'hidden', p: 0, mt: 2 }}>
          <Box sx={{ height: 'calc(100vh - 280px)', minHeight: 600 }}>
            <style>
              {`
                /* Odoo-style alternating row colors */
                .fc-resource-timeline .fc-datagrid-cell.fc-datagrid-cell-main {
                  padding: 8px 12px;
                }
                .fc-resource-timeline .fc-resource:nth-child(odd) .fc-timeline-lane {
                  background-color: #e8f5e9 !important;
                }
                .fc-resource-timeline .fc-resource:nth-child(even) .fc-timeline-lane {
                  background-color: #fce4ec !important;
                }
                .fc-resource-timeline .fc-resource:nth-child(odd) .fc-datagrid-cell-main {
                  background-color: #e8f5e9 !important;
                }
                .fc-resource-timeline .fc-resource:nth-child(even) .fc-datagrid-cell-main {
                  background-color: #fce4ec !important;
                }
                .fc-timeline-event {
                  border-radius: 4px;
                  border-width: 2px;
                  padding: 2px 6px;
                }
                .fc-timeline-event .fc-event-title {
                  font-weight: 500;
                  font-size: 12px;
                }
                .fc-resource-timeline .fc-scrollgrid {
                  border: 1px solid #e0e0e0;
                }
                .fc-col-header-cell {
                  background-color: #f5f5f5 !important;
                  font-weight: 600;
                }
                
                /* Odoo-style month headers - smaller text, align left */
                .fc-timeline-header-row:first-child .fc-col-header-cell-cushion {
                  font-size: 0.875rem !important;
                  font-weight: 500 !important;
                  text-align: left !important;
                  justify-content: flex-start !important;
                  padding-left: 8px !important;
                }
                
                /* Odoo-style day numbers - normal font weight, just numbers */
                .fc-timeline-header-row:last-child .fc-col-header-cell-cushion {
                  font-size: 0.875rem !important;
                  font-weight: 400 !important;
                  color: #666 !important;
                }
                
                /* Remove default FullCalendar header toolbar */
                .fc-header-toolbar {
                  display: none !important;
                }
              `}
            </style>
            {/* Custom Odoo-style header */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                px: 2,
                py: 1.5,
                borderBottom: '1px solid #e0e0e0',
                backgroundColor: '#fafafa',
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => {
                    const calendarApi = calendarRef.current?.getApi();
                    if (calendarApi) {
                      calendarApi.today();
                    }
                  }}
                  sx={{ minWidth: 60 }}
                >
                  today
                </Button>
                <IconButton
                  size="small"
                  onClick={() => {
                    const calendarApi = calendarRef.current?.getApi();
                    if (calendarApi) {
                      calendarApi.prev();
                    }
                  }}
                >
                  <Iconify icon="eva:arrow-ios-back-fill" />
                </IconButton>
                <IconButton
                  size="small"
                  onClick={() => {
                    const calendarApi = calendarRef.current?.getApi();
                    if (calendarApi) {
                      calendarApi.next();
                    }
                  }}
                >
                  <Iconify icon="eva:arrow-ios-forward-fill" />
                </IconButton>
              </Stack>

              <ButtonGroup variant="contained" size="small" sx={{ bgcolor: '#424242' }}>
                <Button
                  onClick={() => {
                    setCurrentView('day');
                    const calendarApi = calendarRef.current?.getApi();
                    if (calendarApi) {
                      calendarApi.changeView('resourceTimelineDay');
                    }
                  }}
                  sx={{
                    bgcolor: currentView === 'day' ? '#000' : '#424242',
                    color: '#fff',
                    '&:hover': { bgcolor: currentView === 'day' ? '#000' : '#616161' },
                  }}
                >
                  day
                </Button>
                <Button
                  onClick={() => {
                    setCurrentView('week');
                    const calendarApi = calendarRef.current?.getApi();
                    if (calendarApi) {
                      calendarApi.changeView('resourceTimelineWeek');
                    }
                  }}
                  sx={{
                    bgcolor: currentView === 'week' ? '#000' : '#424242',
                    color: '#fff',
                    '&:hover': { bgcolor: currentView === 'week' ? '#000' : '#616161' },
                  }}
                >
                  week
                </Button>
                <Button
                  onClick={() => {
                    setCurrentView('month');
                    const calendarApi = calendarRef.current?.getApi();
                    if (calendarApi) {
                      calendarApi.changeView('resourceTimelineMonth');
                    }
                  }}
                  sx={{
                    bgcolor: currentView === 'month' ? '#000' : '#424242',
                    color: '#fff',
                    '&:hover': { bgcolor: currentView === 'month' ? '#000' : '#616161' },
                  }}
                >
                  month
                </Button>
              </ButtonGroup>
            </Box>

            <FullCalendar
              ref={calendarRef}
              plugins={[resourceTimelinePlugin, interactionPlugin]}
              initialView="resourceTimelineMonth"
              headerToolbar={false}
              initialDate={startDate}
              validRange={{
                start: startDate,
                end: endDate,
              }}
              resources={resources}
              events={events}
              eventClick={handleEventClick}
              resourceAreaWidth="220px"
              resourceAreaHeaderContent="Employee"
              slotMinWidth={35}
              height="calc(100% - 50px)"
              editable={false}
              slotLabelFormat={[
                {
                  month: 'long',
                  year: 'numeric',
                },
                {
                  day: '2-digit',
                },
              ]}
              slotLabelContent={(args) => {
                // Only add tooltip for day-level headers (not month headers)
                if (args.level === 1) {
                  const weekday = dayjs(args.date).format('dddd');
                  const dayNum = dayjs(args.date).format('DD');
                  
                  return (
                    <Tooltip title={weekday} arrow placement="top">
                      <Box
                        component="span"
                        sx={{
                          cursor: 'default',
                          display: 'block',
                          width: '100%',
                          height: '100%',
                          textAlign: 'center',
                        }}
                      >
                        {dayNum}
                      </Box>
                    </Tooltip>
                  );
                }
                // For month headers, return default format
                return { html: args.text };
              }}
              eventContent={(arg) => {
                const task = arg.event.extendedProps as ITaskBoardItem;
                return (
                  <Tooltip title={`${task.title} - ${task.type_name}`} arrow>
                    <Box
                      sx={{
                        px: 0.5,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                      }}
                    >
                      {task.title}
                    </Box>
                  </Tooltip>
                );
              }}
              resourceLabelContent={(arg) => {
                const resource = arg.resource;
                const photoUrl = resource.extendedProps?.photoUrl;
                
                return (
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ px: 1, py: 0.5 }}>
                    <Avatar
                      src={photoUrl}
                      alt={resource.title}
                      sx={{
                        width: 32,
                        height: 32,
                        fontSize: '0.875rem',
                        bgcolor: resource.id === 'unassigned' ? '#9e9e9e' : '#1976d2',
                      }}
                    >
                      {resource.title.charAt(0).toUpperCase()}
                    </Avatar>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 500,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {resource.title}
                    </Typography>
                  </Stack>
                );
              }}
            />
          </Box>
        </Card>

        {/* Task Detail Dialog */}
        <Dialog
          open={openTaskDetail}
          onClose={() => setOpenTaskDetail(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="h6">Task Details</Typography>
              <IconButton onClick={() => setOpenTaskDetail(false)} size="small">
                <Iconify icon="eva:close-fill" />
              </IconButton>
            </Stack>
          </DialogTitle>
          <DialogContent dividers>
            {selectedTask && (
              <Stack spacing={2}>
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Task Name
                  </Typography>
                  <Typography variant="body1">{selectedTask.title}</Typography>
                </Box>

                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Project
                  </Typography>
                  <Typography variant="body1">{selectedTask.type_name}</Typography>
                </Box>

                <Stack direction="row" spacing={2}>
                  <Box flex={1}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Status
                    </Typography>
                    <Chip
                      label={selectedTask.status}
                      size="small"
                      sx={{
                        backgroundColor: STATUS_COLORS[selectedTask.status],
                        color: selectedTask.status === 'HOLD' ? '#fff' : '#000',
                      }}
                    />
                  </Box>
                  <Box flex={1}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Priority
                    </Typography>
                    <Chip
                      label={selectedTask.priority || 'N/A'}
                      size="small"
                      color={
                        selectedTask.priority === 'HIGH'
                          ? 'error'
                          : selectedTask.priority === 'MEDIUM'
                            ? 'warning'
                            : 'success'
                      }
                    />
                  </Box>
                </Stack>

                <Stack direction="row" spacing={2}>
                  <Box flex={1}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Start Date
                    </Typography>
                    <Typography variant="body1">
                      {selectedTask.schedule_date
                        ? dayjs(selectedTask.schedule_date).format('MMM DD, YYYY')
                        : 'N/A'}
                    </Typography>
                  </Box>
                  <Box flex={1}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Due Date
                    </Typography>
                    <Typography variant="body1">
                      {selectedTask.due_date
                        ? dayjs(selectedTask.due_date).format('MMM DD, YYYY')
                        : 'N/A'}
                    </Typography>
                  </Box>
                </Stack>

                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Assigned To
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 0.5 }}>
                    {selectedTask.assignee.map((assignee, index) => (
                      <Chip
                        key={index}
                        label={assignee.assignee_name}
                        size="small"
                        variant="outlined"
                      />
                    ))}
                    {selectedTask.assignee.length === 0 && (
                      <Typography variant="body2" color="text.secondary">
                        Unassigned
                      </Typography>
                    )}
                  </Stack>
                </Box>

                {selectedTask.description && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Description
                    </Typography>
                    <Typography variant="body2">{selectedTask.description}</Typography>
                  </Box>
                )}

                <Stack direction="row" spacing={2}>
                  <Box flex={1}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Expected Time
                    </Typography>
                    <Typography variant="body1">{selectedTask.expected_time || 'N/A'}</Typography>
                  </Box>
                  <Box flex={1}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Time Taken
                    </Typography>
                    <Typography variant="body1">{selectedTask.time_taken || 'N/A'}</Typography>
                  </Box>
                </Stack>
              </Stack>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenTaskDetail(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardContent>
  );
};

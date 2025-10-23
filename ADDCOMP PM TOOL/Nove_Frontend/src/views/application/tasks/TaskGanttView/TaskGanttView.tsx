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
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import FullCalendar from '@fullcalendar/react';
import resourceTimelinePlugin from '@fullcalendar/resource-timeline';
import interactionPlugin from '@fullcalendar/interaction';
import { useSelector } from 'react-redux';
import { useDispatchWrapper } from 'src/hooks';
import { IStoreState } from 'src/redux/root.types';
import { fetchTaskbaordAsync } from 'src/redux/child-reducers/taskBoard/taskBoard.actions';
import { useBillingCompanyContext } from 'src/providers';
import { ITaskBoardItem } from 'src/redux/child-reducers/taskBoard/taskBoard.types';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
import { Iconify } from 'src/components/iconify';
import dayjs from 'dayjs';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { paths } from 'src/routes/paths';

// Status color mapping to match your Odoo Gantt
const STATUS_COLORS: Record<string, string> = {
  TODO: '#90CAF9', // Light blue
  PROGRESS: '#FFB74D', // Orange
  HOLD: '#E57373', // Red
  COMPLETED: '#81C784', // Green
  ARCHIVE: '#B0BEC5', // Gray
};

// Priority color mapping
const PRIORITY_COLORS: Record<string, string> = {
  HIGH: '#EF5350',
  MEDIUM: '#FFA726',
  LOW: '#66BB6A',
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
  eventColor?: string;
}

export const TaskGanttView: React.FC = () => {
  const { data, loading } = useSelector((storeState: IStoreState) => storeState.tasks.taskBoard);
  const dispatch = useDispatchWrapper();
  const { company } = useBillingCompanyContext();

  // Date range state
  const [startDate, setStartDate] = useState<Date>(dayjs().subtract(1, 'month').toDate());
  const [endDate, setEndDate] = useState<Date>(dayjs().add(2, 'months').toDate());

  // Filter states
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedTask, setSelectedTask] = useState<ITaskBoardItem | null>(null);
  const [openTaskDetail, setOpenTaskDetail] = useState(false);

  // Fetch tasks on mount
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
    }
  }, [company.customer_uuid, startDate, endDate]);

  // Transform tasks to events and resources
  const { events, resources } = useMemo(() => {
    const eventsList: GanttEvent[] = [];
    const resourcesMap = new Map<string, GanttResource>();
    const allTasks: ITaskBoardItem[] = [
      ...(data.TODO || []),
      ...(data.PROGRESS || []),
      ...(data.HOLD || []),
      ...(data.COMPLETED || []),
      ...(data.ARCHIVE || []),
    ];

    allTasks.forEach((task) => {
      // Apply filters
      if (projectFilter !== 'all' && task.type_uuid !== projectFilter) return;
      if (statusFilter !== 'all' && task.status !== statusFilter) return;

      // Group by assignee
      task.assignee.forEach((assignee) => {
        const resourceId = assignee.assignee_uuid || 'unassigned';
        const resourceName = assignee.assignee_name || 'Unassigned';

        // Add resource if not exists
        if (!resourcesMap.has(resourceId)) {
          resourcesMap.set(resourceId, {
            id: resourceId,
            title: resourceName,
          });
        }

        // Create event
        const taskStart = task.schedule_date || task.create_ts || dayjs().format('YYYY-MM-DD');
        const taskEnd = task.due_date || dayjs(taskStart).add(1, 'day').format('YYYY-MM-DD');

        // Determine color based on project and status
        const backgroundColor = STATUS_COLORS[task.status] || '#90CAF9';
        const borderColor = task.priority ? PRIORITY_COLORS[task.priority] : backgroundColor;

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

      // Handle tasks without assignees
      if (task.assignee.length === 0) {
        if (!resourcesMap.has('unassigned')) {
          resourcesMap.set('unassigned', {
            id: 'unassigned',
            title: 'Unassigned',
          });
        }

        const taskStart = task.schedule_date || task.create_ts || dayjs().format('YYYY-MM-DD');
        const taskEnd = task.due_date || dayjs(taskStart).add(1, 'day').format('YYYY-MM-DD');
        const backgroundColor = STATUS_COLORS[task.status] || '#90CAF9';
        const borderColor = task.priority ? PRIORITY_COLORS[task.priority] : backgroundColor;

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

    return {
      events: eventsList,
      resources: Array.from(resourcesMap.values()).sort((a, b) => a.title.localeCompare(b.title)),
    };
  }, [data, projectFilter, statusFilter]);

  // Get unique projects for filter
  const projects = useMemo(() => {
    const projectsMap = new Map<string, string>();
    const allTasks: ITaskBoardItem[] = [
      ...(data.TODO || []),
      ...(data.PROGRESS || []),
      ...(data.HOLD || []),
      ...(data.COMPLETED || []),
      ...(data.ARCHIVE || []),
    ];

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

            <TextField
              select
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              size="small"
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="all">All Status</MenuItem>
              <MenuItem value="TODO">TODO</MenuItem>
              <MenuItem value="PROGRESS">IN PROGRESS</MenuItem>
              <MenuItem value="HOLD">ON HOLD</MenuItem>
              <MenuItem value="COMPLETED">COMPLETED</MenuItem>
              <MenuItem value="ARCHIVE">ARCHIVE</MenuItem>
            </TextField>

            <Box sx={{ flexGrow: 1 }} />

            {/* Legend */}
            <Stack direction="row" spacing={1}>
              <Chip
                label="TODO"
                size="small"
                sx={{ backgroundColor: STATUS_COLORS.TODO, color: '#000' }}
              />
              <Chip
                label="Progress"
                size="small"
                sx={{ backgroundColor: STATUS_COLORS.PROGRESS, color: '#000' }}
              />
              <Chip
                label="Hold"
                size="small"
                sx={{ backgroundColor: STATUS_COLORS.HOLD, color: '#fff' }}
              />
              <Chip
                label="Completed"
                size="small"
                sx={{ backgroundColor: STATUS_COLORS.COMPLETED, color: '#fff' }}
              />
            </Stack>
          </Stack>
        </Card>

        {/* Gantt Chart */}
        <Card sx={{ flexGrow: 1, overflow: 'hidden', p: 2 }}>
          <Box sx={{ height: '100%' }}>
            <FullCalendar
              plugins={[resourceTimelinePlugin, interactionPlugin]}
              initialView="resourceTimelineMonth"
              headerToolbar={{
                left: 'today prev,next',
                center: 'title',
                right: 'resourceTimelineDay,resourceTimelineWeek,resourceTimelineMonth',
              }}
              initialDate={startDate}
              validRange={{
                start: startDate,
                end: endDate,
              }}
              resources={resources}
              events={events}
              eventClick={handleEventClick}
              resourceAreaWidth="200px"
              resourceAreaHeaderContent="Employee"
              slotMinWidth={30}
              height="100%"
              editable={false}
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

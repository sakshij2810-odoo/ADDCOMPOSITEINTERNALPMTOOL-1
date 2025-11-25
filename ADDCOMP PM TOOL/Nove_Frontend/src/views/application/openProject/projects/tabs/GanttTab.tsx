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
} from '@mui/material';
import {
  Timeline as GanttIcon,
  Add as AddIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { Gantt, Task as GanttTask } from 'gantt-task-react';
import 'gantt-task-react/dist/index.css';
import { openProjectService, WorkPackage, Project } from 'src/services/openProjectService';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';

interface GanttTabProps {
  project?: Project;
  isGlobalView?: boolean;
}

interface GanttTaskData extends GanttTask {
  workPackageId?: number;
  projectName?: string;
  description?: string;
}

export const GanttTab: React.FC<GanttTabProps> = ({
  project,
  isGlobalView = false,
}) => {
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [ganttTasks, setGanttTasks] = useState<GanttTaskData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('week');
  const [selectedTask, setSelectedTask] = useState<GanttTaskData | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { state, onPageChange } = useTableV2State({
    filtersInitialState: {},
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 100, // Load more for Gantt view
      apiFetchRowCount: 101,
      extraFetchFactor: 1,
    },
  });

  const { pagination } = state;

  // Fetch work packages
  useEffect(() => {
    const fetchGanttData = async () => {
      setLoading(true);
      setError(null);
      try {
        let response;
        if (isGlobalView) {
          // Fetch global work packages
          response = await openProjectService.getAllWorkPackages({
            limit: pagination.rowsInPerPage,
            offset: pagination.pageNumber * pagination.rowsInPerPage - pagination.rowsInPerPage,
          });
        } else if (project?.project_uuid) {
          // Fetch project-specific work packages
          response = await openProjectService.getWorkPackages(project.project_uuid, {
            limit: pagination.rowsInPerPage,
            offset: pagination.pageNumber * pagination.rowsInPerPage - pagination.rowsInPerPage,
          });
        }

        if (response?.success) {
          setWorkPackages(response.data || []);
        }
      } catch (err) {
        console.error('❌ [GANTT] Error fetching work packages:', err);
        setError('Failed to load work packages for Gantt chart');
      } finally {
        setLoading(false);
      }
    };

    if (isGlobalView || project?.project_uuid) {
      fetchGanttData();
    }
  }, [isGlobalView, project?.project_uuid, pagination]);

  // Convert work packages to Gantt tasks
  useEffect(() => {
    const tasks: GanttTaskData[] = workPackages
      .filter(wp => wp.start_date || wp.due_date)
      .map((wp) => {
        const startDate = wp.start_date ? new Date(wp.start_date) : new Date();
        const endDate = wp.due_date ? new Date(wp.due_date) : new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);

        return {
          id: `wp-${wp.id}`,
          name: wp.subject,
          start: startDate,
          end: endDate,
          progress: wp.done_ratio || 0,
          type: 'task' as const,
          workPackageId: wp.id,
          projectName: wp.project_name,
          description: wp.description,
          dependencies: [],
          isDisabled: false,
          styles: {
            backgroundColor: getTaskColor(wp.priority_name || 'Normal', wp.status_name || ''),
            progressColor: '#4CAF50',
          },
        };
      });

    setGanttTasks(tasks);
  }, [workPackages]);

  const getTaskColor = (priority: string, status: string): string => {
    // Color by priority
    const priorityColors: Record<string, string> = {
      Immediate: '#FF5252', // red
      High: '#FF9800', // orange
      Normal: '#2196F3', // blue
      Low: '#4CAF50', // green
    };
    return priorityColors[priority] || '#2196F3';
  };

  const handleTaskSelect = (task: GanttTask) => {
    setSelectedTask(task as GanttTaskData);
    setDialogOpen(true);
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
        <Stack spacing={3}>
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
          <Stack direction="row" spacing={1} alignItems="center">
            <Button
              size="small"
              variant={viewMode === 'day' ? 'contained' : 'outlined'}
              onClick={() => setViewMode('day')}
            >
              Day
            </Button>
            <Button
              size="small"
              variant={viewMode === 'week' ? 'contained' : 'outlined'}
              onClick={() => setViewMode('week')}
            >
              Week
            </Button>
            <Button
              size="small"
              variant={viewMode === 'month' ? 'contained' : 'outlined'}
              onClick={() => setViewMode('month')}
            >
              Month
            </Button>
            <Box sx={{ flex: 1 }} />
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
          ) : ganttTasks.length > 0 ? (
            <Box
              sx={{
                overflowX: 'auto',
                overflowY: 'auto',
                maxHeight: 'calc(100vh - 300px)',
                '& .gantt': {
                  fontFamily: 'inherit',
                },
              }}
            >
              <Gantt
                tasks={ganttTasks}
                onSelect={handleTaskSelect}
                viewMode={viewMode}
                listCellWidth="160px"
                ganttHeight={Math.max(400, ganttTasks.length * 40)}
                columnWidth={viewMode === 'day' ? 60 : viewMode === 'week' ? 250 : 300}
                barCornerRadius={0}
                barProgressColor="#4CAF50"
                barBackgroundColor="#E8EAF6"
                barSelectedColor="#2196F3"
              />
            </Box>
          ) : (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body2" color="text.secondary">
                No work packages with dates found. Add start or due dates to work packages to see them on the Gantt chart.
              </Typography>
            </Box>
          )}

          {/* Info */}
          <Typography variant="caption" color="text.secondary" sx={{ pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
            💡 Tip: Click on a task bar to view details. Drag bars to reschedule (Phase 3.2).
          </Typography>
        </Stack>
      </Card>

      {/* Task Details Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Task Details</DialogTitle>
        <DialogContent>
          {selectedTask && (
            <Stack spacing={2} sx={{ mt: 2 }}>
              <TextField
                label="Subject"
                value={selectedTask.name}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="Project"
                value={selectedTask.projectName || 'N/A'}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="Start Date"
                value={selectedTask.start?.toLocaleDateString() || 'N/A'}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="End Date"
                value={selectedTask.end?.toLocaleDateString() || 'N/A'}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="Progress"
                value={`${selectedTask.progress}%`}
                fullWidth
                disabled
                size="small"
              />
              {selectedTask.description && (
                <TextField
                  label="Description"
                  value={selectedTask.description}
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

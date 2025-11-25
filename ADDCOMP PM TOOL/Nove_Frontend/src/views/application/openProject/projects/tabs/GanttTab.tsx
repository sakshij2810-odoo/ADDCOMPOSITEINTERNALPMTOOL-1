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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  LinearProgress,
  Chip,
  Paper,
} from '@mui/material';
import {
  Timeline as GanttIcon,
  Refresh as RefreshIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material';
import { openProjectService, WorkPackage, Project } from 'src/services/openProjectService';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';

interface GanttTabProps {
  project?: Project;
  isGlobalView?: boolean;
}

export const GanttTab: React.FC<GanttTabProps> = ({
  project,
  isGlobalView = false,
}) => {
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedWP, setSelectedWP] = useState<WorkPackage | null>(null);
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

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'Immediate': return '#FF5252';
      case 'High': return '#FF9800';
      case 'Low': return '#4CAF50';
      default: return '#2196F3';
    }
  };

  const getStatusChipColor = (status: string): 'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success' => {
    if (status?.includes('Closed')) return 'success';
    if (status?.includes('New')) return 'info';
    if (status?.includes('In Progress')) return 'primary';
    return 'default';
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
  };

  const handleRowClick = (wp: WorkPackage) => {
    setSelectedWP(wp);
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
                  Timeline View
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {isGlobalView
                    ? `${workPackages.length} work packages across all projects`
                    : `${workPackages.length} work packages in ${project?.name}`}
                </Typography>
              </Box>
            </Stack>
            <Button
              size="small"
              startIcon={<RefreshIcon />}
              onClick={() => onPageChange(1)}
            >
              Refresh
            </Button>
          </Stack>

          {/* Timeline Table */}
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : workPackages.length > 0 ? (
            <TableContainer component={Paper} sx={{ maxHeight: 'calc(100vh - 300px)' }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                    <TableCell sx={{ fontWeight: 600 }}>Subject</TableCell>
                    {isGlobalView && <TableCell sx={{ fontWeight: 600 }}>Project</TableCell>}
                    <TableCell sx={{ fontWeight: 600 }}>Start Date</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>End Date</TableCell>
                    <TableCell sx={{ fontWeight: 600, width: 120 }}>Progress</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Priority</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {workPackages.map((wp) => (
                    <TableRow
                      key={wp.wp_uuid}
                      onClick={() => handleRowClick(wp)}
                      sx={{
                        cursor: 'pointer',
                        '&:hover': { bgcolor: '#f9f9f9' },
                        borderLeft: `4px solid ${getPriorityColor(wp.priority_name || 'Normal')}`,
                      }}
                    >
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <ChevronRightIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {wp.subject}
                            </Typography>
                            {wp.description && (
                              <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 200 }}>
                                {wp.description.substring(0, 50)}...
                              </Typography>
                            )}
                          </Box>
                        </Stack>
                      </TableCell>
                      {isGlobalView && (
                        <TableCell>
                          <Typography variant="caption">{wp.project_name || '—'}</Typography>
                        </TableCell>
                      )}
                      <TableCell>
                        <Typography variant="caption">{formatDate(wp.start_date)}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption">{formatDate(wp.due_date)}</Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LinearProgress
                            variant="determinate"
                            value={wp.done_ratio || 0}
                            sx={{ flex: 1, height: 6, borderRadius: 3 }}
                          />
                          <Typography variant="caption" sx={{ minWidth: 30 }}>
                            {wp.done_ratio || 0}%
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={wp.priority_name || 'Normal'}
                          size="small"
                          sx={{
                            bgcolor: getPriorityColor(wp.priority_name || 'Normal'),
                            color: 'white',
                            fontWeight: 500,
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={wp.status_name || 'Unknown'}
                          size="small"
                          color={getStatusChipColor(wp.status_name || 'Unknown')}
                          variant="outlined"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body2" color="text.secondary">
                No work packages found. Create some to see them here.
              </Typography>
            </Box>
          )}
        </Stack>
      </Card>

      {/* Work Package Details Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{selectedWP?.subject}</DialogTitle>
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
                label="Start Date"
                value={formatDate(selectedWP.start_date)}
                fullWidth
                disabled
                size="small"
              />
              <TextField
                label="End Date"
                value={formatDate(selectedWP.due_date)}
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

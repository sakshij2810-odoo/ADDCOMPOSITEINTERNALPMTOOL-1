import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  LinearProgress,
  Typography,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  CircularProgress,
  Collapse,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableHead,
  Avatar,
  Tooltip,
  Paper,
} from '@mui/material';
import {
  Add as AddIcon,
  FolderOpen as GroupIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
} from '@mui/icons-material';
import { openProjectService, Project, WorkPackageGroup, WorkPackage } from 'src/services/openProjectService';
import { WorkPackageGroupDialog } from '../../work-package-groups/WorkPackageGroupDialog';
import { WorkPackageDialog } from '../dialogs/WorkPackageDialog';
import { useNavigate } from 'react-router-dom';
import { formatDate } from 'src/helpers';

interface WorkPackageGroupsTabProps {
  project?: Project;
}

const STATUS_COLORS: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'success'> = {
  open: 'primary',
  in_progress: 'warning',
  completed: 'success',
  on_hold: 'secondary',
  cancelled: 'error',
};

const STATUS_LABELS: Record<string, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  completed: 'Completed',
  on_hold: 'On Hold',
  cancelled: 'Cancelled',
};

const stringToColor = (string: string) => {
  let hash = 0;
  for (let i = 0; i < string.length; i++) {
    hash = string.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = ['#1976d2', '#388e3c', '#d32f2f', '#7b1fa2', '#f57c00', '#0288d1', '#c2185b'];
  return colors[Math.abs(hash) % colors.length];
};

const getInitials = (name: string) => {
  const parts = name.split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

export const WorkPackageGroupsTab: React.FC<WorkPackageGroupsTabProps> = ({ project }) => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<WorkPackageGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<WorkPackageGroup | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [groupToDelete, setGroupToDelete] = useState<WorkPackageGroup | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [groupTasks, setGroupTasks] = useState<Record<string, WorkPackage[]>>({});
  const [loadingTasks, setLoadingTasks] = useState<Record<string, boolean>>({});

  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [selectedGroupForTask, setSelectedGroupForTask] = useState<WorkPackageGroup | null>(null);

  const fetchGroups = useCallback(async () => {
    if (!project?.project_uuid) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await openProjectService.getWorkPackageGroups({
        project_uuid: project.project_uuid,
        search: searchQuery || undefined,
        limit: 100,
        sort_by: 'create_ts',
        sort_order: 'desc',
      });
      if (response.success) {
        setGroups(response.data || []);
      } else {
        setError('Failed to fetch work package groups');
      }
    } catch (err: any) {
      console.error('Error fetching work package groups:', err);
      setError(err.response?.data?.message || 'Failed to fetch work package groups');
    } finally {
      setLoading(false);
    }
  }, [project?.project_uuid, searchQuery]);

  useEffect(() => {
    if (project?.project_uuid) {
      fetchGroups();
    }
  }, [fetchGroups, project?.project_uuid]);

  const fetchTasksForGroup = useCallback(async (groupUuid: string) => {
    if (!project?.project_uuid) return;
    
    setLoadingTasks(prev => ({ ...prev, [groupUuid]: true }));
    try {
      const response = await openProjectService.getWorkPackages(project.project_uuid, {
        work_package_group_uuid: groupUuid,
        limit: 50,
        sort_by: 'created',
        sort_order: 'desc',
      });
      if (response.success) {
        setGroupTasks(prev => ({ ...prev, [groupUuid]: response.data || [] }));
      }
    } catch (err) {
      console.error('Error fetching tasks for group:', err);
      setGroupTasks(prev => ({ ...prev, [groupUuid]: [] }));
    } finally {
      setLoadingTasks(prev => ({ ...prev, [groupUuid]: false }));
    }
  }, [project?.project_uuid]);

  const handleToggleExpand = useCallback((groupUuid: string) => {
    setExpandedRows(prev => {
      const isExpanded = !prev[groupUuid];
      if (isExpanded && !groupTasks[groupUuid]) {
        fetchTasksForGroup(groupUuid);
      }
      return { ...prev, [groupUuid]: isExpanded };
    });
  }, [fetchTasksForGroup, groupTasks]);

  const handleCreate = () => {
    setSelectedGroup(null);
    setDialogOpen(true);
  };

  const handleEdit = (group: WorkPackageGroup) => {
    setSelectedGroup(group);
    setDialogOpen(true);
  };

  const handleDeleteClick = (group: WorkPackageGroup) => {
    setGroupToDelete(group);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!groupToDelete) return;

    setDeleting(true);
    try {
      const response = await openProjectService.deleteWorkPackageGroup(groupToDelete.group_uuid);
      if (response.success) {
        fetchGroups();
      } else {
        throw new Error(response.message || 'Failed to delete work package group');
      }
    } catch (err: any) {
      console.error('Error deleting work package group:', err);
      setError(err.response?.data?.message || 'Failed to delete work package group');
    } finally {
      setDeleting(false);
      setDeleteConfirmOpen(false);
      setGroupToDelete(null);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedGroup(null);
  };

  const handleDialogSuccess = () => {
    handleDialogClose();
    fetchGroups();
  };

  const handleRowClick = (group: WorkPackageGroup) => {
    if (project?.project_uuid) {
      navigate(`/openProjects/${project.project_uuid}/work-packages?group=${group.group_uuid}`);
    }
  };

  const handleAddTaskToGroup = (group: WorkPackageGroup) => {
    setSelectedGroupForTask(group);
    setTaskDialogOpen(true);
  };

  const handleTaskDialogClose = (success?: boolean) => {
    setTaskDialogOpen(false);
    if (success && selectedGroupForTask) {
      fetchTasksForGroup(selectedGroupForTask.group_uuid);
      fetchGroups();
    }
    setSelectedGroupForTask(null);
  };

  if (!project?.project_uuid) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="text.secondary">
          No project selected
        </Typography>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Card sx={{ p: 2, bgcolor: 'error.lighter' }}>
          <Typography color="error">{error}</Typography>
          <Button onClick={fetchGroups} sx={{ mt: 1 }}>Retry</Button>
        </Card>
      </Box>
    );
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h6">Work Package Groups</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreate}
          size="small"
        >
          New Group
        </Button>
      </Stack>

      {groups.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <GroupIcon sx={{ fontSize: 64, color: 'text.secondary', opacity: 0.5, mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            No work package groups found
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Create your first work package group to organize tasks
          </Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreate}>
            Create Group
          </Button>
        </Card>
      ) : (
        <Paper variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'grey.50' }}>
                <TableCell sx={{ width: 50 }}></TableCell>
                <TableCell sx={{ width: 120 }}>Actions</TableCell>
                <TableCell>Name</TableCell>
                <TableCell sx={{ width: 100 }}>Status</TableCell>
                <TableCell sx={{ width: 150 }}>Progress</TableCell>
                <TableCell sx={{ width: 80 }}>Tasks</TableCell>
                <TableCell sx={{ width: 120 }}>Start Date</TableCell>
                <TableCell sx={{ width: 120 }}>Due Date</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {groups.map((group) => {
                const isExpanded = expandedRows[group.group_uuid];
                const tasks = groupTasks[group.group_uuid] || [];
                const isLoadingTasks = loadingTasks[group.group_uuid];

                return (
                  <React.Fragment key={group.group_uuid}>
                    <TableRow hover>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={() => handleToggleExpand(group.group_uuid)}
                        >
                          {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                        </IconButton>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5}>
                          <Tooltip title="View">
                            <IconButton size="small" onClick={() => handleRowClick(group)}>
                              <ViewIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => handleEdit(group)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton size="small" onClick={() => handleDeleteClick(group)} color="error">
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box
                            sx={{
                              width: 12,
                              height: 12,
                              borderRadius: '50%',
                              backgroundColor: group.color || '#1976d2',
                              flexShrink: 0,
                            }}
                          />
                          <Typography variant="body2" fontWeight={500}>
                            {group.name}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={STATUS_LABELS[group.status] || group.status}
                          color={STATUS_COLORS[group.status] || 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LinearProgress
                            variant="determinate"
                            value={group.progress || 0}
                            sx={{ flex: 1, height: 6, borderRadius: 3 }}
                          />
                          <Typography variant="caption" color="text.secondary">
                            {group.progress || 0}%
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {group.task_count || 0}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {group.start_date ? formatDate(group.start_date) : '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {group.due_date ? formatDate(group.due_date) : '-'}
                        </Typography>
                      </TableCell>
                    </TableRow>

                    <TableRow>
                      <TableCell colSpan={8} sx={{ p: 0, borderBottom: isExpanded ? 1 : 0, borderColor: 'divider' }}>
                        <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                          <Box sx={{ py: 2, px: 3, bgcolor: 'grey.50' }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                              <Typography variant="subtitle2" color="text.secondary">
                                Tasks in "{group.name}"
                              </Typography>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<AddIcon />}
                                onClick={() => handleAddTaskToGroup(group)}
                              >
                                Add Task
                              </Button>
                            </Stack>

                            {isLoadingTasks ? (
                              <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                                <CircularProgress size={24} />
                              </Box>
                            ) : tasks.length === 0 ? (
                              <Box sx={{ textAlign: 'center', py: 3 }}>
                                <Typography variant="body2" color="text.secondary">
                                  No tasks in this group yet
                                </Typography>
                              </Box>
                            ) : (
                              <Table size="small" sx={{ bgcolor: 'white' }}>
                                <TableBody>
                                  {tasks.map((task) => (
                                    <TableRow 
                                      key={task.wp_uuid} 
                                      hover
                                      sx={{ cursor: 'pointer' }}
                                      onClick={() => navigate(`/openProjects/tasks/${task.wp_uuid}`)}
                                    >
                                      <TableCell sx={{ width: 60 }}>
                                        <Typography variant="caption" color="text.secondary">
                                          #{task.id}
                                        </Typography>
                                      </TableCell>
                                      <TableCell>
                                        <Typography variant="body2">{task.subject}</Typography>
                                      </TableCell>
                                      <TableCell sx={{ width: 120 }}>
                                        {task.status_name && (
                                          <Chip 
                                            label={task.status_name} 
                                            size="small" 
                                            sx={{ 
                                              bgcolor: task.status_color || 'grey.300',
                                              color: 'white',
                                              fontSize: '0.75rem'
                                            }} 
                                          />
                                        )}
                                      </TableCell>
                                      <TableCell sx={{ width: 150 }}>
                                        {task.assigned_to_name ? (
                                          <Stack direction="row" alignItems="center" spacing={1}>
                                            <Avatar
                                              src={task.assigned_to_photo || undefined}
                                              sx={{
                                                width: 24,
                                                height: 24,
                                                bgcolor: task.assigned_to_photo ? 'transparent' : stringToColor(task.assigned_to_name),
                                                fontSize: 10,
                                              }}
                                            >
                                              {!task.assigned_to_photo && getInitials(task.assigned_to_name)}
                                            </Avatar>
                                            <Typography variant="caption">{task.assigned_to_name}</Typography>
                                          </Stack>
                                        ) : (
                                          <Typography variant="caption" color="text.secondary">Unassigned</Typography>
                                        )}
                                      </TableCell>
                                      <TableCell sx={{ width: 100 }}>
                                        <Typography variant="caption" color="text.secondary">
                                          {task.due_date ? formatDate(task.due_date) : '-'}
                                        </Typography>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            )}
                          </Box>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </Paper>
      )}

      <WorkPackageGroupDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        onSuccess={handleDialogSuccess}
        projectUuid={project?.project_uuid}
        group={selectedGroup}
      />

      {taskDialogOpen && project && (
        <WorkPackageDialog
          open={taskDialogOpen}
          onClose={handleTaskDialogClose}
          project={project}
          workPackageGroup={selectedGroupForTask}
        />
      )}

      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Delete Work Package Group</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete the work package group "{groupToDelete?.name}"?
            This action cannot be undone. Tasks assigned to this group will be unassigned.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelete}
            color="error"
            variant="contained"
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={20} /> : null}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

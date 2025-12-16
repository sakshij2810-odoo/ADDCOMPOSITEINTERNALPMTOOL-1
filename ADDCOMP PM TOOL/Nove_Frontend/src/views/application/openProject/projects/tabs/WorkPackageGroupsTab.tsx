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
  Avatar,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  FolderOpen as GroupIcon,
} from '@mui/icons-material';
import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import {
  DataTableV2RowRenderType,
  IDataTableV2MasterColumn,
} from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';
import { openProjectService, Project, WorkPackageGroup, WorkPackage } from 'src/services/openProjectService';
import { WorkPackageGroupDialog } from '../../work-package-groups/WorkPackageGroupDialog';
import { WorkPackageDialog } from '../dialogs/WorkPackageDialog';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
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

  const [expandedRowIds, setExpandedRowIds] = useState<string[]>([]);
  const [groupTasks, setGroupTasks] = useState<Record<string, WorkPackage[]>>({});
  const [loadingTasks, setLoadingTasks] = useState<Record<string, boolean>>({});

  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [selectedGroupForTask, setSelectedGroupForTask] = useState<WorkPackageGroup | null>(null);
  const [totalRecords, setTotalRecords] = useState(0);

  const {
    state,
    onPageChange,
    onRowsPerPageChange,
  } = useTableV2State({
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 25,
      apiFetchRowCount: 26,
      extraFetchFactor: 1,
    },
  });

  const { pagination } = state;

  const fetchGroups = useCallback(async () => {
    if (!project?.project_uuid) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await openProjectService.getWorkPackageGroups({
        project_uuid: project.project_uuid,
        limit: pagination.rowsInPerPage,
        pageNumber: pagination.pageNumber,
        sort_by: 'create_ts',
        sort_order: 'desc',
      });
      if (response.success) {
        setGroups(response.data || []);
        setTotalRecords(response.pagination?.total_records || response.data?.length || 0);
      } else {
        setError('Failed to fetch work package groups');
      }
    } catch (err: any) {
      console.error('Error fetching work package groups:', err);
      setError(err.response?.data?.message || 'Failed to fetch work package groups');
    } finally {
      setLoading(false);
    }
  }, [project?.project_uuid, pagination.rowsInPerPage, pagination.pageNumber]);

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

  const handleExpandToggle = useCallback((rowId: string, row: any) => {
    setExpandedRowIds(prev => {
      const isExpanding = !prev.includes(rowId);
      if (isExpanding && !groupTasks[rowId]) {
        fetchTasksForGroup(rowId);
      }
      return isExpanding ? [...prev, rowId] : prev.filter(id => id !== rowId);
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

  const renderExpandedContent = (row: any) => {
    const group = row as WorkPackageGroup;
    const tasks = groupTasks[group.group_uuid] || [];
    const isLoadingTasks = loadingTasks[group.group_uuid];

    if (isLoadingTasks) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
          <CircularProgress size={24} />
        </Box>
      );
    }

    return (
      <Box>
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

        {tasks.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 3 }}>
            <Typography variant="body2" color="text.secondary">
              No tasks in this group yet
            </Typography>
          </Box>
        ) : (
          <DataTableV2
            rows={tasks}
            uniqueRowKeyName="wp_uuid"
            isDataLoading={false}
            onRowClick={(task) => navigate(`/openProjects/tasks/${task.wp_uuid}`)}
            masterColumns={[
              {
                key: 'id',
                headerName: 'ID',
                fieldName: 'id',
                width: '80px',
                renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
                onRowCellRender: (value, row: WorkPackage) => (
                  <Typography variant="caption" color="text.secondary">
                    #{row.id}
                  </Typography>
                ),
              },
              {
                key: 'subject',
                headerName: 'Subject',
                fieldName: 'subject',
                renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
                onRowCellRender: (value, row: WorkPackage) => (
                  <Typography variant="body2">{row.subject}</Typography>
                ),
              },
              {
                key: 'status',
                headerName: 'Status',
                fieldName: 'status_name',
                width: '120px',
                renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
                onRowCellRender: (value, row: WorkPackage) => row.status_name ? (
                  <Chip
                    label={row.status_name}
                    size="small"
                    sx={{
                      bgcolor: row.status_color || 'grey.300',
                      color: 'white',
                      fontSize: '0.75rem',
                    }}
                  />
                ) : null,
              },
              {
                key: 'assignee',
                headerName: 'Assignee',
                fieldName: 'assigned_to_name',
                width: '150px',
                renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
                onRowCellRender: (value, row: WorkPackage) => row.assigned_to_name ? (
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Avatar
                      src={row.assigned_to_photo || undefined}
                      sx={{
                        width: 24,
                        height: 24,
                        bgcolor: row.assigned_to_photo ? 'transparent' : stringToColor(row.assigned_to_name),
                        fontSize: 10,
                      }}
                    >
                      {!row.assigned_to_photo && getInitials(row.assigned_to_name)}
                    </Avatar>
                    <Typography variant="caption">{row.assigned_to_name}</Typography>
                  </Stack>
                ) : (
                  <Typography variant="caption" color="text.secondary">Unassigned</Typography>
                ),
              },
              {
                key: 'due_date',
                headerName: 'Due Date',
                fieldName: 'due_date',
                width: '100px',
                renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
                onRowCellRender: (value, row: WorkPackage) => (
                  <Typography variant="caption" color="text.secondary">
                    {row.due_date ? formatDate(row.due_date) : '-'}
                  </Typography>
                ),
              },
            ] as IDataTableV2MasterColumn[]}
          />
        )}
      </Box>
    );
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
      {groups.length === 0 && !loading ? (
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
        <DataTableV2
          rows={groups}
          isPagination
          isDataLoading={loading}
          totalRecords={totalRecords}
          onPageChange={onPageChange}
          onRowsPerPageChange={onRowsPerPageChange}
          paginationList={[10, 25, 50]}
          uniqueRowKeyName="group_uuid"
          onRowClick={handleRowClick}
          expandableRows
          expandedRowIds={expandedRowIds}
          onExpandToggle={handleExpandToggle}
          renderExpandedContent={renderExpandedContent}
          tableCommandBarProps={{
            leftItems: {
              customPlugins: [],
            },
            rightItems: {
              customPlugins: [
                {
                  key: 'new-group',
                  onRender: () => (
                    <Button
                      variant="contained"
                      startIcon={<AddIcon />}
                      onClick={handleCreate}
                      size="small"
                    >
                      New Group
                    </Button>
                  ),
                },
              ],
            },
            preDefinedPlugins: {
              refresh: { onClick: fetchGroups },
            },
          }}
          masterColumns={[
            {
              key: 'actions',
              headerName: 'Actions',
              fieldName: '',
              width: '100px',
              isFirstColumnSticky: true,
              renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
              onRowCellRender: (value, row: WorkPackageGroup) => (
                <StandardTableActions
                  onEditClick={() => handleEdit(row)}
                  onDeleteClick={() => handleDeleteClick(row)}
                />
              ),
            },
            {
              key: 'name',
              headerName: 'Name',
              fieldName: 'name',
              renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
              onRowCellRender: (value, row: WorkPackageGroup) => (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box
                    sx={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      backgroundColor: row.color || '#1976d2',
                      flexShrink: 0,
                    }}
                  />
                  <Typography variant="body2" fontWeight={500}>
                    {row.name}
                  </Typography>
                </Box>
              ),
            },
            {
              key: 'status',
              headerName: 'Status',
              fieldName: 'status',
              width: '120px',
              renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
              onRowCellRender: (value, row: WorkPackageGroup) => (
                <Chip
                  label={STATUS_LABELS[row.status] || row.status}
                  color={STATUS_COLORS[row.status] || 'default'}
                  size="small"
                />
              ),
            },
            {
              key: 'progress',
              headerName: 'Progress',
              fieldName: 'progress',
              width: '150px',
              renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
              onRowCellRender: (value, row: WorkPackageGroup) => (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LinearProgress
                    variant="determinate"
                    value={row.progress || 0}
                    sx={{ flex: 1, height: 6, borderRadius: 3 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {row.progress || 0}%
                  </Typography>
                </Box>
              ),
            },
            {
              key: 'task_count',
              headerName: 'Tasks',
              fieldName: 'task_count',
              width: '80px',
              headingAlign: 'center',
              renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
              onRowCellRender: (value, row: WorkPackageGroup) => (
                <Box sx={{ textAlign: 'center' }}>
                  <Chip label={row.task_count || 0} size="small" />
                </Box>
              ),
            },
            {
              key: 'start_date',
              headerName: 'Start Date',
              fieldName: 'start_date',
              width: '120px',
              renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
              onRowCellRender: (value, row: WorkPackageGroup) => (
                <Typography variant="body2" color="text.secondary">
                  {row.start_date ? formatDate(row.start_date) : '-'}
                </Typography>
              ),
            },
            {
              key: 'due_date',
              headerName: 'Due Date',
              fieldName: 'due_date',
              width: '120px',
              renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
              onRowCellRender: (value, row: WorkPackageGroup) => (
                <Typography variant="body2" color="text.secondary">
                  {row.due_date ? formatDate(row.due_date) : '-'}
                </Typography>
              ),
            },
          ] as IDataTableV2MasterColumn[]}
        />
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

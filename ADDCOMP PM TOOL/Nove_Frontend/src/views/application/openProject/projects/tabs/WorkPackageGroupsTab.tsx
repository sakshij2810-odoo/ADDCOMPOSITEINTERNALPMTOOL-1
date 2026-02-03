import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  LinearProgress,
  Typography,
  Stack,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Add as AddIcon,
  FolderOpen as GroupIcon,
  MoreVert as MoreVertIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  Share as ShareIcon,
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
import { useNavigate } from 'react-router-dom';
import { formatDate } from 'src/helpers';
import { EmbeddedTasksTable } from '../components/EmbeddedTasksTable';
import { DeleteWorkPackageGroupConfirmation } from '../components/DeleteWorkPackageGroupConfirmation';
import { WorkPackageGroupDrawer } from '../drawer/WorkPackageGroupDrawer';
import { ShareResourceDialog } from 'src/components/client-portal';

interface WorkPackageGroupsTabProps {
  project?: Project;
  isGlobalView?: boolean;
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

export const WorkPackageGroupsTab: React.FC<WorkPackageGroupsTabProps> = ({ project, isGlobalView = false }) => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<WorkPackageGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<WorkPackageGroup | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [groupToDelete, setGroupToDelete] = useState<WorkPackageGroup | null>(null);

  const [expandedRowIds, setExpandedRowIds] = useState<string[]>([]);
  const [groupTasks, setGroupTasks] = useState<Record<string, WorkPackage[]>>({});
  const [loadingTasks, setLoadingTasks] = useState<Record<string, boolean>>({});

  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [selectedGroupForTask, setSelectedGroupForTask] = useState<WorkPackageGroup | null>(null);
  const [totalRecords, setTotalRecords] = useState(0);

  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuRow, setMenuRow] = useState<WorkPackageGroup | null>(null);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [selectedGroupForDetails, setSelectedGroupForDetails] = useState<WorkPackageGroup | null>(null);
  const [subTaskDialogOpen, setSubTaskDialogOpen] = useState(false);
  const [parentTaskForSubTask, setParentTaskForSubTask] = useState<WorkPackage | null>(null);
  const [parentWorkPackageName, setParentWorkPackageName] = useState<string>('');

  // Share dialog state
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareResourceUuid, setShareResourceUuid] = useState<string>('');
  const [shareResourceName, setShareResourceName] = useState<string>('');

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
    if (!isGlobalView && !project?.project_uuid) return;
    
    try {
      setLoading(true);
      setError(null);
      const params: any = {
        limit: pagination.rowsInPerPage,
        pageNumber: pagination.pageNumber,
        sort_by: 'create_ts',
        sort_order: 'desc',
      };
      if (!isGlobalView && project?.project_uuid) {
        params.project_uuid = project.project_uuid;
      }
      const response = await openProjectService.getWorkPackageGroups(params);
      if (response.success) {
        setGroups(response.data || []);
        setTotalRecords(response.pagination?.total || response.data?.length || 0);
      } else {
        setError('Failed to fetch work package groups');
      }
    } catch (err: any) {
      console.error('Error fetching work package groups:', err);
      setError(err.response?.data?.message || 'Failed to fetch work package groups');
    } finally {
      setLoading(false);
    }
  }, [isGlobalView, project?.project_uuid, pagination.rowsInPerPage, pagination.pageNumber]);

  useEffect(() => {
    if (isGlobalView || project?.project_uuid) {
      fetchGroups();
    }
  }, [fetchGroups, isGlobalView, project?.project_uuid]);

  const fetchTasksForGroup = useCallback(async (groupUuid: string, groupProjectUuid?: string) => {
    const projectUuid = project?.project_uuid || groupProjectUuid;
    if (!projectUuid) return;
    
    setLoadingTasks(prev => ({ ...prev, [groupUuid]: true }));
    try {
      const response = await openProjectService.getWorkPackages(projectUuid, {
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
    const group = row as WorkPackageGroup;
    setExpandedRowIds(prev => {
      const isExpanding = !prev.includes(rowId);
      if (isExpanding && !groupTasks[rowId]) {
        fetchTasksForGroup(rowId, group.project_uuid);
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

  const handleDeleteSuccess = () => {
    setDeleteConfirmOpen(false);
    setGroupToDelete(null);
    fetchGroups();
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedGroup(null);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, row: WorkPackageGroup) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setMenuRow(row);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setMenuRow(null);
  };

  const handleMenuEdit = () => {
    if (menuRow) {
      handleEdit(menuRow);
    }
    handleMenuClose();
  };

  const handleMenuDelete = () => {
    if (menuRow) {
      handleDeleteClick(menuRow);
    }
    handleMenuClose();
  };

  const handleMenuViewDetails = () => {
    if (menuRow) {
      setSelectedGroupForDetails(menuRow);
      setDetailsDrawerOpen(true);
    }
    handleMenuClose();
  };

  const handleMenuShare = () => {
    if (menuRow) {
      setShareResourceUuid(menuRow.work_package_group_uuid);
      setShareResourceName(menuRow.name);
      setShareDialogOpen(true);
    }
    handleMenuClose();
  };

  const handleDialogSuccess = () => {
    handleDialogClose();
    fetchGroups();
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
    const projectUuid = project?.project_uuid || group.project_uuid || '';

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
          <EmbeddedTasksTable
            tasks={tasks}
            projectUuid={projectUuid}
            isLoading={false}
            onRefresh={() => fetchTasksForGroup(group.group_uuid, group.project_uuid)}
            showActions={true}
            compact={true}
            onAddSubTask={(parentTask) => {
              setParentTaskForSubTask(parentTask);
              setParentWorkPackageName(group.name);
              setSubTaskDialogOpen(true);
            }}
          />
        )}
      </Box>
    );
  };

  if (!isGlobalView && !project?.project_uuid) {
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
              width: '60px',
              isFirstColumnSticky: true,
              renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
              onRowCellRender: (value, row: WorkPackageGroup) => (
                <Tooltip title="Actions">
                  <IconButton
                    size="small"
                    onClick={(e) => handleMenuOpen(e, row)}
                  >
                    <MoreVertIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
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
                  <Typography
                    variant="body1"
                    fontWeight={500}
                    sx={{
                      cursor: 'pointer',
                      '&:hover': {
                        color: 'primary.main',
                        textDecoration: 'underline',
                      },
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedGroupForDetails(row);
                      setDetailsDrawerOpen(true);
                    }}
                  >
                    {row.name}
                  </Typography>
                </Box>
              ),
            },
            ...(isGlobalView ? [{
              key: 'project_name',
              headerName: 'Project',
              fieldName: 'project_name',
              width: '150px',
              renderType: DataTableV2RowRenderType.TEXT,
              onRowCellRender: (value: any, row: WorkPackageGroup) => row.project_name || '-',
            }] : []),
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
                  <Typography variant="body2" color="text.secondary">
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
              renderType: DataTableV2RowRenderType.TEXT,
              onRowCellRender: (value, row: WorkPackageGroup) =>
                row.start_date ? formatDate(row.start_date) : '-',
            },
            {
              key: 'due_date',
              headerName: 'Due Date',
              fieldName: 'due_date',
              width: '120px',
              renderType: DataTableV2RowRenderType.TEXT,
              onRowCellRender: (value, row: WorkPackageGroup) =>
                row.due_date ? formatDate(row.due_date) : '-',
            },
          ] as IDataTableV2MasterColumn[]}
        />
      )}

      <WorkPackageGroupDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        onSuccess={handleDialogSuccess}
        projectUuid={selectedGroup?.project_uuid || project?.project_uuid}
        group={selectedGroup}
        isGlobalView={isGlobalView}
      />

      {taskDialogOpen && (project || selectedGroupForTask?.project_uuid) && (
        <WorkPackageDialog
          open={taskDialogOpen}
          onClose={handleTaskDialogClose}
          project={project || { project_uuid: selectedGroupForTask?.project_uuid } as Project}
          workPackageGroup={selectedGroupForTask}
        />
      )}

      <DeleteWorkPackageGroupConfirmation
        open={deleteConfirmOpen}
        onClose={() => {
          setDeleteConfirmOpen(false);
          setGroupToDelete(null);
        }}
        group={groupToDelete}
        onSuccess={handleDeleteSuccess}
      />

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={handleMenuViewDetails}>
          <ListItemIcon>
            <ViewIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>View Details</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleMenuShare}>
          <ListItemIcon>
            <ShareIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Share with Client</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleMenuEdit}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleMenuDelete} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <WorkPackageGroupDrawer
        open={detailsDrawerOpen}
        onClose={() => {
          setDetailsDrawerOpen(false);
          setSelectedGroupForDetails(null);
        }}
        group={selectedGroupForDetails}
        onEdit={() => {
          if (selectedGroupForDetails) {
            setSelectedGroup(selectedGroupForDetails);
            setDialogOpen(true);
            setDetailsDrawerOpen(false);
          }
        }}
        onDelete={() => {
          if (selectedGroupForDetails) {
            setGroupToDelete(selectedGroupForDetails);
            setDeleteConfirmOpen(true);
            setDetailsDrawerOpen(false);
          }
        }}
      />

      {subTaskDialogOpen && parentTaskForSubTask && (
        <WorkPackageDialog
          open={subTaskDialogOpen}
          onClose={(success) => {
            setSubTaskDialogOpen(false);
            if (success) {
              fetchGroups();
            }
            setParentTaskForSubTask(null);
          }}
          project={project || { project_uuid: parentTaskForSubTask.project_uuid } as Project}
          parentTaskUuid={parentTaskForSubTask.wp_uuid}
          parentTaskName={parentTaskForSubTask.subject}
          parentWorkPackageName={parentWorkPackageName}
        />
      )}

      <ShareResourceDialog
        open={shareDialogOpen}
        onClose={() => setShareDialogOpen(false)}
        resourceType="work_package"
        resourceUuid={shareResourceUuid}
        resourceName={shareResourceName}
      />
    </Box>
  );
};

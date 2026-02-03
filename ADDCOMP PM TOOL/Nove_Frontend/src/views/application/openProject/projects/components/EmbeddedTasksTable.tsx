import React, { useState, useCallback } from 'react';
import {
  Box,
  Chip,
  Typography,
  LinearProgress,
  Drawer,
  IconButton,
  CircularProgress,
  Stack,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Button,
  Tooltip,
} from '@mui/material';
import {
  Visibility as ViewIcon,
  Close as CloseIcon,
  KeyboardArrowDown as ExpandIcon,
  KeyboardArrowRight as CollapseIcon,
  MoreVert as MoreVertIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';
import {
  DataTableV2RowRenderType,
  IDataTableV2MasterColumn,
} from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
import { WorkpackageStatusPopover } from 'src/mui-components/ActiveInActiveStatus/WorkpackageStatusPopover';
import { WorkpackagePriorityPopover } from 'src/mui-components/ActiveInActiveStatus/WorkpackagePriorityPopover';
import { WorkpackageAssigneePopover } from 'src/mui-components/ActiveInActiveStatus/WorkpackageAssigneePopover';
import { WorkPackageDetailsContent } from '../../components/WorkPackageDetailsContent';
import { DeleteTaskConfirmation } from './DeleteTaskConfirmation';
import { getEmployeePhoto } from 'src/utils/get-employee-photo';
import { formatDate } from 'src/helpers';
import { varAlpha } from 'src/theme/styles';
import { openProjectService } from 'src/services/openProjectService';

interface WorkPackage {
  id: number;
  wp_uuid?: string;
  subject: string;
  description?: string;
  type_id?: number;
  type_name?: string;
  status_id?: number;
  status_name?: string;
  status_color?: string;
  priority_id?: number;
  priority_name?: string;
  priority_color?: string;
  assigned_to_uuid?: string;
  assigned_to_name?: string;
  assigned_to_photo?: string;
  start_date?: string;
  due_date?: string;
  done_ratio?: number;
  estimated_hours?: number;
  spent_hours?: number;
  project_uuid?: string;
  project_name?: string;
  parent_task_uuid?: string;
}

const TYPE_COLORS: Record<string, 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning' | 'default'> = {
  Task: 'primary',
  Bug: 'error',
  Feature: 'success',
  Milestone: 'info',
  Phase: 'secondary',
  Epic: 'warning',
  'Sub-Task': 'default',
};

interface EmbeddedTasksTableProps {
  tasks: WorkPackage[];
  projectUuid: string;
  isLoading?: boolean;
  onRefresh?: () => void;
  onEditTask?: (task: WorkPackage) => void;
  onDeleteTask?: (task: WorkPackage) => void;
  onViewDetails?: (task: WorkPackage) => void;
  onAddSubTask?: (parentTask: WorkPackage) => void;
  showActions?: boolean;
  compact?: boolean;
  showSubtaskExpansion?: boolean;
}

const getRowId = (task: WorkPackage): string => {
  return task.wp_uuid || task.id?.toString() || `task-${Math.random()}`;
};

export const EmbeddedTasksTable: React.FC<EmbeddedTasksTableProps> = ({
  tasks,
  projectUuid,
  isLoading = false,
  onRefresh,
  onEditTask,
  onDeleteTask,
  onViewDetails,
  onAddSubTask,
  showActions = true,
  compact = true,
  showSubtaskExpansion = true,
}) => {
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<WorkPackage | null>(null);
  const [expandedRowIds, setExpandedRowIds] = useState<string[]>([]);
  const [subtasks, setSubtasks] = useState<Record<string, WorkPackage[]>>({});
  const [loadingSubtasks, setLoadingSubtasks] = useState<Record<string, boolean>>({});
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuRow, setMenuRow] = useState<WorkPackage | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<WorkPackage | null>(null);

  const normalizedTasks = tasks.map(task => ({
    ...task,
    _rowId: getRowId(task),
  }));

  const handleViewDetails = (task: WorkPackage, event: React.MouseEvent) => {
    event.stopPropagation();
    if (onViewDetails) {
      onViewDetails(task);
    } else {
      setSelectedTask(task);
      setDetailsDrawerOpen(true);
    }
  };

  const handleCloseDrawer = () => {
    setDetailsDrawerOpen(false);
    setSelectedTask(null);
  };

  const handleDelete = (task: WorkPackage) => {
    if (onDeleteTask) {
      onDeleteTask(task);
    } else {
      setTaskToDelete(task);
      setDeleteDialogOpen(true);
    }
  };

  const handleDeleteDialogClose = () => {
    setDeleteDialogOpen(false);
    setTaskToDelete(null);
  };

  const handleDeleteSuccess = () => {
    setDeleteDialogOpen(false);
    setTaskToDelete(null);
    onRefresh?.();
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, row: WorkPackage) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setMenuRow(row);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setMenuRow(null);
  };

  const handleMenuViewDetails = () => {
    if (menuRow) {
      if (onViewDetails) {
        onViewDetails(menuRow);
      } else {
        setSelectedTask(menuRow);
        setDetailsDrawerOpen(true);
      }
    }
    handleMenuClose();
  };

  const handleMenuEdit = () => {
    if (menuRow && onEditTask) {
      onEditTask(menuRow);
    }
    handleMenuClose();
  };

  const handleMenuDelete = () => {
    if (menuRow) {
      handleDelete(menuRow);
    }
    handleMenuClose();
  };

  const handleMenuAddSubTask = () => {
    if (menuRow && onAddSubTask) {
      onAddSubTask(menuRow);
    }
    handleMenuClose();
  };

  const fetchSubtasks = useCallback(async (cacheKey: string, wpUuid: string) => {
    setLoadingSubtasks(prev => ({ ...prev, [cacheKey]: true }));
    try {
      const response = await openProjectService.getSubTasks(wpUuid, { limit: 50 });
      if (response.success) {
        setSubtasks(prev => ({ ...prev, [cacheKey]: response.data || [] }));
      }
    } catch (err) {
      console.error('Error fetching subtasks:', err);
      setSubtasks(prev => ({ ...prev, [cacheKey]: [] }));
    } finally {
      setLoadingSubtasks(prev => ({ ...prev, [cacheKey]: false }));
    }
  }, []);

  const handleExpandToggle = useCallback((rowId: string, row: any) => {
    const task = row as WorkPackage & { _rowId: string };
    const taskKey = task._rowId || rowId;
    setExpandedRowIds(prev => {
      const isExpanding = !prev.includes(taskKey);
      if (isExpanding && !subtasks[taskKey] && task.wp_uuid) {
        fetchSubtasks(taskKey, task.wp_uuid);
      }
      return isExpanding ? [...prev, taskKey] : prev.filter(id => id !== taskKey);
    });
  }, [fetchSubtasks, subtasks]);

  const renderExpandedContent = (row: any) => {
    const task = row as WorkPackage & { _rowId: string };
    const taskKey = task._rowId || getRowId(task);
    const taskSubtasks = subtasks[taskKey] || [];
    const isLoadingSubtasks = loadingSubtasks[taskKey];

    if (!task.wp_uuid) {
      return (
        <Box sx={{ textAlign: 'center', py: 2, pl: 4 }}>
          <Typography variant="body2" color="text.secondary">
            Unable to load sub-tasks for this item
          </Typography>
        </Box>
      );
    }

    if (isLoadingSubtasks) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
          <CircularProgress size={24} />
        </Box>
      );
    }

    if (taskSubtasks.length === 0) {
      return (
        <Box sx={{ pl: 4, py: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="body2" color="text.secondary">
              No sub-tasks found
            </Typography>
            {onAddSubTask && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<AddIcon />}
                onClick={() => onAddSubTask(task)}
              >
                Add Sub-Task
              </Button>
            )}
          </Stack>
        </Box>
      );
    }

    return (
      <Box sx={{ pl: 4, py: 1 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Typography variant="subtitle2" color="text.secondary">
            Sub-Tasks in "{task.subject}"
          </Typography>
          {onAddSubTask && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => onAddSubTask(task)}
            >
              Add Sub-Task
            </Button>
          )}
        </Stack>
        <EmbeddedSubtasksTable
          subtasks={taskSubtasks}
          projectUuid={task.project_uuid || projectUuid}
          onRefresh={() => {
            if (task.wp_uuid) {
              fetchSubtasks(taskKey, task.wp_uuid);
            }
          }}
          onViewDetails={(subtask: WorkPackage, event: React.MouseEvent) => {
            event.stopPropagation();
            if (onViewDetails) {
              onViewDetails(subtask);
            } else {
              setSelectedTask(subtask);
              setDetailsDrawerOpen(true);
            }
          }}
        />
      </Box>
    );
  };

  const masterColumns: IDataTableV2MasterColumn[] = [
    ...(showActions
      ? [
          {
            key: 'actions',
            headerName: 'Actions',
            fieldName: '',
            width: '60px',
            isFirstColumnSticky: true,
            renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
            onRowCellRender: (value: any, row: WorkPackage) => (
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
        ]
      : []),
    {
      key: 'id',
      headerName: 'ID',
      fieldName: 'id',
      width: '70px',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) => `#${row.id}`,
    },
    {
      key: 'subject',
      headerName: 'Subject',
      fieldName: 'subject',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <Typography
          variant="body2"
          sx={{
            cursor: 'pointer',
            '&:hover': {
              color: 'primary.main',
              textDecoration: 'underline',
            },
          }}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTask(row);
            setDetailsDrawerOpen(true);
          }}
        >
          {row.subject || '-'}
        </Typography>
      ),
    },
    {
      key: 'type_name',
      headerName: 'Type',
      fieldName: 'type_name',
      width: '100px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <Chip
          label={row.type_name || '-'}
          color={TYPE_COLORS[row.type_name || ''] || 'default'}
          size="small"
        />
      ),
    },
    {
      key: 'status_name',
      headerName: 'Status',
      fieldName: 'status_name',
      width: '120px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <WorkpackageStatusPopover
          statusId={row.status_id}
          statusName={row.status_name || 'Unknown'}
          wpIdentifier={row.wp_uuid || row.id}
          onSuccess={onRefresh}
        />
      ),
    },
    {
      key: 'priority_name',
      headerName: 'Priority',
      fieldName: 'priority_name',
      width: '100px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <WorkpackagePriorityPopover
          priorityId={row.priority_id}
          priorityName={row.priority_name || 'Normal'}
          priorityColor={row.priority_color}
          wpIdentifier={row.wp_uuid || row.id}
          onSuccess={onRefresh}
        />
      ),
    },
    {
      key: 'assigned_to_name',
      headerName: 'Assignee',
      fieldName: 'assigned_to_name',
      width: '150px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <WorkpackageAssigneePopover
          assignedToUuid={row.assigned_to_uuid}
          assignedToName={row.assigned_to_name || ''}
          assignedToPhoto={row.assigned_to_photo || getEmployeePhoto(row.assigned_to_uuid || '')}
          wpIdentifier={row.wp_uuid || row.id}
          wpId={row.id}
          wpUuid={row.wp_uuid}
          projectUuid={row.project_uuid || projectUuid}
          startDate={row.start_date}
          dueDate={row.due_date}
          startTime={(row as any).start_time}
          endTime={(row as any).end_time}
          wpSubject={row.subject}
          onSuccess={onRefresh}
          isTask={true}
        />
      ),
    },
    {
      key: 'progress',
      headerName: 'Progress',
      fieldName: 'done_ratio',
      width: '120px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => {
        const progress = row.done_ratio || 0;
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
            <Box sx={{ flex: 1 }}>
              <LinearProgress
                variant="determinate"
                value={progress}
                sx={{
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: (theme) => varAlpha(theme.palette.primary.mainChannel, 0.16),
                }}
              />
            </Box>
            <Typography variant="body1" sx={{ minWidth: 35 }}>
              {progress}%
            </Typography>
          </Box>
        );
      },
    },
    {
      key: 'start_date',
      headerName: 'Start Date',
      fieldName: 'start_date',
      width: '100px',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) =>
        row.start_date ? formatDate(row.start_date) : '-',
    },
    {
      key: 'due_date',
      headerName: 'Due Date',
      fieldName: 'due_date',
      width: '100px',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) =>
        row.due_date ? formatDate(row.due_date) : '-',
    },
  ];

  return (
    <>
      <DataTableV2
        rows={normalizedTasks}
        masterColumns={masterColumns}
        uniqueRowKeyName="_rowId"
        isDataLoading={isLoading}
        paginationList={[10, 25, 50]}
        expandableRows={showSubtaskExpansion}
        expandedRowIds={expandedRowIds}
        onExpandToggle={handleExpandToggle}
        renderExpandedContent={showSubtaskExpansion ? renderExpandedContent : undefined}
        tableCommandBarProps={{
          leftItems: {},
          rightItems: {},
          preDefinedPlugins: {
            refresh: onRefresh ? { onClick: onRefresh } : undefined,
          },
        }}
      />

      <Drawer
        anchor="right"
        open={detailsDrawerOpen}
        onClose={handleCloseDrawer}
        PaperProps={{
          sx: {
            width: { xs: '100%', sm: 450, md: 500 },
          },
        }}
      >
        {selectedTask && (
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box
              sx={{
                p: 2,
                borderBottom: 1,
                borderColor: 'divider',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {selectedTask.parent_task_uuid ? 'Sub-Task Details' : 'Task Details'}
              </Typography>
              <IconButton onClick={handleCloseDrawer} size="small">
                <CloseIcon />
              </IconButton>
            </Box>
            <Box sx={{ p: 2, overflowY: 'auto', flex: 1 }}>
              <WorkPackageDetailsContent
                workPackage={selectedTask}
                projectId={selectedTask.project_uuid || projectUuid}
                onClose={handleCloseDrawer}
                onWorkPackageUpdated={() => {
                  onRefresh?.();
                }}
              />
            </Box>
          </Box>
        )}
      </Drawer>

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
        {onEditTask && (
          <MenuItem onClick={handleMenuEdit}>
            <ListItemIcon>
              <EditIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Edit</ListItemText>
          </MenuItem>
        )}
        {onAddSubTask && (
          <MenuItem onClick={handleMenuAddSubTask}>
            <ListItemIcon>
              <AddIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Add Sub-Task</ListItemText>
          </MenuItem>
        )}
        <MenuItem onClick={handleMenuDelete} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <DeleteTaskConfirmation
        open={deleteDialogOpen}
        onClose={handleDeleteDialogClose}
        task={taskToDelete}
        onSuccess={handleDeleteSuccess}
      />
    </>
  );
};

interface EmbeddedSubtasksTableProps {
  subtasks: WorkPackage[];
  projectUuid: string;
  onRefresh?: () => void;
  onViewDetails: (subtask: WorkPackage, event: React.MouseEvent) => void;
}

const EmbeddedSubtasksTable: React.FC<EmbeddedSubtasksTableProps> = ({
  subtasks,
  projectUuid,
  onRefresh,
  onViewDetails,
}) => {
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuRow, setMenuRow] = useState<WorkPackage | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [subtaskToDelete, setSubtaskToDelete] = useState<WorkPackage | null>(null);

  const normalizedSubtasks = subtasks.map(subtask => ({
    ...subtask,
    _rowId: getRowId(subtask),
  }));

  const handleDelete = (subtask: WorkPackage) => {
    setSubtaskToDelete(subtask);
    setDeleteDialogOpen(true);
  };

  const handleDeleteDialogClose = () => {
    setDeleteDialogOpen(false);
    setSubtaskToDelete(null);
  };

  const handleDeleteSuccess = () => {
    setDeleteDialogOpen(false);
    setSubtaskToDelete(null);
    onRefresh?.();
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, row: WorkPackage) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setMenuRow(row);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setMenuRow(null);
  };

  const handleMenuViewDetails = (event: React.MouseEvent) => {
    if (menuRow) {
      onViewDetails(menuRow, event);
    }
    handleMenuClose();
  };

  const handleMenuDelete = () => {
    if (menuRow) {
      handleDelete(menuRow);
    }
    handleMenuClose();
  };

  const masterColumns: IDataTableV2MasterColumn[] = [
    {
      key: 'actions',
      headerName: 'Actions',
      fieldName: '',
      width: '60px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value: any, row: WorkPackage) => (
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
      key: 'id',
      headerName: 'ID',
      fieldName: 'id',
      width: '60px',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) => `#${row.id}`,
    },
    {
      key: 'subject',
      headerName: 'Subject',
      fieldName: 'subject',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <Typography
          variant="body2"
          sx={{
            cursor: 'pointer',
            '&:hover': {
              color: 'primary.main',
              textDecoration: 'underline',
            },
          }}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTask(row);
            setDetailsDrawerOpen(true);
          }}
        >
          {row.subject || '-'}
        </Typography>
      ),
    },
    {
      key: 'status_name',
      headerName: 'Status',
      fieldName: 'status_name',
      width: '100px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <WorkpackageStatusPopover
          statusId={row.status_id}
          statusName={row.status_name || 'Unknown'}
          wpIdentifier={row.wp_uuid || row.id}
          onSuccess={onRefresh}
        />
      ),
    },
    {
      key: 'priority_name',
      headerName: 'Priority',
      fieldName: 'priority_name',
      width: '90px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <WorkpackagePriorityPopover
          priorityId={row.priority_id}
          priorityName={row.priority_name || 'Normal'}
          priorityColor={row.priority_color}
          wpIdentifier={row.wp_uuid || row.id}
          onSuccess={onRefresh}
        />
      ),
    },
    {
      key: 'due_date',
      headerName: 'Due Date',
      fieldName: 'due_date',
      width: '90px',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) =>
        row.due_date ? formatDate(row.due_date) : '-',
    },
  ];

  return (
    <>
      <DataTableV2
        rows={normalizedSubtasks}
        masterColumns={masterColumns}
        uniqueRowKeyName="_rowId"
        paginationList={[10, 25]}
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
        <MenuItem onClick={handleMenuDelete} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <DeleteTaskConfirmation
        open={deleteDialogOpen}
        onClose={handleDeleteDialogClose}
        task={subtaskToDelete}
        onSuccess={handleDeleteSuccess}
      />
    </>
  );
};

export default EmbeddedTasksTable;

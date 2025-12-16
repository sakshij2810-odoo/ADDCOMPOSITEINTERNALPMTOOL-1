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
} from '@mui/material';
import {
  Add as AddIcon,
  FolderOpen as GroupIcon,
} from '@mui/icons-material';
import { openProjectService, Project, WorkPackageGroup } from 'src/services/openProjectService';
import { WorkPackageGroupDialog } from '../../work-package-groups/WorkPackageGroupDialog';
import { useNavigate } from 'react-router-dom';
import { formatDate } from 'src/helpers';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import {
  DataTableV2RowRenderType,
  IDataTableV2MasterColumn,
  IDataTableV2Props,
} from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';
import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';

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

export const WorkPackageGroupsTab: React.FC<WorkPackageGroupsTabProps> = ({ project }) => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<WorkPackageGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<WorkPackageGroup | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [groupToDelete, setGroupToDelete] = useState<WorkPackageGroup | null>(null);

  const {
    state,
    setSearchState,
    setColumnVisibility,
    onPageChange,
    onRowsPerPageChange,
  } = useTableV2State({
    filtersInitialState: { selectedTab: '-1' },
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 10,
      apiFetchRowCount: 11,
      extraFetchFactor: 1,
    },
  });

  const { searchState, columnsConfig, pagination } = state;

  const fetchGroups = useCallback(async () => {
    if (!project?.project_uuid) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await openProjectService.getWorkPackageGroups({
        project_uuid: project.project_uuid,
        search: searchState || undefined,
        limit: pagination.rowsInPerPage,
        offset: (pagination.pageNumber - 1) * pagination.rowsInPerPage,
        sort_by: 'create_ts',
        sort_order: 'desc',
      });
      if (response.success) {
        setGroups(response.data || []);
        setTotalCount(response.pagination?.total || response.data?.length || 0);
      } else {
        setError('Failed to fetch work package groups');
      }
    } catch (err: any) {
      console.error('Error fetching work package groups:', err);
      setError(err.response?.data?.message || 'Failed to fetch work package groups');
    } finally {
      setLoading(false);
    }
  }, [project?.project_uuid, searchState, pagination.pageNumber, pagination.rowsInPerPage]);

  useEffect(() => {
    if (project?.project_uuid) {
      fetchGroups();
    }
  }, [fetchGroups, project?.project_uuid]);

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

  const masterColumns: IDataTableV2MasterColumn[] = [
    {
      key: 'actions',
      headerName: 'Actions',
      fieldName: '',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      width: '90px',
      isFirstColumnSticky: true,
      onRowCellRender: (_value: any, row: WorkPackageGroup) => (
        <StandardTableActions
          status={'ACTIVE' as any}
          onViewDetails={() => handleRowClick(row)}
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
      enableSorting: true,
      onRowCellRender: (_value: any, row: WorkPackageGroup) => (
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
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      enableSorting: true,
      onRowCellRender: (_value: any, row: WorkPackageGroup) => (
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
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      enableSorting: true,
      onRowCellRender: (_value: any, row: WorkPackageGroup) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 100 }}>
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
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      enableSorting: true,
      onRowCellRender: (_value: any, row: WorkPackageGroup) => (
        <Typography variant="body2">
          {row.task_count || 0}
        </Typography>
      ),
    },
    {
      key: 'start_date',
      headerName: 'Start Date',
      fieldName: 'start_date',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      enableSorting: true,
      onRowCellRender: (_value: any, row: WorkPackageGroup) => (
        <Typography variant="body2" color="text.secondary">
          {row.start_date ? formatDate(row.start_date) : '-'}
        </Typography>
      ),
    },
    {
      key: 'due_date',
      headerName: 'Due Date',
      fieldName: 'due_date',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      enableSorting: true,
      onRowCellRender: (_value: any, row: WorkPackageGroup) => (
        <Typography variant="body2" color="text.secondary">
          {row.due_date ? formatDate(row.due_date) : '-'}
        </Typography>
      ),
    },
  ];

  const tableProps: IDataTableV2Props = {
    isPagination: true,
    isDataLoading: loading,
    totalRecords: totalCount,
    rows: groups,
    paginationList: [10, 25, 50],
    uniqueRowKeyName: 'group_uuid',
    onRowDoubleClick: (row: WorkPackageGroup) => handleRowClick(row),
    onPageChange: (newPageNumber: number) => {
      onPageChange(newPageNumber);
    },
    onRowsPerPageChange: (pageNumber: number, newRowsPerPage: number) => {
      onRowsPerPageChange(pageNumber, newRowsPerPage);
    },
    tableCommandBarProps: {
      preDefinedPlugins: {
        search: {
          state: searchState,
          onChange: setSearchState,
        },
        columnVisibility: {
          columnVisibility: columnsConfig.columnVisibility,
          onChange: setColumnVisibility,
        },
        refresh: {
          onClick: fetchGroups,
        },
      },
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
    },
    masterColumns,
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
        <DataTableV2 {...tableProps} />
      )}

      <WorkPackageGroupDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        onSuccess={handleDialogSuccess}
        projectUuid={project?.project_uuid}
        group={selectedGroup}
      />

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

import React, { useEffect, useState, useRef } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  LinearProgress,
  Avatar,
  Tooltip,
  Typography,
  Stack,
  IconButton,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Drawer,
  Divider,
  CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Close as CloseIcon,
  FilterAltOff as FilterAltOffIcon,
  MoreVert as MoreVertIcon,
  Visibility as VisibilityIcon,
  Fullscreen as FullscreenIcon,
  Link as LinkIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  FileCopy as FileCopyIcon,
} from '@mui/icons-material';
import { WorkPackageDialog } from '../dialogs/WorkPackageDialog';
import { WorkPackageDetailsContent } from '../../components/WorkPackageDetailsContent';
import { openProjectService, WorkPackage, Project } from 'src/services/openProjectService';
import { CustomTextField, ControlledCustomSelect } from 'src/mui-components/formsComponents';
import { useNavigate } from 'react-router-dom';
import { main_app_routes } from 'src/routes/paths';
import { UsersAutoSearchByRole } from 'src/views/application/management/user-profiles';
import { Label } from 'src/components/label';
import { varAlpha } from 'src/theme/styles';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import { useDebounceForObject } from 'src/hooks/use-debounce';
import {
  DataTableV2RowRenderType,
  IDataTableV2MasterColumn,
  IDataTableV2Props,
} from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';
import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';
import { TABLE_CACHING_KEYS } from 'src/constants/constants';
import { getBothInitials } from 'src/helpers/formatText';
import { getEmployeePhoto } from 'src/utils/get-employee-photo';
import { formatDate } from 'src/helpers';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';

const getRandomColors = (name: string) =>
  `hsl(${((name?.charCodeAt(0) || 0) * 137.5) % 360}, 70%, 50%)`;

interface WorkPackagesTabProps {
  project: Project;
}

const TYPE_COLORS: Record<
  string,
  'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'
> = {
  Task: 'primary',
  Bug: 'error',
  Feature: 'success',
  Epic: 'secondary',
  Story: 'info',
};

const STATUS_COLORS: Record<
  string,
  'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'
> = {
  New: 'info',
  'In Progress': 'warning',
  Resolved: 'success',
  Feedback: 'secondary',
  Closed: 'default',
  Rejected: 'error',
};

const PRIORITY_COLORS: Record<
  string,
  'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'
> = {
  Low: 'info',
  Normal: 'default',
  High: 'warning',
  Immediate: 'error',
};

type ViewMode = 'split' | 'fullscreen' | 'none';

interface WorkPackageViewState {
  selectedId: number | null;
  viewMode: ViewMode;
  anchorEl: HTMLElement | null;
}

export const WorkPackagesTab: React.FC<WorkPackagesTabProps> = ({ project }) => {
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedWorkPackage, setSelectedWorkPackage] = useState<WorkPackage | null>(null);
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [types, setTypes] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [priorities, setPriorities] = useState<any[]>([]);

  const [viewState, setViewState] = useState<WorkPackageViewState>({
    selectedId: null,
    viewMode: 'none',
    anchorEl: null,
  });

  const [detailedWorkPackage, setDetailedWorkPackage] = useState<WorkPackage | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const activeRequestIdRef = useRef<number | null>(null);

  const {
    state,
    setSearchState,
    setColumnVisibility,
    onPageChange,
    onRowsPerPageChange,
    setOtherCustomStateProperties,
    isOtherPropertiesContainsData,
    resetState,
  } = useTableV2State({
    filtersInitialState: { selectedTab: 'all' },
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 25,
      apiFetchRowCount: 26,
      extraFetchFactor: 1,
    },
    cachingFilters: {
      uniqueKey: TABLE_CACHING_KEYS.WORK_PACKAGES,
    },
    otherCustomStateProperties: {
      type_id: '',
      status_id: '',
      priority_id: '',
      assigned_to_uuid: '',
      assigned_to_name: '',
      subject: '',
    },
  });

  const { searchState, columnsConfig, pagination, otherCustomStateProperties } = state;
  const debouncedFilters = useDebounceForObject(otherCustomStateProperties, 300);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    if (project.project_uuid) {
      fetchWorkPackages();
    }
  }, [project.project_uuid, debouncedFilters, pagination]);

  useEffect(() => {
    if (viewState.selectedId && viewState.viewMode === 'split') {
      fetchWorkPackageDetails(viewState.selectedId);
    } else {
      activeRequestIdRef.current = null;
      setDetailedWorkPackage(null);
      setDetailsError(null);
      setDetailsLoading(false);
    }
  }, [viewState.selectedId, viewState.viewMode]);

  const fetchMetadata = async () => {
    try {
      const [typesRes, statusesRes, prioritiesRes] = await Promise.all([
        openProjectService.getTypes(),
        openProjectService.getStatuses(),
        openProjectService.getPriorities(),
      ]);

      if (typesRes.success) setTypes(typesRes.data);
      if (statusesRes.success) setStatuses(statusesRes.data);
      if (prioritiesRes.success) setPriorities(prioritiesRes.data);
    } catch (err: any) {
      console.error('Error fetching metadata:', err);
      setError('Failed to load metadata');
    }
  };

  const fetchWorkPackages = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await openProjectService.getWorkPackages(project.project_uuid, {
        search: debouncedFilters.subject || undefined,
        type_id: debouncedFilters.type_id ? parseInt(debouncedFilters.type_id) : undefined,
        status_id: debouncedFilters.status_id ? parseInt(debouncedFilters.status_id) : undefined,
        priority_id: debouncedFilters.priority_id
          ? parseInt(debouncedFilters.priority_id)
          : undefined,
        assigned_to_uuid: debouncedFilters.assigned_to_uuid || undefined,
        limit: pagination.rowsInPerPage,
        offset: (pagination.pageNumber - 1) * pagination.rowsInPerPage,
        sort_by: 'id',
        sort_order: 'desc',
      });

      if (response.success) {
        setWorkPackages(response.data || []);
        setTotalCount(response.pagination?.total || 0);
      }
    } catch (err: any) {
      console.error('Error fetching work packages:', err);
      setError(err.response?.data?.error?.message || 'Failed to fetch work packages');
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkPackageDetails = async (wpId: number) => {
    if (!isMountedRef.current) return;

    activeRequestIdRef.current = wpId;
    setDetailsLoading(true);
    setDetailsError(null);
    setDetailedWorkPackage(null); // Clear stale data immediately

    try {
      const response = await openProjectService.getWorkPackageById(wpId);

      // Only apply response if still mounted and request is still active for this ID
      if (!isMountedRef.current || activeRequestIdRef.current !== wpId) return;

      if (response.success && response.data) {
        setDetailedWorkPackage(response.data);
        setDetailsError(null);
      } else {
        setDetailsError('Work package not found');
        setDetailedWorkPackage(null);
      }
    } catch (err: any) {
      // Only apply error if still mounted and request is still active for this ID
      if (!isMountedRef.current || activeRequestIdRef.current !== wpId) return;

      console.error('Error fetching work package details:', err);
      setDetailsError(err.response?.data?.error?.message || 'Failed to load work package details');
      setDetailedWorkPackage(null);
    } finally {
      // Only update loading state if still mounted and request is still active for this ID
      if (isMountedRef.current && activeRequestIdRef.current === wpId) {
        setDetailsLoading(false);
      }
    }
  };

  const handleOtherProperties = (key: string) => (value: any) => {
    setOtherCustomStateProperties(key, value);
  };

  const handleRowClick = (row: any) => {
    const workPackage = workPackages.find((wp) => wp.id === row.id);
    if (workPackage) {
      navigate(
        main_app_routes.app.openProjects.projectDetail.workPackageDetail(
          project.project_uuid,
          workPackage.id.toString()
        )
      );
    }
  };

  const handleCreateClick = () => {
    setSelectedWorkPackage(null);
    setDialogOpen(true);
  };

  const handleDialogClose = (success?: boolean) => {
    setDialogOpen(false);
    setSelectedWorkPackage(null);
    if (success) {
      fetchWorkPackages();
    }
  };

  const handleClearFilters = () => {
    resetState();
  };

  const handleActionsClick = (event: React.MouseEvent<HTMLElement>, workPackageId: number) => {
    event.stopPropagation();
    event.preventDefault();

    // Capture the actual button element for anchoring
    const buttonElement = (event.target as HTMLElement).closest('button') as HTMLElement;

    setViewState({
      selectedId: workPackageId,
      viewMode: viewState.viewMode,
      anchorEl: buttonElement || event.currentTarget,
    });
  };

  const handleActionsClose = () => {
    setViewState({
      ...viewState,
      anchorEl: null,
    });
  };

  const handleOpenDetailsView = () => {
    if (viewState.selectedId) {
      // Set split mode to trigger fetch, and close menu at the same time
      setViewState({
        selectedId: viewState.selectedId,
        viewMode: 'split',
        anchorEl: null,
      });
    }
  };

  const handleOpenFullscreen = () => {
    if (viewState.selectedId) {
      navigate(
        main_app_routes.app.openProjects.projectDetail.workPackageDetail(
          project.project_uuid,
          viewState.selectedId.toString()
        )
      );
      setViewState({
        selectedId: null,
        viewMode: 'none',
        anchorEl: null,
      });
    }
  };

  const handleCopyLink = () => {
    if (viewState.selectedId) {
      const url = `${window.location.origin}${main_app_routes.app.openProjects.projectDetail.workPackageDetail(
        project.project_uuid,
        viewState.selectedId.toString()
      )}`;
      navigator.clipboard.writeText(url);
      handleActionsClose();
    }
  };

  const handleEdit = () => {
    const workPackage = workPackages.find((wp) => wp.id === viewState.selectedId);
    if (workPackage) {
      setSelectedWorkPackage(workPackage);
      setDialogOpen(true);
      handleActionsClose();
    }
  };

  const handleDelete = async () => {
    if (
      viewState.selectedId &&
      window.confirm('Are you sure you want to delete this work package?')
    ) {
      try {
        await openProjectService.deleteWorkPackage(viewState.selectedId);
        fetchWorkPackages();
        handleActionsClose();
      } catch (err: any) {
        console.error('Error deleting work package:', err);
        alert('Failed to delete work package');
      }
    }
  };

  const handleDuplicate = async () => {
    const workPackage = workPackages.find((wp) => wp.id === viewState.selectedId);
    if (workPackage) {
      try {
        const duplicateData = {
          project_uuid: project.project_uuid,
          subject: `${workPackage.subject} (Copy)`,
          description: workPackage.description,
          type_id: workPackage.type_id,
          status_id: workPackage.status_id,
          priority_id: workPackage.priority_id,
          assigned_to_uuid: workPackage.assigned_to_uuid,
          start_date: workPackage.start_date,
          due_date: workPackage.due_date,
          estimated_hours: workPackage.estimated_hours,
          done_ratio: 0,
        };
        await openProjectService.createWorkPackage(duplicateData);
        fetchWorkPackages();
        handleActionsClose();
      } catch (err: any) {
        console.error('Error duplicating work package:', err);
        alert('Failed to duplicate work package');
      }
    }
  };

  const handleCloseDetailsPanel = () => {
    setViewState({
      selectedId: null,
      viewMode: 'none',
      anchorEl: null,
    });
  };

  const workPackagesTableProps: IDataTableV2Props = {
    isPagination: true,
    totalRecords: totalCount,
    rowsPerPageOptions: pagination.rowsInPerPage,
    isDataLoading: loading,
    onPageChange: (pageNumber: number) => onPageChange(pageNumber),
    onRowsPerPageChange: (pageNumber: number, rowsPerPage: number) => {
      onRowsPerPageChange(rowsPerPage);
      onPageChange(1);
    },
    tableCommandBarProps: {
      customCommandBar: (
        <Stack direction="column" spacing={1} width="100%">
          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              width: '100%',
              flexWrap: 'nowrap',
              overflowX: 'auto',
              alignItems: 'flex-start',
              '&::-webkit-scrollbar': {
                height: '6px',
              },
              '&::-webkit-scrollbar-thumb': {
                backgroundColor: 'rgba(0,0,0,0.2)',
                borderRadius: '3px',
              },
            }}
          >
            <CustomTextField
              label=""
              placeholder="Search work packages"
              value={otherCustomStateProperties.subject}
              onChange={(e) => handleOtherProperties('subject')(e.target.value)}
              size="small"
              sx={{ minWidth: 200 }}
            />

            <ControlledCustomSelect
              label=""
              placeholder="Type"
              value={otherCustomStateProperties.type_id}
              onChange={(e) => handleOtherProperties('type_id')(e.target.value)}
              size="small"
              sx={{ minWidth: 150 }}
              options={[
                { label: 'All Types', value: '' },
                ...types.map((t) => ({ label: t.name, value: t.id.toString() })),
              ]}
            />

            <ControlledCustomSelect
              label=""
              placeholder="Status"
              value={otherCustomStateProperties.status_id}
              onChange={(e) => handleOtherProperties('status_id')(e.target.value)}
              size="small"
              sx={{ minWidth: 150 }}
              options={[
                { label: 'All Statuses', value: '' },
                ...statuses.map((s) => ({ label: s.name, value: s.id.toString() })),
              ]}
            />

            <ControlledCustomSelect
              label=""
              placeholder="Priority"
              value={otherCustomStateProperties.priority_id}
              onChange={(e) => handleOtherProperties('priority_id')(e.target.value)}
              size="small"
              sx={{ minWidth: 150 }}
              options={[
                { label: 'All Priorities', value: '' },
                ...priorities.map((p) => ({ label: p.name, value: p.id.toString() })),
              ]}
            />

            <UsersAutoSearchByRole
              label=""
              placeholder="Assignee"
              value={otherCustomStateProperties.assigned_to_name}
              onChange={(value, uuid) => {
                handleOtherProperties('assigned_to_name')(value || '');
                handleOtherProperties('assigned_to_uuid')(uuid || '');
              }}
              sx={{ minWidth: 180 }}
            />

            {isOtherPropertiesContainsData && (
              <Button
                variant="outlined"
                color="error"
                size="small"
                onClick={handleClearFilters}
                startIcon={<FilterAltOffIcon />}
                sx={{ whiteSpace: 'nowrap' }}
              >
                Clear Filters
              </Button>
            )}
          </Stack>

          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreateClick}>
              Create Work Package
            </Button>
          </Box>
        </Stack>
      ),
      preDefinedPlugins: {
        refresh: { onClick: fetchWorkPackages },
        columnVisibility: {
          columnVisibility: columnsConfig.columnVisibility,
          onChange: setColumnVisibility,
        },
      },
      leftItems: {
        customPlugins: [],
      },
      rightItems: {
        customPlugins: [],
      },
    },
    rows: workPackages,
    onRowClick: handleRowClick,
    masterColumns: [
      {
        key: 'actions',
        headerName: 'Actions',
        fieldName: '',
        width: '80px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => (
          <StandardTableActions
            onEditClick={() => setOpenTaskActivityDialog(row)}
             otherActions={
                     icon: MoreVertIcon,
              
                    onClick: () => {
                    <IconButton
                      size="small"
                      onClick={(e) => handleActionsClick(e, row.id)}
                      onMouseDown={(e) => e.stopPropagation()}
                      sx={{ ml: 1 }}
                    >
                      <MoreVertIcon fontSize="small" />
                    </IconButton>;
                  },
                     tooltip: 'More actions'

          }
          />
        ),
      },
      {
        key: 'id',
        headerName: 'ID',
        fieldName: 'id',

        renderType: DataTableV2RowRenderType.TEXT,
        onRowCellRender: (value, row: WorkPackage) => `#${row.id}`,
      },
      {
        key: 'subject',
        headerName: 'Subject',
        fieldName: 'subject',

        renderType: DataTableV2RowRenderType.TEXT,
        onRowCellRender: (value, row: WorkPackage) => row.subject || '-',
      },
      {
        key: 'type_name',
        headerName: 'Type',
        fieldName: 'type_name',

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
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => (
          <Chip
            label={row.status_name || '-'}
            color={STATUS_COLORS[row.status_name || ''] || 'default'}
            size="small"
          />
        ),
      },
      {
        key: 'priority_name',
        headerName: 'Priority',
        fieldName: 'priority_name',

        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => (
          <Chip
            label={row.priority_name || '-'}
            color={PRIORITY_COLORS[row.priority_name || ''] || 'default'}
            size="small"
          />
        ),
      },
      {
        key: 'assigned_to_name',
        headerName: 'Assignee',
        fieldName: 'assigned_to_name',

        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          if (!row.assigned_to_name) return <Typography variant="body2">-</Typography>;
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Avatar
                src={row.assigned_to_photo || getEmployeePhoto(row.assigned_to_uuid || '')}
                alt={row.assigned_to_name}
                sx={{
                  width: 24,
                  height: 24,
                  fontSize: '0.75rem',
                  bgcolor: getRandomColors(row.assigned_to_name || ''),
                }}
              >
                {getBothInitials(row.assigned_to_name || '')}
              </Avatar>
              <Typography variant="body2">{row.assigned_to_name}</Typography>
            </Box>
          );
        },
      },
      {
        key: 'progress',
        headerName: 'Progress',
        fieldName: 'done_ratio',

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
              <Typography variant="body2" sx={{ minWidth: 35 }}>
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

        renderType: DataTableV2RowRenderType.TEXT,
        onRowCellRender: (value, row: WorkPackage) =>
          row.start_date ? formatDate(row.start_date) : '-',
      },
      {
        key: 'due_date',
        headerName: 'Due Date',
        fieldName: 'due_date',

        renderType: DataTableV2RowRenderType.TEXT,
        onRowCellRender: (value, row: WorkPackage) =>
          row.due_date ? formatDate(row.due_date) : '-',
      },
      {
        key: 'estimated_hours',
        headerName: 'Est. Hours',
        fieldName: 'estimated_hours',

        isHidden: true,
        renderType: DataTableV2RowRenderType.TEXT,
        onRowCellRender: (value, row: WorkPackage) =>
          row.estimated_hours ? `${row.estimated_hours}h` : '-',
      },
      {
        key: 'spent_hours',
        headerName: 'Spent Hours',
        fieldName: 'spent_hours',

        isHidden: true,
        renderType: DataTableV2RowRenderType.TEXT,
        onRowCellRender: (value, row: WorkPackage) =>
          row.spent_hours ? `${row.spent_hours}h` : '-',
      },
    ] as IDataTableV2MasterColumn[],
  };

  if (!project.project_uuid) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="text.secondary">No project selected</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">{error}</Typography>
        <Button onClick={fetchWorkPackages} sx={{ mt: 2 }}>
          Retry
        </Button>
      </Box>
    );
  }

  return (
    <>
      <Card sx={{ height: '100%' }}>
        <Box sx={{ px: 2.5, py: 1, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            Work Packages
            <Label color="default">{totalCount}</Label>
          </Typography>
        </Box>

        <DataTableV2 {...workPackagesTableProps} />
      </Card>

      {dialogOpen && (
        <WorkPackageDialog
          open={dialogOpen}
          workPackage={selectedWorkPackage}
          project={project}
          onClose={handleDialogClose}
        />
      )}

      <Menu
        anchorEl={viewState.anchorEl}
        open={Boolean(viewState.anchorEl)}
        onClose={handleActionsClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        <MenuItem onClick={handleOpenDetailsView}>
          <ListItemIcon>
            <VisibilityIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Open details view</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleOpenFullscreen}>
          <ListItemIcon>
            <FullscreenIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Open fullscreen view</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleCopyLink}>
          <ListItemIcon>
            <LinkIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Copy link to clipboard</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleEdit}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleDuplicate}>
          <ListItemIcon>
            <FileCopyIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Duplicate</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleDelete}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <Drawer
        anchor="right"
        open={viewState.viewMode === 'split' && viewState.selectedId !== null}
        onClose={handleCloseDetailsPanel}
        sx={{
          '& .MuiDrawer-paper': {
            width: '60%',
            maxWidth: '900px',
            minWidth: '600px',
          },
        }}
      >
        {viewState.selectedId && (
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box
              sx={{
                p: 2,
                borderBottom: 1,
                borderColor: 'divider',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
                <Typography variant="h6">
                  {detailedWorkPackage
                    ? detailedWorkPackage.subject
                    : `Work Package #${viewState.selectedId}`}
                </Typography>
                {detailedWorkPackage && (
                  <Chip label={`#${detailedWorkPackage.id}`} size="small" variant="outlined" />
                )}
              </Stack>
              <Stack direction="row" spacing={1}>
                {detailedWorkPackage && (
                  <>
                    <IconButton
                      onClick={() => {
                        setSelectedWorkPackage(detailedWorkPackage);
                        setDialogOpen(true);
                      }}
                      size="small"
                      title="Edit"
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      onClick={async () => {
                        if (window.confirm('Are you sure you want to delete this work package?')) {
                          try {
                            await openProjectService.deleteWorkPackage(viewState.selectedId!);
                            fetchWorkPackages();
                            handleCloseDetailsPanel();
                          } catch (err: any) {
                            console.error('Error deleting work package:', err);
                            alert('Failed to delete work package');
                          }
                        }
                      }}
                      size="small"
                      title="Delete"
                      color="error"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </>
                )}
                <IconButton onClick={handleCloseDetailsPanel} size="small" title="Close">
                  <CloseIcon />
                </IconButton>
              </Stack>
            </Box>
            <Box sx={{ flex: 1, overflow: 'auto' }}>
              {detailsLoading ? (
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minHeight: '200px',
                  }}
                >
                  <CircularProgress />
                </Box>
              ) : detailsError ? (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <Typography variant="body2" color="error" sx={{ mb: 2 }}>
                    {detailsError}
                  </Typography>
                  <Button
                    variant="outlined"
                    onClick={() => fetchWorkPackageDetails(viewState.selectedId!)}
                    size="small"
                  >
                    Retry
                  </Button>
                </Box>
              ) : detailedWorkPackage ? (
                <WorkPackageDetailsContent workPackage={detailedWorkPackage} />
              ) : (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No work package data available
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        )}
      </Drawer>
    </>
  );
};

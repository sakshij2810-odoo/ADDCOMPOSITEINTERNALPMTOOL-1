import React, { useEffect, useState, useMemo } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  LinearProgress,
  Avatar,
  Tooltip,
  Typography,
  IconButton,
  Tab,
  Tabs,
  Stack,
  InputAdornment,
} from '@mui/material';
import {
  Add as AddIcon,
  MoreVert as MoreVertIcon,
  Close as CloseIcon,
  FilterAltOff as FilterAltOffIcon,
} from '@mui/icons-material';
import { WorkPackageDialog } from '../dialogs/WorkPackageDialog';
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

const getRandomColors = (name: string) =>
  `hsl(${((name?.charCodeAt(0) || 0) * 137.5) % 360}, 70%, 50%)`;

interface WorkPackagesTabProps {
  project: Project;
}

const TYPE_COLORS: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'> = {
  Task: 'primary',
  Bug: 'error',
  Feature: 'success',
  Epic: 'secondary',
  Story: 'info',
};

const STATUS_COLORS: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'> = {
  New: 'info',
  'In Progress': 'warning',
  Resolved: 'success',
  Feedback: 'secondary',
  Closed: 'default',
  Rejected: 'error',
};

const PRIORITY_COLORS: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'> = {
  Low: 'info',
  Normal: 'default',
  High: 'warning',
  Immediate: 'error',
};

export const WorkPackagesTab: React.FC<WorkPackagesTabProps> = ({ project }) => {
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedWorkPackage, setSelectedWorkPackage] = useState<WorkPackage | null>(null);
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Metadata state
  const [types, setTypes] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [priorities, setPriorities] = useState<any[]>([]);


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
    fetchMetadata();
  }, []);

  useEffect(() => {
    if (project.project_uuid) {
      fetchWorkPackages();
    }
  }, [project.project_uuid, debouncedFilters, pagination]);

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
    if (!project?.project_uuid) return;

    try {
      setLoading(true);
      setError(null);
      const response = await openProjectService.getWorkPackages(project.project_uuid, {
        search: debouncedFilters.subject || undefined,
        type_id: debouncedFilters.type_id ? parseInt(debouncedFilters.type_id) : undefined,
        status_id: debouncedFilters.status_id ? parseInt(debouncedFilters.status_id) : undefined,
        priority_id: debouncedFilters.priority_id ? parseInt(debouncedFilters.priority_id) : undefined,
        assigned_to_uuid: debouncedFilters.assigned_to_uuid || undefined,
        limit: pagination.rowsInPerPage,
        offset: (pagination.pageNumber - 1) * pagination.rowsInPerPage,
        sort_by: 'id',
        sort_order: 'desc',
      });

      if (response.success) {
        setWorkPackages(response.data);
        setTotalCount(response.total !== undefined ? response.total : 0);
      }
    } catch (err: any) {
      console.error('Error fetching work packages:', err);
      setError(err.response?.data?.error?.message || 'Failed to fetch work packages');
    } finally {
      setLoading(false);
    }
  };


  const handleOtherProperties = (key: string) => (value: string | string[]) => {
    setOtherCustomStateProperties(key, value);
  };

  const handleResetFilter = () => {
    resetState();
  };

  const handleCreate = () => {
    setSelectedWorkPackage(null);
    setDialogOpen(true);
  };

  const handleEdit = (wp: WorkPackage) => {
    setSelectedWorkPackage(wp);
    setDialogOpen(true);
  };

  const handleDelete = async (wp: WorkPackage) => {
    if (!window.confirm(`Are you sure you want to delete "${wp.subject}"?`)) return;

    try {
      await openProjectService.deleteWorkPackage(wp.wp_uuid);
      fetchWorkPackages();
    } catch (err: any) {
      console.error('Error deleting work package:', err);
      alert('Failed to delete work package');
    }
  };

  const handleDialogClose = (success?: boolean) => {
    setDialogOpen(false);
    setSelectedWorkPackage(null);
    if (success) {
      fetchWorkPackages();
    }
  };


  const workPackagesTableProps: IDataTableV2Props = {
    isPagination: true,
    totalRecords: totalCount,
    rowsPerPageOptions: pagination.rowsInPerPage,
    isDataLoading: loading,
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
            <Box sx={{ minWidth: '200px', flex: '0 0 auto' }}>
              <CustomTextField
                variant="outlined"
                fullWidth
                label="Search work packages"
                placeholder="Search by subject..."
                value={otherCustomStateProperties['subject'] || ''}
                onChange={(e) => {
                  handleOtherProperties('subject')(e.target.value as string);
                }}
                InputProps={{
                  endAdornment: otherCustomStateProperties['subject'] && (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => {
                          handleOtherProperties('subject')('');
                        }}
                      >
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Box>
            <Box sx={{ minWidth: '180px', flex: '0 0 auto' }}>
              <ControlledCustomSelect
                fullWidth
                label="Type"
                value={otherCustomStateProperties['type_id'] || ''}
                onChange={(e: any) => handleOtherProperties('type_id')(e.target.value)}
                options={[
                  { value: '', label: 'All Types' },
                  ...types.map((t) => ({ value: t.id.toString(), label: t.name })),
                ]}
              />
            </Box>
            <Box sx={{ minWidth: '180px', flex: '0 0 auto' }}>
              <ControlledCustomSelect
                fullWidth
                label="Status"
                value={otherCustomStateProperties['status_id'] || ''}
                onChange={(e: any) => handleOtherProperties('status_id')(e.target.value)}
                options={[
                  { value: '', label: 'All Statuses' },
                  ...statuses.map((s) => ({ value: s.id.toString(), label: s.name })),
                ]}
              />
            </Box>
            <Box sx={{ minWidth: '180px', flex: '0 0 auto' }}>
              <ControlledCustomSelect
                fullWidth
                label="Priority"
                value={otherCustomStateProperties['priority_id'] || ''}
                onChange={(e: any) => handleOtherProperties('priority_id')(e.target.value)}
                options={[
                  { value: '', label: 'All Priorities' },
                  ...priorities.map((p) => ({ value: p.id.toString(), label: p.name })),
                ]}
              />
            </Box>
            <Box sx={{ minWidth: '180px', flex: '0 0 auto' }}>
              <UsersAutoSearchByRole
                label="Assignee"
                value={{
                  name: otherCustomStateProperties.assigned_to_name || '',
                  uuid: otherCustomStateProperties.assigned_to_uuid || '',
                }}
                onSelect={(newValue) => {
                  handleOtherProperties('assigned_to_name')(
                    `${newValue.first_name} ${newValue.last_name || ''}`.trim()
                  );
                  handleOtherProperties('assigned_to_uuid')(newValue.user_uuid as string);
                }}
                placeholder="Select Assignee"
              />
            </Box>
            <Box>
              <Tooltip title="Clear Filters">
                <IconButton
                  onClick={handleResetFilter}
                  size="small"
                  color={isOtherPropertiesContainsData ? 'warning' : 'default'}
                  sx={{
                    borderRadius: '5px',
                    border: '1px solid #e0e0e0',
                    backgroundColor: isOtherPropertiesContainsData ? 'warning.main' : 'transparent',
                  }}
                >
                  <FilterAltOffIcon />
                </IconButton>
              </Tooltip>
            </Box>
          </Stack>
        </Stack>
      ),
      leftItems: {
        customPlugins: [],
      },
      rightItems: {
        customPlugins: [
          {
            key: 'createWorkPackage',
            onRender: () => {
              return (
                <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreate}>
                  Create Work Package
                </Button>
              );
            },
          },
        ],
      },
      preDefinedPlugins: {
        columnVisibility: {
          columnVisibility: columnsConfig.columnVisibility,
          onChange: setColumnVisibility,
        },
        refresh: { onClick: fetchWorkPackages },
      },
    },
    masterColumns: [
      {
        key: 'id',
        headerName: 'ID',
        fieldName: 'id',
        width: '80px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          return (
            <Typography variant="body2" fontWeight={600}>
              #{row.id}
            </Typography>
          );
        },
      },
      {
        key: 'subject',
        headerName: 'Subject',
        fieldName: 'subject',
        width: '300px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          return (
            <Box>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 500,
                  wordBreak: 'break-word',
                  whiteSpace: 'normal',
                }}
              >
                {row.subject}
              </Typography>
              {row.description && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    display: '-webkit-box',
                    WebkitLineClamp: 1,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {row.description}
                </Typography>
              )}
            </Box>
          );
        },
      },
      {
        key: 'type_name',
        headerName: 'Type',
        fieldName: 'type_name',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          const color = TYPE_COLORS[row.type_name || ''] || 'default';
          return <Chip label={row.type_name || '--'} color={color} size="small" />;
        },
      },
      {
        key: 'status_name',
        headerName: 'Status',
        fieldName: 'status_name',
        width: '130px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          const color = STATUS_COLORS[row.status_name || ''] || 'default';
          return <Chip label={row.status_name || '--'} color={color} size="small" />;
        },
      },
      {
        key: 'priority_name',
        headerName: 'Priority',
        fieldName: 'priority_name',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          const color = PRIORITY_COLORS[row.priority_name || ''] || 'default';
          return <Chip label={row.priority_name || '--'} color={color} size="small" />;
        },
      },
      {
        key: 'assigned_to_name',
        headerName: 'Assignee',
        fieldName: 'assigned_to_name',
        width: '180px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          if (!row.assigned_to_name) {
            return <Typography variant="body2">--</Typography>;
          }

          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Tooltip placement="top" title={row.assigned_to_name} arrow>
                <Avatar
                  src={getEmployeePhoto(row.assigned_to_name)}
                  sx={{
                    bgcolor: getRandomColors(row.assigned_to_name),
                    width: 28,
                    height: 28,
                    fontSize: 12,
                  }}
                >
                  {getBothInitials(row.assigned_to_name)}
                </Avatar>
              </Tooltip>
              <Typography
                variant="body2"
                sx={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 120,
                }}
              >
                {row.assigned_to_name}
              </Typography>
            </Box>
          );
        },
      },
      {
        key: 'progress',
        headerName: 'Progress',
        fieldName: 'progress',
        width: '150px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          const progress = row.progress || 0;
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
              <LinearProgress
                variant="determinate"
                value={progress}
                sx={{ flex: 1, height: 6, borderRadius: 3 }}
              />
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
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          return (
            <Typography variant="body2">
              {row.start_date ? formatDate(row.start_date) : '--'}
            </Typography>
          );
        },
      },
      {
        key: 'due_date',
        headerName: 'Due Date',
        fieldName: 'due_date',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          return (
            <Typography variant="body2">
              {row.due_date ? formatDate(row.due_date) : '--'}
            </Typography>
          );
        },
      },
      {
        key: 'actions',
        headerName: 'Actions',
        fieldName: '',
        width: '80px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          return (
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <IconButton size="small" onClick={() => handleEdit(row)}>
                <MoreVertIcon fontSize="small" />
              </IconButton>
            </Box>
          );
        },
      },
    ],
    rows: workPackages,
    onPageChange: onPageChange,
    onRowsPerPageChange: onRowsPerPageChange,
    onRowClick: (row: WorkPackage) => {
      navigate(main_app_routes.app.openProjects.workPackageDetail.replace(':wpUuid', row.wp_uuid));
    },
  };

  if (!project?.project_uuid) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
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
      <Card>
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
    </>
  );
};

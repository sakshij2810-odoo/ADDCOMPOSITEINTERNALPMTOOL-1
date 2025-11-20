import React, { useEffect, useState } from 'react';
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
} from '@mui/material';
import {
  Add as AddIcon,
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
    setLoading(true);
    setError(null);
    try {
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

  const handleOtherProperties = (key: string) => (value: any) => {
    setOtherCustomStateProperties(key, value);
  };

  const handleRowClick = (row: any) => {
    const workPackage = workPackages.find(wp => wp.id === row.id);
    if (workPackage) {
      navigate(
        main_app_routes.openProject.projects.workPackageDetail(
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

  const workPackagesTableProps: IDataTableV2Props = {
    isPagination: true,
    totalRecords: totalCount,
    rowsPerPageOptions: pagination.rowsInPerPage,
    isDataLoading: loading,
    tableCommandBarProps: {
      leftItems: {
        customPlugins: [],
      },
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
                ...types.map(t => ({ label: t.name, value: t.id.toString() }))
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
                ...statuses.map(s => ({ label: s.name, value: s.id.toString() }))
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
                ...priorities.map(p => ({ label: p.name, value: p.id.toString() }))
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
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleCreateClick}
            >
              Create Work Package
            </Button>
          </Box>
        </Stack>
      ),
    },
    paginationProps: {
      rowsPerPage: pagination.rowsInPerPage,
      page: pagination.pageNumber - 1,
      onPageChange: (event, newPage) => onPageChange(newPage + 1),
      onRowsPerPageChange: (event) => onRowsPerPageChange(parseInt(event.target.value)),
    },
    columns: columnsConfig,
    rows: workPackages,
    onRowClick: handleRowClick,
    masterColumns: [
      {
        id: 'id',
        label: 'ID',
        isVisible: true,
        isSortable: true,
        isFilterable: false,
        minWidth: 80,
        renderType: DataTableV2RowRenderType.TextAndValue,
        renderCell: (row: any) => ({
          text: `#${row.id}`,
          value: row.id,
        }),
      },
      {
        id: 'subject',
        label: 'Subject',
        isVisible: true,
        isSortable: true,
        isFilterable: false,
        minWidth: 250,
        renderType: DataTableV2RowRenderType.TextAndValue,
        renderCell: (row: any) => ({
          text: row.subject || '-',
          value: row.subject || '-',
        }),
      },
      {
        id: 'type_name',
        label: 'Type',
        isVisible: true,
        isSortable: true,
        isFilterable: false,
        minWidth: 120,
        renderType: DataTableV2RowRenderType.Custom,
        renderCell: (row: any) => (
          <Chip
            label={row.type_name || '-'}
            color={TYPE_COLORS[row.type_name || ''] || 'default'}
            size="small"
          />
        ),
      },
      {
        id: 'status_name',
        label: 'Status',
        isVisible: true,
        isSortable: true,
        isFilterable: false,
        minWidth: 130,
        renderType: DataTableV2RowRenderType.Custom,
        renderCell: (row: any) => (
          <Chip
            label={row.status_name || '-'}
            color={STATUS_COLORS[row.status_name || ''] || 'default'}
            size="small"
          />
        ),
      },
      {
        id: 'priority_name',
        label: 'Priority',
        isVisible: true,
        isSortable: true,
        isFilterable: false,
        minWidth: 110,
        renderType: DataTableV2RowRenderType.Custom,
        renderCell: (row: any) => (
          <Chip
            label={row.priority_name || '-'}
            color={PRIORITY_COLORS[row.priority_name || ''] || 'default'}
            size="small"
          />
        ),
      },
      {
        id: 'assignee_name',
        label: 'Assignee',
        isVisible: true,
        isSortable: false,
        isFilterable: false,
        minWidth: 150,
        renderType: DataTableV2RowRenderType.Custom,
        renderCell: (row: any) => {
          if (!row.assignee_name) return <Typography variant="body2">-</Typography>;
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Avatar
                src={getEmployeePhoto(row.assignee_uuid || '')}
                alt={row.assignee_name}
                sx={{
                  width: 24,
                  height: 24,
                  fontSize: '0.75rem',
                  bgcolor: getRandomColors(row.assignee_name || ''),
                }}
              >
                {getBothInitials(row.assignee_name || '')}
              </Avatar>
              <Typography variant="body2">{row.assignee_name}</Typography>
            </Box>
          );
        },
      },
      {
        id: 'progress',
        label: 'Progress',
        isVisible: true,
        isSortable: true,
        isFilterable: false,
        minWidth: 120,
        renderType: DataTableV2RowRenderType.Custom,
        renderCell: (row: any) => {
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
              <Typography variant="body2" sx={{ minWidth: 35 }}>{progress}%</Typography>
            </Box>
          );
        },
      },
      {
        id: 'start_date',
        label: 'Start Date',
        isVisible: true,
        isSortable: true,
        isFilterable: false,
        minWidth: 120,
        renderType: DataTableV2RowRenderType.TextAndValue,
        renderCell: (row: any) => ({
          text: row.start_date ? formatDate(row.start_date) : '-',
          value: row.start_date || '-',
        }),
      },
      {
        id: 'due_date',
        label: 'Due Date',
        isVisible: true,
        isSortable: true,
        isFilterable: false,
        minWidth: 120,
        renderType: DataTableV2RowRenderType.TextAndValue,
        renderCell: (row: any) => ({
          text: row.due_date ? formatDate(row.due_date) : '-',
          value: row.due_date || '-',
        }),
      },
      {
        id: 'estimated_hours',
        label: 'Est. Hours',
        isVisible: false,
        isSortable: true,
        isFilterable: false,
        minWidth: 100,
        renderType: DataTableV2RowRenderType.TextAndValue,
        renderCell: (row: any) => ({
          text: row.estimated_hours ? `${row.estimated_hours}h` : '-',
          value: row.estimated_hours || 0,
        }),
      },
      {
        id: 'spent_hours',
        label: 'Spent Hours',
        isVisible: false,
        isSortable: true,
        isFilterable: false,
        minWidth: 100,
        renderType: DataTableV2RowRenderType.TextAndValue,
        renderCell: (row: any) => ({
          text: row.spent_hours ? `${row.spent_hours}h` : '-',
          value: row.spent_hours || 0,
        }),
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
    </>
  );
};

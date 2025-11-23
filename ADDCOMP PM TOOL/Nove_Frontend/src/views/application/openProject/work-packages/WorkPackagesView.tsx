import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  LinearProgress,
  Avatar,
  Typography,
  Stack,
  Container,
} from '@mui/material';
import {
  Add as AddIcon,
  FilterAltOff as FilterAltOffIcon,
  Assignment as WorkPackagesIcon,
} from '@mui/icons-material';
import { openProjectService, WorkPackage } from 'src/services/openProjectService';
import { CustomTextField, ControlledCustomSelect } from 'src/mui-components/formsComponents';
import { useNavigate } from 'react-router-dom';
import { main_app_routes } from 'src/routes/paths';
import { UsersAutoSearchByRole } from 'src/views/application/management/user-profiles';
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
import { CustomBreadcrumbs } from 'src/mui-components/BreadCrumbs/CustomBreadcrumb';

const getRandomColors = (name: string) =>
  `hsl(${((name?.charCodeAt(0) || 0) * 137.5) % 360}, 70%, 50%)`;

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

export const WorkPackagesView: React.FC = () => {
  const navigate = useNavigate();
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
      uniqueKey: TABLE_CACHING_KEYS.GLOBAL_WORK_PACKAGES,
    },
    otherCustomStateProperties: {
      type_id: '',
      status_id: '',
      priority_id: '',
      assigned_to_uuid: '',
      assigned_to_name: '',
      subject: '',
      project_uuid: '',
    },
  });

  const { searchState, columnsConfig, pagination, otherCustomStateProperties } = state;
  const debouncedFilters = useDebounceForObject(otherCustomStateProperties, 300);

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    fetchWorkPackages();
  }, [debouncedFilters, pagination]);

  const fetchMetadata = async () => {
    try {
      const [typesResp, statusesResp, prioritiesResp] = await Promise.all([
        openProjectService.getTypes(),
        openProjectService.getStatuses(),
        openProjectService.getPriorities(),
      ]);
      setTypes(typesResp.data || []);
      setStatuses(statusesResp.data || []);
      setPriorities(prioritiesResp.data || []);
    } catch (err: any) {
      console.error('Error fetching metadata:', err);
    }
  };

  const fetchWorkPackages = async () => {
    setLoading(true);
    setError(null);

    try {
      const offset = (pagination.pageNumber - 1) * pagination.rowsInPerPage;

      const params = {
        type_id: otherCustomStateProperties.type_id || undefined,
        status_id: otherCustomStateProperties.status_id || undefined,
        priority_id: otherCustomStateProperties.priority_id || undefined,
        assigned_to_uuid: otherCustomStateProperties.assigned_to_uuid || undefined,
        project_uuid: otherCustomStateProperties.project_uuid || undefined,
        search: otherCustomStateProperties.subject || undefined,
        limit: pagination.rowsInPerPage,
        offset,
        sort_by: 'id',
        sort_order: 'desc' as const,
      };

      const response = await openProjectService.getAllWorkPackages(params);

      setWorkPackages(response.data || []);
      setTotalCount(response.total || 0);
    } catch (err: any) {
      console.error('Error fetching work packages:', err);
      setError(err.message || 'Failed to fetch work packages');
    } finally {
      setLoading(false);
    }
  };

  const handleRowClick = (row: WorkPackage) => {
    if (!row.project_uuid) {
      console.error('[WorkPackagesView] Project UUID is missing!');
      return;
    }
    const targetRoute = main_app_routes.app.openProjects.projectDetail.workPackageDetail(
      row.project_uuid,
      row.id.toString()
    );
    navigate(targetRoute);
  };

  const handleClearFilters = () => {
    resetState();
    setOtherCustomStateProperties({
      type_id: '',
      status_id: '',
      priority_id: '',
      assigned_to_uuid: '',
      assigned_to_name: '',
      subject: '',
      project_uuid: '',
    });
  };

  const masterColumns: IDataTableV2MasterColumn<WorkPackage>[] = [
    {
      key: 'actions',
      headerName: 'Actions',
      fieldName: '',
      width: '140px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => {
        if (!row.project_uuid) {
          console.error('[WorkPackagesView] Project UUID is missing!');
          return null;
        }

        return (
          <StandardTableActions
            more={{
              menuItems: [
                {
                  icon: 'mdi:fullscreen',
                  label: 'Open fullscreen view',
                  onClick: () => {
                    const targetRoute = main_app_routes.app.openProjects.projectDetail.workPackageDetail(
                      row.project_uuid!,
                      row.id.toString()
                    );
                    navigate(targetRoute);
                  },
                },
                {
                  icon: 'mdi:link-variant',
                  label: 'Copy link to clipboard',
                  onClick: () => {
                    const url = `${window.location.origin}${main_app_routes.app.openProjects.projectDetail.workPackageDetail(
                      row.project_uuid!,
                      row.id.toString()
                    )}`;
                    navigator.clipboard.writeText(url);
                  },
                },
              ],
            }}
          />
        );
      },
    },
    {
      key: 'id',
      headerName: 'ID',
      fieldName: 'id',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) => `#${row.id}`,
    },
    {
      key: 'project_name',
      headerName: 'Project',
      fieldName: 'project_name',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <Chip
          label={row.project_name || row.project_identifier || '-'}
          variant="outlined"
          size="small"
          sx={{ fontWeight: 500 }}
        />
      ),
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
                  borderRadius: 1,
                  backgroundColor: (theme) => varAlpha(theme.palette.primary.mainChannel, 0.16),
                }}
              />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ minWidth: '40px' }}>
              {progress}%
            </Typography>
          </Box>
        );
      },
    },
    {
      key: 'due_date',
      headerName: 'Due Date',
      fieldName: 'due_date',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) =>
        row.due_date ? formatDate(row.due_date, 'MMM DD, YYYY') : '-',
    },
  ];

  const tableProps: IDataTableV2Props<WorkPackage> = {
    isLoading: loading,
    totalRecordsCount: totalCount,
    pagination: {
      ...pagination,
      onPageChange,
      onRowsPerPageChange,
    },
    commandBar: {
      customCommandBar: (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ width: '100%', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            <CustomTextField
              placeholder="Search subject..."
              value={otherCustomStateProperties.subject || ''}
              onChange={(e) =>
                setOtherCustomStateProperties({ ...otherCustomStateProperties, subject: e.target.value })
              }
              size="small"
              sx={{ minWidth: 200 }}
            />

            <ControlledCustomSelect
              label="Type"
              value={otherCustomStateProperties.type_id || ''}
              onChange={(e) =>
                setOtherCustomStateProperties({ ...otherCustomStateProperties, type_id: e.target.value })
              }
              options={types.map((t) => ({ value: t.id.toString(), label: t.name }))}
              fullWidth={false}
              sx={{ minWidth: 120 }}
            />

            <ControlledCustomSelect
              label="Status"
              value={otherCustomStateProperties.status_id || ''}
              onChange={(e) =>
                setOtherCustomStateProperties({ ...otherCustomStateProperties, status_id: e.target.value })
              }
              options={statuses.map((s) => ({ value: s.id.toString(), label: s.name }))}
              fullWidth={false}
              sx={{ minWidth: 120 }}
            />

            <ControlledCustomSelect
              label="Priority"
              value={otherCustomStateProperties.priority_id || ''}
              onChange={(e) =>
                setOtherCustomStateProperties({ ...otherCustomStateProperties, priority_id: e.target.value })
              }
              options={priorities.map((p) => ({ value: p.id.toString(), label: p.name }))}
              fullWidth={false}
              sx={{ minWidth: 120 }}
            />

            <UsersAutoSearchByRole
              placeholder="Filter by assignee"
              value={otherCustomStateProperties.assigned_to_name || ''}
              onChange={(e: any, newValue: any) => {
                setOtherCustomStateProperties({
                  ...otherCustomStateProperties,
                  assigned_to_uuid: newValue?.value || '',
                  assigned_to_name: newValue?.label || '',
                });
              }}
              size="small"
              sx={{ minWidth: 200 }}
            />

            {isOtherPropertiesContainsData && (
              <Button
                variant="outlined"
                size="small"
                onClick={handleClearFilters}
                startIcon={<FilterAltOffIcon />}
                sx={{ whiteSpace: 'nowrap' }}
              >
                Clear Filters
              </Button>
            )}
          </Stack>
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
    masterColumns,
  };

  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <CustomBreadcrumbs
          heading="Work Packages"
          links={[
            { name: 'OpenProjects', href: main_app_routes.app.openProjects.root },
            { name: 'Work Packages' },
          ]}
        />

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <WorkPackagesIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Work Packages
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Tasks, bugs, features, and milestones across all projects
            </Typography>
          </Box>
        </Box>

        {error && (
          <Card sx={{ p: 2, bgcolor: 'error.lighter' }}>
            <Typography color="error">{error}</Typography>
          </Card>
        )}

        <Card>
          <DataTableV2 {...tableProps} />
        </Card>
      </Stack>
    </Container>
  );
};

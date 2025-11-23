import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Card,
  Typography,
  Button,
  Chip,
  IconButton,
  Tabs,
  Tab,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  InputAdornment,
  Stack,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Archive as ArchiveIcon,
  Visibility as VisibilityIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import openProjectService, { Project } from 'src/services/openProjectService';
import { generalApiService } from 'src/services/general-api';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { Iconify } from 'src/components/iconify';
import { Label } from 'src/components/label';
import { varAlpha } from 'src/theme/styles';
import { paths } from 'src/routes/paths';
import { ProjectFormDialog } from './ProjectFormDialog';
import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';
import {
  DataTableV2RowRenderType,
  IDataTableV2MasterColumn,
} from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
import { formatDate } from 'src/helpers';
import { useDebounceForObject } from 'src/hooks/use-debounce';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
  { value: 'on_hold', label: 'On Hold' },
];

const SORT_OPTIONS = [
  { value: 'created_desc', label: 'Newest First' },
  { value: 'created_asc', label: 'Oldest First' },
  { value: 'name_asc', label: 'Name (A-Z)' },
  { value: 'name_desc', label: 'Name (Z-A)' },
  { value: 'identifier_asc', label: 'Identifier (A-Z)' },
  { value: 'identifier_desc', label: 'Identifier (Z-A)' },
  { value: 'updated_desc', label: 'Recently Updated' },
  { value: 'updated_asc', label: 'Least Recently Updated' },
];

interface StatusCount {
  status: string;
  count: number;
}

export const ProjectsListView: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [statusCounts, setStatusCounts] = useState<StatusCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const isInitialMount = useRef(true);
  const hasCompletedInitialFetch = useRef(false);

  const {
    state,
    setColumnVisibility,
    onPageChange,
    onRowsPerPageChange,
    setOtherCustomStateProperties,
    resetState,
  } = useTableV2State({
    filtersInitialState: { defaultDateRange: 'allTimes', selectedTab: '0' },
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 50,
      apiFetchRowCount: 50,
      extraFetchFactor: 1,
    },
    cachingFilters: {
      uniqueKey: 'openproject_projects_list',
    },
    otherCustomStateProperties: {
      search: '',
      status: 'all',
      sort_by: 'created_desc',
      my_projects: false,
    },
  });

  const { columnsConfig, pagination, otherCustomStateProperties } = state;

  const debouncedOtherProps = useDebounceForObject(otherCustomStateProperties, 500);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      fetchProjects().then(() => {
        hasCompletedInitialFetch.current = true;
      });
      return;
    }

    if (pagination.pageNumber !== 1) {
      onPageChange(1);
    } else {
      fetchProjects();
    }
  }, [debouncedOtherProps]);

  useEffect(() => {
    if (hasCompletedInitialFetch.current) {
      fetchProjects();
    }
  }, [pagination.pageNumber, pagination.rowsInPerPage]);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch status counts and projects in parallel
      // Pass active filters to getRecordCounts so tab counts match filtered data
      const [countsResponse, projectsResponse] = await Promise.all([
        generalApiService.getRecordCounts({
          table_name: 'op_projects',
          duration_type: 'ALL_TIMES',
          search: debouncedOtherProps.search || undefined,
          // Note: We don't pass status filter because we're grouping BY status for the tabs
          // We don't pass my_projects because it's handled differently (would need backend support)
        }),
        openProjectService.getProjects({
          search: debouncedOtherProps.search || undefined,
          status: debouncedOtherProps.status !== 'all' ? debouncedOtherProps.status : undefined,
          my_projects: debouncedOtherProps.my_projects ? 'true' : undefined,
          sort_by: debouncedOtherProps.sort_by,
          limit: pagination.rowsInPerPage,
          offset: (pagination.pageNumber - 1) * pagination.rowsInPerPage,
        }),
      ]);

      if (countsResponse.success) {
        setStatusCounts(countsResponse.data);
      }

      if (projectsResponse.success) {
        setProjects(projectsResponse.data);
        setTotalRecords(projectsResponse.pagination?.total || projectsResponse.data.length);
      } else {
        setError('Failed to fetch projects');
      }
    } catch (err: any) {
      console.error('Error fetching projects:', err);
      setError(err.response?.data?.error?.message || 'Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = () => {
    setEditingProject(null);
    setFormOpen(true);
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setFormOpen(true);
  };

  const handleViewProject = (project: Project) => {
    navigate(`/openProjects/${project.project_uuid}`);
  };

  const handleArchiveProject = async (project: Project) => {
    if (!window.confirm(`Are you sure you want to archive "${project.name}"?`)) {
      return;
    }

    try {
      await openProjectService.archiveProject(project.project_uuid!);
      fetchProjects();
    } catch (err: any) {
      console.error('Error archiving project:', err);
      setError(err.response?.data?.error?.message || 'Failed to archive project');
    }
  };

  const handleDeleteProject = async (project: Project) => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete "${project.name}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await openProjectService.deleteProject(project.project_uuid!);
      fetchProjects();
    } catch (err: any) {
      console.error('Error deleting project:', err);
      setError(err.response?.data?.error?.message || 'Failed to delete project');
    }
  };

  const handleFormSuccess = () => {
    setFormOpen(false);
    setEditingProject(null);
    fetchProjects();
  };

  const getStatusColor = (status: string): 'success' | 'warning' | 'default' => {
    switch (status) {
      case 'active':
        return 'success';
      case 'on_hold':
        return 'warning';
      default:
        return 'default';
    }
  };

  const projectsTableProps = {
    isPagination: true,
    isDataLoading: loading,
    totalRecords,
    rows: projects,
    onPageChange,
    onRowsPerPageChange,
    paginationList: [10, 25, 50, 100],
    uniqueRowKeyName: 'project_uuid',
    onRowDoubleClick: (row: Project) => handleViewProject(row),

    tableCommandBarProps: {
      leftItems: {
        customPlugins: [],
      },
      afterRefreshItems: {
        customPlugins: [
          {
            key: 'my-projects-toggle',
            onRender: () => (
              <Stack direction="row" spacing={0.5}>
                <Button
                  size="small"
                  variant={!otherCustomStateProperties.my_projects ? 'contained' : 'outlined'}
                  onClick={() => setOtherCustomStateProperties('my_projects', false)}
                >
                  All Projects
                </Button>
                <Button
                  size="small"
                  variant={otherCustomStateProperties.my_projects ? 'contained' : 'outlined'}
                  onClick={() => setOtherCustomStateProperties('my_projects', true)}
                >
                  My Projects
                </Button>
              </Stack>
            ),
          },
          {
            key: 'search',
            onRender: () => (
              <TextField
                placeholder="Search projects..."
                value={otherCustomStateProperties.search}
                onChange={(e) => setOtherCustomStateProperties('search', e.target.value)}
                size="small"
                sx={{ minWidth: 220 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
              />
            ),
          },
          {
            key: 'sort-filter',
            onRender: () => (
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel>Sort By</InputLabel>
                <Select
                  value={otherCustomStateProperties.sort_by}
                  label="Sort By"
                  onChange={(e) => setOtherCustomStateProperties('sort_by', e.target.value)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            ),
          },
        ],
      },
      rightItems: {
        customPlugins: [],
      },
      preDefinedPlugins: {
        columnVisibility: {
          columnVisibility: columnsConfig.columnVisibility,
          onChange: setColumnVisibility,
        },
        refresh: { onClick: fetchProjects },
      },
    },

    masterColumns: [
      {
        key: 'actions',
        headerName: 'Actions',
        fieldName: '',
        isFirstColumnSticky: true,

        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => {
          return (
            <StandardTableActions
              status={'ACTIVE' as any}
              onViewDetails={() => handleViewProject(row)}
              onEditClick={() => handleEditProject(row)}
              onDeleteClick={() => handleDeleteProject(row)}
              otherActions={[
                {
                  icon: ArchiveIcon,
                  onClick: () => handleArchiveProject(row),
                  tooltip: 'Archive Project',
                },
              ]}
            />
          );
        },
      },
      {
        key: 'name',
        headerName: 'Project',
        fieldName: 'name',

        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => {
          return (
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                {row.name}
              </Typography>
              {row.description && (
                <Typography variant="caption" color="text.secondary" noWrap>
                  {row.description.substring(0, 60)}
                  {row.description.length > 60 && '...'}
                </Typography>
              )}
            </Box>
          );
        },
      },
      {
        key: 'identifier',
        headerName: 'Identifier',
        fieldName: 'identifier',

        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => {
          return (
            <Chip
              label={row.identifier || row.name}
              size="small"
              variant={row.identifier ? 'outlined' : 'filled'}
              sx={!row.identifier ? { opacity: 0.6, fontStyle: 'italic' } : {}}
            />
          );
        },
      },
      {
        key: 'status',
        headerName: 'Status',
        fieldName: 'status',

        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => {
          return <Chip label={row.status} size="small" color={getStatusColor(row.status)} />;
        },
      },
      {
        key: 'progress',
        headerName: 'Progress',
        fieldName: 'progress',

        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => {
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box
                sx={{
                  width: 60,
                  height: 6,
                  backgroundColor: 'grey.200',
                  borderRadius: 1,
                  overflow: 'hidden',
                }}
              >
                <Box
                  sx={{
                    width: `${row.progress}%`,
                    height: '100%',
                    backgroundColor: 'primary.main',
                  }}
                />
              </Box>
              <Typography variant="caption">{row.progress}%</Typography>
            </Box>
          );
        },
      },
      {
        key: 'members_count',
        headerName: 'Members',
        fieldName: 'members_count',

        headingAlign: 'center',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => {
          return (
            <Box sx={{ textAlign: 'center' }}>
              <Chip label={row.members_count || 0} size="small" />
            </Box>
          );
        },
      },
      {
        key: 'work_packages_count',
        headerName: 'Work Packages',
        fieldName: 'work_packages_count',

        headingAlign: 'center',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => {
          return (
            <Box sx={{ textAlign: 'center' }}>
              <Chip label={row.work_packages_count || 0} size="small" />
            </Box>
          );
        },
      },
      {
        key: 'created_by_name',
        headerName: 'Created By',
        fieldName: 'created_by_name',

        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => {
          return (
            <Box>
              <Typography variant="body2">{row.created_by_name}</Typography>
              <Typography variant="caption" color="text.secondary">
                {formatDate(row.create_ts)}
              </Typography>
            </Box>
          );
        },
      },
    ] as IDataTableV2MasterColumn[],
  };

  const getTotalCount = () => {
    return statusCounts.reduce((sum, item) => sum + item.count, 0) || totalRecords;
  };

  const getStatusCount = (status: string) => {
    const countItem = statusCounts.find((item) => item.status === status);
    return countItem ? countItem.count : 0;
  };

  return (
    <DashboardContent metaTitle="Projects">
      <CustomBreadcrumbs
        heading="Projects"
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'OpenProject', href: '/openproject' },
          { name: 'Projects' },
        ]}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={handleCreateProject}
          >
            New Project
          </Button>
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      {error && (
        <Box sx={{ mb: 2, p: 2, bgcolor: 'error.lighter', borderRadius: 1 }}>
          <Typography color="error">{error}</Typography>
        </Box>
      )}

      <Card>
        <Tabs
          value={
            otherCustomStateProperties.status === 'all' ? 'all' : otherCustomStateProperties.status
          }
          onChange={(event, newValue) => {
            setOtherCustomStateProperties('status', newValue);
          }}
          sx={{
            px: 2.5,
            boxShadow: (theme) =>
              `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
          }}
        >
          <Tab
            key="all"
            iconPosition="end"
            value="all"
            label="All"
            icon={
              <Label
                variant={otherCustomStateProperties.status === 'all' ? 'filled' : 'soft'}
                color="default"
              >
                {getTotalCount()}
              </Label>
            }
          />
          {STATUS_OPTIONS.filter((opt) => opt.value !== 'all').map((status) => {
            const count = getStatusCount(status.value);

            return (
              <Tab
                key={status.value}
                iconPosition="end"
                value={status.value}
                label={status.label}
                icon={
                  <Label
                    variant={otherCustomStateProperties.status === status.value ? 'filled' : 'soft'}
                    color={
                      (status.value === 'active' && 'success') ||
                      (status.value === 'on_hold' && 'warning') ||
                      'default'
                    }
                  >
                    {count}
                  </Label>
                }
              />
            );
          })}
        </Tabs>

        <DataTableV2 {...projectsTableProps} />
      </Card>

      <ProjectFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSuccess={handleFormSuccess}
        project={editingProject}
      />
    </DashboardContent>
  );
};

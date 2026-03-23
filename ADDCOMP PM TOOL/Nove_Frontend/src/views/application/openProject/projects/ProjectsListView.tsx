import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  Share as ShareIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import openProjectService, { Project } from 'src/services/openProjectService';
import axiosInstance from 'src/utils/axios';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { Iconify } from 'src/components/iconify';
import { Label } from 'src/components/label';
import { varAlpha } from 'src/theme/styles';
import { paths } from 'src/routes/paths';
import { ProjectFormDialog } from './ProjectFormDialog';
import { DeleteProjectConfirmation } from './components/DeleteProjectConfirmation';
import { ShareResourceDialog } from 'src/components/client-portal';
import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';
import {
  DataTableV2RowRenderType,
  IDataTableV2MasterColumn,
} from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
import { formatDate } from 'src/helpers';
import { useDebounceForObject } from 'src/hooks/use-debounce';
import { ProjectStatusPopover } from 'src/mui-components/ActiveInActiveStatus';
import { ViewSwitcher, FilterValues, ImportExportButton } from 'src/components/openproject';
import { HierarchySearchFilters } from 'src/components/openproject/HierarchySearchFilters';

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

type ViewType = 'all' | 'active' | 'my' | 'favourite' | 'archived';

interface ProjectsListViewProps {
  viewType?: ViewType;
}

const VIEW_CONFIG: Record<ViewType, { title: string; breadcrumb: string; statusFilter?: string; myProjects?: boolean; favourites?: boolean }> = {
  all: { title: 'Projects', breadcrumb: 'Projects' },
  active: { title: 'Active Projects', breadcrumb: 'Active Projects', statusFilter: 'active' },
  my: { title: 'My Projects', breadcrumb: 'My Projects', myProjects: true },
  favourite: { title: 'Favourite Projects', breadcrumb: 'Favourite Projects', favourites: true },
  archived: { title: 'Archived Projects', breadcrumb: 'Archived Projects', statusFilter: 'archived' },
};

export const ProjectsListView: React.FC<ProjectsListViewProps> = ({ viewType = 'all' }) => {
  const config = VIEW_CONFIG[viewType];
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [statusCounts, setStatusCounts] = useState<StatusCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [togglingFavourite, setTogglingFavourite] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareProject, setShareProject] = useState<Project | null>(null);
  
  const [selectedSearchProject, setSelectedSearchProject] = useState<Project | null>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [advancedFilters, setAdvancedFilters] = useState<{
    status?: string[];
    priority?: string[];
    owner?: string[];
    collaborator?: string[];
    dateRange?: { startDate?: string; endDate?: string };
    showAdvanced?: boolean;
  }>({ status: [], priority: [], owner: [], collaborator: [], dateRange: {} });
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

  // Fetch all users for owner/collaborator filter dropdowns
  useEffect(() => {
    axiosInstance.get('/api/v1/user/get-user').then((res) => {
      setAllUsers(res.data?.data || res.data || []);
    }).catch(() => {});
  }, []);

  // When user selects a project from the autocomplete → use its name as text search
  useEffect(() => {
    if (selectedSearchProject) {
      setOtherCustomStateProperties('search', selectedSearchProject.name);
    } else if (!selectedSearchProject && otherCustomStateProperties.search) {
      setOtherCustomStateProperties('search', '');
    }
  }, [selectedSearchProject]);

  // Client-side post-fetch filtering for fields not yet supported by backend
  // (priority, owner, collaborator, dateRange). Applied on top of server results.
  const filteredProjects = useMemo(() => {
    let result = projects;

    if (advancedFilters.owner && advancedFilters.owner.length > 0) {
      result = result.filter((p) => {
        const ownerUuid = p.assigned_to_uuid || '';
        const ownerName = (p as any).assigned_to_name?.toLowerCase() || '';
        return advancedFilters.owner!.some(
          (o) => ownerUuid === o || ownerName.includes(o.toLowerCase())
        );
      });
    }

    if (advancedFilters.collaborator && advancedFilters.collaborator.length > 0) {
      result = result.filter((p) => {
        const members: any[] = (p as any).members_preview || [];
        return members.some(
          (m) =>
            advancedFilters.collaborator!.includes(m.user_uuid) ||
            advancedFilters.collaborator!.some((c) =>
              m.full_name?.toLowerCase().includes(c.toLowerCase())
            )
        );
      });
    }

    if (advancedFilters.dateRange?.startDate || advancedFilters.dateRange?.endDate) {
      const filterStart = advancedFilters.dateRange.startDate
        ? new Date(advancedFilters.dateRange.startDate)
        : null;
      const filterEnd = advancedFilters.dateRange.endDate
        ? new Date(advancedFilters.dateRange.endDate)
        : null;
      result = result.filter((p) => {
        const pStart = p.start_date ? new Date(p.start_date) : null;
        const pEnd = p.due_date ? new Date(p.due_date) : null;
        if (filterStart && filterEnd) {
          if (pStart && pEnd) return pStart <= filterEnd && pEnd >= filterStart;
          if (pStart) return pStart >= filterStart && pStart <= filterEnd;
          if (pEnd) return pEnd >= filterStart && pEnd <= filterEnd;
          return false;
        }
        if (filterStart) return (pStart && pStart >= filterStart) || (pEnd && pEnd >= filterStart) || false;
        if (filterEnd) return (pEnd && pEnd <= filterEnd) || (pStart && pStart <= filterEnd) || false;
        return true;
      });
    }

    return result;
  }, [projects, advancedFilters]);

  // Re-fetch when viewType changes (navigating between All/Active/My/Favourite/Archived)
  useEffect(() => {
    console.log(`📁 [ProjectsListView] viewType changed to: ${viewType}, config:`, config);
    // Reset to page 1 and fetch with new filters
    if (pagination.pageNumber !== 1) {
      onPageChange(1);
    }
    fetchProjects().then(() => {
      hasCompletedInitialFetch.current = true;
    });
  }, [viewType]);

  useEffect(() => {
    if (!hasCompletedInitialFetch.current) {
      return; // Skip until initial fetch is complete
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

      // Determine filters based on viewType
      const viewStatusFilter = config.statusFilter;
      const viewMyProjects = config.myProjects;
      const viewFavourites = config.favourites;
      
      // For status: use viewType's fixed status OR the tab-selected status
      // If viewType enforces a status (active/archived), use that
      // Otherwise, use the tab selection from state
      let effectiveStatus: string | undefined;
      if (viewStatusFilter) {
        // viewType enforces a specific status
        effectiveStatus = viewStatusFilter;
      } else if (debouncedOtherProps.status !== 'all') {
        // User selected a status from tabs
        effectiveStatus = debouncedOtherProps.status;
      }
      
      // For my_projects: use viewType's setting OR the toggle button state
      const effectiveMyProjects = viewMyProjects || debouncedOtherProps.my_projects;

      const requestParams = {
        search: debouncedOtherProps.search || undefined,
        status: effectiveStatus,
        my_projects: effectiveMyProjects ? 'true' : undefined,
        favourite: viewFavourites ? 'true' : undefined,
        sort_by: debouncedOtherProps.sort_by,
        limit: pagination.rowsInPerPage,
        offset: (pagination.pageNumber - 1) * pagination.rowsInPerPage,
      };
      
      console.log(`📁 [ProjectsListView] Fetching projects with params:`, requestParams);

      // Fetch projects and status counts in parallel
      const projectsPromise = openProjectService.getProjects(requestParams);

      // Use the dedicated status-counts endpoint so counts respect search + my_projects filters
      const countsPromise = viewType === 'all'
        ? openProjectService.getStatusCounts({
            search: debouncedOtherProps.search || undefined,
            my_projects: effectiveMyProjects ? 'true' : undefined,
          })
        : Promise.resolve({ success: true, data: [] });
      
      const [projectsResponse, countsResponse] = await Promise.all([
        projectsPromise,
        countsPromise,
      ]);

      if (viewType === 'all' && countsResponse.success) {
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

  const handleToggleFavourite = async (project: Project) => {
    if (togglingFavourite) return; // Prevent double-click
    
    const projectUuid = project.project_uuid!;
    setTogglingFavourite(projectUuid);
    
    // Optimistic update
    setProjects(prev => prev.map(p => 
      p.project_uuid === projectUuid 
        ? { ...p, is_favourite: !p.is_favourite } 
        : p
    ));
    
    try {
      if (project.is_favourite) {
        await openProjectService.removeProjectFromFavourites(projectUuid);
      } else {
        await openProjectService.addProjectToFavourites(projectUuid);
      }
      // Refresh data to ensure consistency
      fetchProjects();
    } catch (err: any) {
      console.error('Error toggling favourite:', err);
      // Revert optimistic update on error
      setProjects(prev => prev.map(p => 
        p.project_uuid === projectUuid 
          ? { ...p, is_favourite: project.is_favourite } 
          : p
      ));
      setError(err.response?.data?.error?.message || 'Failed to update favourite');
    } finally {
      setTogglingFavourite(null);
    }
  };

  const handleDeleteProject = (project: Project) => {
    setDeletingProject(project);
    setDeleteDialogOpen(true);
  };
  
  const handleShareProject = (project: Project) => {
    setShareProject(project);
    setShareDialogOpen(true);
  };

  const handleCloseDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setDeletingProject(null);
  };

  const handleDeleteSuccess = () => {
    fetchProjects();
  };

  const handleFormSuccess = () => {
    setFormOpen(false);
    setEditingProject(null);
    fetchProjects();
  };

  // Determine if status tabs should be shown (only for 'all' view - not for filtered views)
  const showStatusTabs = viewType === 'all';
  
  // Determine if my projects toggle should be shown (only for 'all' view)
  const showMyProjectsToggle = viewType === 'all';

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
    rows: filteredProjects,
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
          ...(showMyProjectsToggle ? [{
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
          }] : []),
        ],
      },
      rightItems: {
        customPlugins: [],
      },
      preDefinedPlugins: {},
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
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 0.25 }}>
              <StandardTableActions
                status={'ACTIVE' as any}
                onViewDetails={() => handleViewProject(row)}
                onEditClick={() => handleEditProject(row)}
                onDeleteClick={() => handleDeleteProject(row)}
                otherActions={[
                  {
                    icon: ShareIcon,
                    onClick: () => handleShareProject(row),
                    tooltip: 'Share with Client',
                  },
                  {
                    icon: ArchiveIcon,
                    onClick: () => handleArchiveProject(row),
                    tooltip: 'Archive Project',
                  },
                ]}
              />
            </Box>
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
              <Typography
                variant="subtitle2"
                sx={{
                  fontWeight: 600,
                  cursor: 'pointer',
                  '&:hover': {
                    color: 'primary.main',
                    textDecoration: 'underline',
                  },
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/openProjects/${row.project_uuid}`);
                }}
              >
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
        key: 'status',
        headerName: 'Status',
        fieldName: 'status',

        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => {
          return (
            <ProjectStatusPopover
              status={row.status || 'active'}
              projectUuid={row.project_uuid!}
              size="medium"
              onSuccess={fetchProjects}
            />
          );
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
        key: 'start_date',
        headerName: 'Start Date',
        fieldName: 'start_date',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => (
          <Typography variant="body2">{row.start_date ? formatDate(row.start_date) : '—'}</Typography>
        ),
      },
      {
        key: 'due_date',
        headerName: 'End Date',
        fieldName: 'due_date',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => (
          <Typography variant="body2">{row.due_date ? formatDate(row.due_date) : '—'}</Typography>
        ),
      },
      {
        key: 'project_manager_name',
        headerName: 'Project Manager',
        fieldName: 'project_manager_name',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => (
          <Typography variant="body2">{row.project_manager_name || '—'}</Typography>
        ),
      },
      {
        key: 'description',
        headerName: 'Description',
        fieldName: 'description',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => (
          <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 200 }}>
            {row.description ? (row.description.length > 80 ? row.description.substring(0, 80) + '…' : row.description) : '—'}
          </Typography>
        ),
      },
      {
        key: 'created_by_name',
        headerName: 'Created By',
        fieldName: 'created_by_name',

        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: Project) => {
          return (
            <Box>
              <Typography variant="body2">{row.created_by_name || '—'}</Typography>
              <Typography variant="caption" color="text.secondary">
                {formatDate(row.create_ts || '')}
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
    <DashboardContent metaTitle={config.title}>
      <CustomBreadcrumbs
        heading={config.title}
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'OpenProject', href: '/openproject' },
          { name: config.breadcrumb },
        ]}
        action={
          <Stack direction="row" spacing={1} alignItems="center">
            <ViewSwitcher currentView="list" />
            <ImportExportButton onImportSuccess={fetchProjects} />
            <Button
              variant="contained"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={handleCreateProject}
            >
              New Project
            </Button>
          </Stack>
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      {error && (
        <Box sx={{ mb: 2, p: 2, bgcolor: 'error.lighter', borderRadius: 1 }}>
          <Typography color="error">{error}</Typography>
        </Box>
      )}

      <HierarchySearchFilters
        selectedProject={selectedSearchProject}
        setSelectedProject={(project) => {
          setSelectedSearchProject(project);
        }}
        selectedWorkPackage={null}
        setSelectedWorkPackage={() => {}}
        selectedTask={null}
        setSelectedTask={() => {}}
        selectedSubTask={null}
        setSelectedSubTask={() => {}}
        filterValues={advancedFilters}
        setFilterValues={(values) => {
          setAdvancedFilters(values);
          // Status is the only filter here supported by the backend API — sync it
          if (values.status && values.status.length > 0) {
            const mapped = values.status[0].toLowerCase().replace(/ /g, '_');
            setOtherCustomStateProperties('status', mapped);
          } else if (advancedFilters.status && advancedFilters.status.length > 0) {
            // User cleared status → reset to all
            setOtherCustomStateProperties('status', 'all');
          }
        }}
        onRefresh={fetchProjects}
        loading={loading}
        showProjectSearch={true}
        showWorkPackageSearch={false}
        showTaskSearch={false}
        showSubTaskSearch={false}
        statusOptions={['Active', 'Archived', 'On Hold']}
        allUsers={allUsers}
        compact
      />

      <Card>
        {showStatusTabs && (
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
        )}

        <DataTableV2 {...projectsTableProps} />
      </Card>

      <ProjectFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSuccess={handleFormSuccess}
        project={editingProject}
      />

      <DeleteProjectConfirmation
        open={deleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        project={deletingProject}
        onSuccess={handleDeleteSuccess}
      />
      
      {/* Share Resource Dialog */}
      <ShareResourceDialog
        open={shareDialogOpen}
        onClose={() => {
          setShareDialogOpen(false);
          setShareProject(null);
        }}
        resourceType="project"
        resourceUuid={shareProject?.project_uuid || ''}
        resourceName={shareProject?.name || ''}
      />
    </DashboardContent>
  );
};

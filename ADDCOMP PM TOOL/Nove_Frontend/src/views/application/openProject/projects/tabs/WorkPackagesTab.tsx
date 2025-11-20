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
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Collapse,
  Divider,
  TextField,
} from '@mui/material';
import {
  Add as AddIcon,
  MoreVert as MoreVertIcon,
  Close as CloseIcon,
  FilterAltOff as FilterAltOffIcon,
  Search as SearchIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  FilterList as FilterListIcon,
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
import { useAuthContext as useAuth } from 'src/auth/hooks';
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
  const { user } = useAuth();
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

  // Sidebar filter state
  const [activeFilter, setActiveFilter] = useState<string>('all-open');
  const [defaultSectionOpen, setDefaultSectionOpen] = useState(true);
  const [clientSideStatusFilter, setClientSideStatusFilter] = useState<string[]>(['Closed', 'Rejected']);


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

  // Client-side filtering for work packages (e.g., exclude Closed/Rejected for "All open")
  const filteredWorkPackages = useMemo(() => {
    if (clientSideStatusFilter.length === 0) {
      return workPackages;
    }
    return workPackages.filter(wp => !clientSideStatusFilter.includes(wp.status_name || ''));
  }, [workPackages, clientSideStatusFilter]);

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

  const handleFilterClick = (filterKey: string) => {
    setActiveFilter(filterKey);
    
    // Apply filter logic based on the selected filter
    switch (filterKey) {
      case 'all':
        // Show all work packages including closed/rejected
        resetState();
        setClientSideStatusFilter([]);
        break;
      case 'all-open':
        // Show only open work packages (exclude Closed/Rejected via client-side filter)
        resetState();
        setClientSideStatusFilter(['Closed', 'Rejected']);
        break;
      case 'latest-activity':
        // Sort by latest update - need to modify fetch
        resetState();
        // TODO: Add sort_by parameter to state
        break;
      case 'recently-created':
        // Sort by creation date - need to modify fetch
        resetState();
        // TODO: Add sort_by parameter to state
        break;
      case 'overdue':
        // Filter overdue items - TODO: backend support needed
        resetState();
        break;
      case 'created-by-me':
        // Filter by current user as creator - TODO: backend support needed
        resetState();
        // TODO: Add created_by_uuid filter when backend supports it
        break;
      case 'assigned-to-me':
        // Filter by current user as assignee
        resetState();
        if (user?.user_uuid) {
          const fullName = `${user.first_name} ${user.last_name || ''}`.trim();
          handleOtherProperties('assigned_to_uuid')(user.user_uuid);
          handleOtherProperties('assigned_to_name')(fullName);
        }
        break;
      case 'summary':
        // Show summary view - TODO: different view mode
        resetState();
        break;
      case 'shared-with-users':
        // Filter shared work packages - TODO: backend support needed
        resetState();
        break;
      case 'shared-with-me':
        // Filter work packages shared with current user - TODO: backend support needed
        resetState();
        break;
      default:
        resetState();
        break;
    }
  };


  const renderFilterSidebar = () => (
    <Box
      sx={{
        width: 280,
        borderRight: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        height: '100%',
        overflow: 'auto',
        flexShrink: 0,
      }}
    >
      {/* Search Box */}
      <Box sx={{ p: 2, pb: 1 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search by name"
          value={otherCustomStateProperties['subject'] || ''}
          onChange={(e) => handleOtherProperties('subject')(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '8px',
            },
          }}
        />
      </Box>

      {/* Default Section */}
      <Box>
        <ListItemButton
          onClick={() => setDefaultSectionOpen(!defaultSectionOpen)}
          sx={{
            px: 2,
            py: 1,
            '&:hover': {
              bgcolor: 'action.hover',
            },
          }}
        >
          <ListItemText
            primary="Default"
            primaryTypographyProps={{
              fontWeight: 600,
              fontSize: '0.875rem',
            }}
          />
          {defaultSectionOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        </ListItemButton>

        <Collapse in={defaultSectionOpen} timeout="auto">
          <List component="div" disablePadding>
            <ListItemButton
              selected={activeFilter === 'all-open'}
              onClick={() => handleFilterClick('all-open')}
              sx={{
                pl: 2,
                py: 1,
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  borderLeft: '3px solid',
                  borderLeftColor: 'primary.main',
                },
              }}
            >
              <ListItemText
                primary="All open"
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                }}
              />
            </ListItemButton>

            <ListItemButton
              selected={activeFilter === 'latest-activity'}
              onClick={() => handleFilterClick('latest-activity')}
              sx={{
                pl: 2,
                py: 1,
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  borderLeft: '3px solid',
                  borderLeftColor: 'primary.main',
                },
              }}
            >
              <ListItemText
                primary="Latest activity"
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                }}
              />
            </ListItemButton>

            <ListItemButton
              selected={activeFilter === 'recently-created'}
              onClick={() => handleFilterClick('recently-created')}
              sx={{
                pl: 2,
                py: 1,
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  borderLeft: '3px solid',
                  borderLeftColor: 'primary.main',
                },
              }}
            >
              <ListItemText
                primary="Recently created"
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                }}
              />
            </ListItemButton>

            <ListItemButton
              selected={activeFilter === 'overdue'}
              onClick={() => handleFilterClick('overdue')}
              sx={{
                pl: 2,
                py: 1,
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  borderLeft: '3px solid',
                  borderLeftColor: 'primary.main',
                },
              }}
            >
              <ListItemText
                primary="Overdue"
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                }}
              />
            </ListItemButton>

            <ListItemButton
              selected={activeFilter === 'summary'}
              onClick={() => handleFilterClick('summary')}
              sx={{
                pl: 2,
                py: 1,
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  borderLeft: '3px solid',
                  borderLeftColor: 'primary.main',
                },
              }}
            >
              <ListItemText
                primary="Summary"
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                }}
              />
            </ListItemButton>

            <ListItemButton
              selected={activeFilter === 'created-by-me'}
              onClick={() => handleFilterClick('created-by-me')}
              sx={{
                pl: 2,
                py: 1,
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  borderLeft: '3px solid',
                  borderLeftColor: 'primary.main',
                },
              }}
            >
              <ListItemText
                primary="Created by me"
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                }}
              />
            </ListItemButton>

            <ListItemButton
              selected={activeFilter === 'assigned-to-me'}
              onClick={() => handleFilterClick('assigned-to-me')}
              sx={{
                pl: 2,
                py: 1,
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  borderLeft: '3px solid',
                  borderLeftColor: 'primary.main',
                },
              }}
            >
              <ListItemText
                primary="Assigned to me"
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                }}
              />
            </ListItemButton>

            <ListItemButton
              selected={activeFilter === 'shared-with-users'}
              onClick={() => handleFilterClick('shared-with-users')}
              sx={{
                pl: 2,
                py: 1,
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  borderLeft: '3px solid',
                  borderLeftColor: 'primary.main',
                },
              }}
            >
              <ListItemText
                primary="Shared with users"
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                }}
              />
            </ListItemButton>

            <ListItemButton
              selected={activeFilter === 'shared-with-me'}
              onClick={() => handleFilterClick('shared-with-me')}
              sx={{
                pl: 2,
                py: 1,
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  borderLeft: '3px solid',
                  borderLeftColor: 'primary.main',
                },
              }}
            >
              <ListItemText
                primary="Shared with me"
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                }}
              />
            </ListItemButton>
          </List>
        </Collapse>
      </Box>
    </Box>
  );

  const workPackagesTableProps: IDataTableV2Props = {
    isPagination: true,
    totalRecords: totalCount, // Use backend count for accurate pagination
    rowsPerPageOptions: pagination.rowsInPerPage,
    isDataLoading: loading,
    tableCommandBarProps: {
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
    rows: filteredWorkPackages,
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
      <Box sx={{ display: 'flex', height: '100%', minHeight: '600px' }}>
        {/* Vertical Filter Sidebar */}
        {renderFilterSidebar()}

        {/* Main Content Area */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ px: 2.5, py: 1, borderBottom: 1, borderColor: 'divider' }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                Work Packages
                <Label color="default">{filteredWorkPackages.length}</Label>
              </Typography>
            </Box>

            <Box sx={{ flex: 1, overflow: 'auto' }}>
              <DataTableV2 {...workPackagesTableProps} />
            </Box>
          </Card>
        </Box>
      </Box>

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

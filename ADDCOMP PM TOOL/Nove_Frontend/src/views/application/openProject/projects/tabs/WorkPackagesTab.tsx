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
  Drawer,
  Divider,
  CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Close as CloseIcon,
  FilterAltOff as FilterAltOffIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { WorkPackageDialog } from '../dialogs/WorkPackageDialog';
import { WorkPackageDetailsContent } from '../../components/WorkPackageDetailsContent';
import { openProjectService, WorkPackage, Project } from 'src/services/openProjectService';
import { generalApiService, RecordCountItem } from 'src/services/general-api';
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

// Type-safe helper to map status colors to DataTableV2TabsVariant
const getTabVariantFromStatusColor = (
  statusName: string
): 'primary' | 'warning' | 'secondary' | 'success' | 'error' | 'grey' | 'default' => {
  const color = STATUS_COLORS[statusName];
  if (!color) return 'default';
  
  // Map MUI chip colors to DataTableV2TabsVariant
  const variantMap: Record<string, 'primary' | 'warning' | 'secondary' | 'success' | 'error' | 'grey' | 'default'> = {
    primary: 'primary',
    warning: 'warning',
    secondary: 'secondary',
    success: 'success',
    error: 'error',
    default: 'default',
  };
  
  return variantMap[color.toLowerCase()] || 'default';
};

interface WorkPackagesTabProps {
  project?: Project;
  isGlobalView?: boolean;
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
  'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'success'
> = {
  New: 'primary',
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
}

export const WorkPackagesTab: React.FC<WorkPackagesTabProps> = ({
  project,
  isGlobalView = false,
}) => {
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
  const [projects, setProjects] = useState<any[]>([]);
  const [statusCounts, setStatusCounts] = useState<RecordCountItem[]>([]);

  const [viewState, setViewState] = useState<WorkPackageViewState>({
    selectedId: null,
    viewMode: 'none',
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
    setSelectedTab,
    setTableTabs,
  } = useTableV2State({
    filtersInitialState: { selectedTab: 'all' },
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 25,
      apiFetchRowCount: 26,
      extraFetchFactor: 1,
    },
    // Removed cachingFilters - it was preventing selectedTab from updating
    // TaskActivitiesTableView doesn't use caching and tabs work there
    otherCustomStateProperties: {
      type_id: '',
      status_id: '',
      priority_id: '',
      assigned_to_uuid: '',
      assigned_to_name: '',
      subject: '',
      ...(isGlobalView && { project_uuid: '' }),
    },
  });

  const { searchState, columnsConfig, pagination, otherCustomStateProperties, tabs } = state;
  const debouncedFilters = useDebounceForObject(otherCustomStateProperties, 300);
  
  // Debug: Log tabs state on every render
  useEffect(() => {
    console.log('📋 [TABS STATE] Current tabs state:', {
      selectedTab: tabs.selectedTab,
      tabs: tabs.tabs,
      state: state.tabs,
    });
  }, [tabs.selectedTab, tabs.tabs]);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    console.log('🎯 [EFFECT] Dependency changed, triggering fetchWorkPackages:', {
      isGlobalView,
      project_uuid: project?.project_uuid,
      selectedTab: tabs.selectedTab,
      debouncedFilters,
      pagination,
    });
    
    if (isGlobalView || project?.project_uuid) {
      fetchWorkPackages();
    }
  }, [isGlobalView, project?.project_uuid, debouncedFilters, pagination, tabs.selectedTab]);

  // Re-fetch counts when ANY filter changes (to keep counts in sync with filtered data)
  useEffect(() => {
    if (statuses.length > 0 && (isGlobalView || project?.project_uuid)) {
      fetchStatusCounts();
    }
  }, [
    isGlobalView,
    project?.project_uuid,
    debouncedFilters.project_uuid,
    debouncedFilters.subject,
    debouncedFilters.type_id,
    debouncedFilters.priority_id,
    debouncedFilters.assigned_to_uuid,
    statuses.length,
  ]);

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

  // Initialize tabs when statuses are loaded and update counts when statusCounts change
  useEffect(() => {
    if (statuses.length > 0) {
      // Calculate total count for "All" tab
      const totalCount = statusCounts.reduce((sum, item) => sum + item.count, 0);
      
      console.log('📊 [TABS INIT] Status counts from API:', statusCounts);
      console.log('📊 [TABS INIT] Available statuses:', statuses);
      
      const tabsData = [
        { label: 'All', value: 'all', count: totalCount, variant: 'default' as const },
        ...statuses.map((status) => {
          // Find the count for this status NAME from statusCounts (backend now returns names)
          const countItem = statusCounts.find(item => item.status === status.name);
          console.log(`📊 [TABS INIT] Matching status "${status.name}":`, {
            found: !!countItem,
            count: countItem?.count || 0,
          });
          return {
            label: status.name,
            value: status.id.toString(),
            count: countItem ? countItem.count : 0,
            variant: getTabVariantFromStatusColor(status.name),
          };
        }),
      ];
      
      console.log('✅ [TABS INIT] Final tabs data:', tabsData);
      setTableTabs(tabsData);
    }
  }, [statuses, statusCounts]);

  // Fetch status counts (filtered by ALL active filters to match table data)
  // NOTE: We DON'T pass status_id here because we're fetching counts BY status for the tabs
  // All other filters (type, priority, assignee, search, project) are passed to scope the counts
  const fetchStatusCounts = async () => {
    try {
      const response = await generalApiService.getRecordCounts({
        table_name: 'op_work_packages',
        duration_type: 'ALL_TIMES',
        // In project view, filter by current project. In global view, use filter if set
        project_uuid: isGlobalView 
          ? (debouncedFilters.project_uuid || undefined)
          : (project?.project_uuid || undefined),
        // Include ALL active filters EXCEPT status_id (we're grouping by status)
        search: debouncedFilters.subject || undefined,
        type_id: debouncedFilters.type_id ? parseInt(debouncedFilters.type_id) : undefined,
        priority_id: debouncedFilters.priority_id ? parseInt(debouncedFilters.priority_id) : undefined,
        assigned_to_uuid: debouncedFilters.assigned_to_uuid || undefined,
      });
      if (response.success) {
        setStatusCounts(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch status counts:', error);
    }
  };

  const fetchMetadata = async () => {
    try {
      const promises = [
        openProjectService.getTypes(),
        openProjectService.getStatuses(),
        openProjectService.getPriorities(),
      ];

      if (isGlobalView) {
        promises.push(openProjectService.getProjects({ limit: 1000 }));
      }

      const results = await Promise.all(promises);
      const [typesRes, statusesRes, prioritiesRes, projectsRes] = results;

      if (typesRes.success) setTypes(typesRes.data);
      if (statusesRes.success) setStatuses(statusesRes.data);
      if (prioritiesRes.success) setPriorities(prioritiesRes.data);
      if (isGlobalView && projectsRes?.success) setProjects(projectsRes.data || []);
    } catch (err: any) {
      console.error('Error fetching metadata:', err);
      setError('Failed to load metadata');
    }
  };

  const fetchWorkPackages = async () => {
    console.log('🔄 [FETCH] fetchWorkPackages called with:', {
      selectedTab: tabs.selectedTab,
      debouncedFilters,
      isGlobalView,
    });
    
    setLoading(true);
    setError(null);
    try {
      // Determine status_id from either the selected tab or the filter dropdown
      let effectiveStatusId = debouncedFilters.status_id
        ? parseInt(debouncedFilters.status_id)
        : undefined;

      // If a specific status tab is selected (not 'all'), use it as the status filter
      if (tabs.selectedTab && tabs.selectedTab !== 'all' && !debouncedFilters.status_id) {
        effectiveStatusId = parseInt(tabs.selectedTab);
        console.log('📌 [FETCH] Using tab-based status filter:', {
          selectedTab: tabs.selectedTab,
          effectiveStatusId,
        });
      } else if (effectiveStatusId) {
        console.log('📌 [FETCH] Using dropdown status filter:', effectiveStatusId);
      } else {
        console.log('📌 [FETCH] No status filter (showing all)');
      }

      const params = {
        search: debouncedFilters.subject || undefined,
        type_id: debouncedFilters.type_id ? parseInt(debouncedFilters.type_id) : undefined,
        status_id: effectiveStatusId,
        priority_id: debouncedFilters.priority_id
          ? parseInt(debouncedFilters.priority_id)
          : undefined,
        assigned_to_uuid: debouncedFilters.assigned_to_uuid || undefined,
        limit: pagination.rowsInPerPage,
        offset: (pagination.pageNumber - 1) * pagination.rowsInPerPage,
        sort_by: 'id',
        sort_order: 'desc' as const,
        ...(isGlobalView && { project_uuid: debouncedFilters.project_uuid || undefined }),
      };

      const response = isGlobalView
        ? await openProjectService.getAllWorkPackages(params)
        : await openProjectService.getWorkPackages(project!.project_uuid, params);

      if (response.success) {
        console.log('✅ [FETCH] Work packages fetched successfully:', {
          count: response.data?.length || 0,
          total: response.pagination?.total || response.total || 0,
          params,
        });
        setWorkPackages(response.data || []);
        setTotalCount(response.pagination?.total || response.total || 0);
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
      const projectUuid = isGlobalView ? workPackage.project_uuid : project!.project_uuid;
      navigate(
        main_app_routes.app.openProjects.projectDetail.workPackageDetail(
          projectUuid,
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

  const handleCloseDetailsPanel = () => {
    setViewState({
      selectedId: null,
      viewMode: 'none',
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
              label="Search"
              placeholder="Search by subject..."
              value={otherCustomStateProperties.subject}
              onChange={(e) => handleOtherProperties('subject')(e.target.value)}
              size="small"
              sx={{ minWidth: 200 }}
            />

            <ControlledCustomSelect
              label="Type"
              placeholder="Filter by type"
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
              label="Status"
              placeholder="Filter by status"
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
              label="Priority"
              placeholder="Filter by priority"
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
              label="Assignee"
              placeholder="Filter by assignee"
              value={otherCustomStateProperties.assigned_to_name}
              onChange={(value, uuid) => {
                handleOtherProperties('assigned_to_name')(value || '');
                handleOtherProperties('assigned_to_uuid')(uuid || '');
              }}
              sx={{ minWidth: 180 }}
            />

            {isGlobalView && (
              <ControlledCustomSelect
                label="Project"
                placeholder="Filter by project"
                value={otherCustomStateProperties.project_uuid}
                onChange={(e) => handleOtherProperties('project_uuid')(e.target.value)}
                size="small"
                sx={{ minWidth: 200 }}
                options={[
                  { label: 'All Projects', value: '' },
                  ...projects.map((p) => ({ label: p.name, value: p.project_uuid })),
                ]}
              />
            )}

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

          {!isGlobalView && (
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreateClick}>
                Create Work Package
              </Button>
            </Box>
          )}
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
    tableTabProps: {
      selectedTab: tabs.selectedTab,
      tabs: tabs.tabs,
      onTabChange: (newSelectedTab) => {
        console.log('🔵 [TAB CLICK] Tab clicked!', {
          newSelectedTab,
          currentTab: tabs.selectedTab,
          availableTabs: tabs.tabs,
          fullTabsObject: tabs,
          fullState: state,
        });
        setSelectedTab(newSelectedTab);
        console.log('✅ [TAB CLICK] setSelectedTab called with:', newSelectedTab);
        
        // Check state immediately after (might not show update due to async)
        setTimeout(() => {
          console.log('⏱️ [TAB CLICK] State after 100ms:', {
            tabsSelectedTab: tabs.selectedTab,
            stateTabsSelectedTab: state.tabs?.selectedTab,
            otherCustomStateSelectedTab: state.otherCustomStateProperties?.selectedTab,
          });
        }, 100);
        
        // Reset to page 1 when changing tabs
        onPageChange(1);
      },
    },
    rows: workPackages,
    onRowClick: handleRowClick,
    masterColumns: [
      {
        key: 'actions',
        headerName: 'Actions',
        fieldName: '',
        width: '140px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: WorkPackage) => {
          return (
            <StandardTableActions
              onEditClick={
                isGlobalView
                  ? undefined
                  : () => {
                      setSelectedWorkPackage(row);
                      setDialogOpen(true);
                    }
              }
              more={{
                menuItems: [
                  {
                    icon: 'mdi:eye-outline',
                    label: 'Open details view',
                    onClick: () => {
                      console.log('👁️ [DETAILS VIEW] Opening split view for work package:', {
                        wpId: row.id,
                        subject: row.subject,
                        currentViewState: viewState,
                      });

                      setViewState({
                        selectedId: row.id,
                        viewMode: 'split',
                      });

                      console.log('✅ [DETAILS VIEW] View state updated');
                    },
                  },
                  {
                    icon: 'mdi:fullscreen',
                    label: 'Open fullscreen view',
                    onClick: () => {
                      const projectUuid = project?.project_uuid;
                      const wpId = row.id.toString();
                      console.log('🚀 [FULLSCREEN] Attempting navigation:', {
                        projectUuid,
                        wpId,
                        hasProjectUuid: !!projectUuid,
                      });

                      if (!projectUuid) {
                        console.error('❌ [FULLSCREEN] Missing project UUID!');
                        alert('Cannot navigate: Project UUID is missing');
                        return;
                      }

                      const targetRoute =
                        main_app_routes.app.openProjects.projectDetail.workPackageDetail(
                          projectUuid,
                          wpId
                        );

                      console.log('🎯 [FULLSCREEN] Generated route:', targetRoute);
                      console.log('🧭 [FULLSCREEN] Navigating to:', targetRoute);

                      navigate(targetRoute);
                    },
                  },
                  {
                    icon: 'mdi:link-variant',
                    label: 'Copy link to clipboard',
                    onClick: () => {
                      const projectUuid = isGlobalView ? row.project_uuid : project?.project_uuid;
                      if (!projectUuid) {
                        alert('Cannot copy link: Project UUID is missing');
                        return;
                      }
                      const url = `${window.location.origin}${main_app_routes.app.openProjects.projectDetail.workPackageDetail(
                        projectUuid,
                        row.id.toString()
                      )}`;
                      navigator.clipboard.writeText(url);
                    },
                  },
                  ...(!isGlobalView
                    ? [
                        {
                          icon: 'mdi:content-copy',
                          label: 'Duplicate',
                          onClick: async () => {
                            try {
                              await openProjectService.createWorkPackage(project!.project_uuid, {
                                subject: `${row.subject} (Copy)`,
                                description: row.description,
                                type_id: row.type_id,
                                status_id: row.status_id,
                                priority_id: row.priority_id,
                                assigned_to_uuid: row.assigned_to_uuid,
                                start_date: row.start_date,
                                due_date: row.due_date,
                                estimated_hours: row.estimated_hours,
                                done_ratio: 0,
                              });
                              fetchWorkPackages();
                            } catch (err: any) {
                              console.error('Error duplicating work package:', err);
                              alert('Failed to duplicate work package');
                            }
                          },
                        },
                      ]
                    : []),
                ],
              }}
              onDeleteClick={async () => {
                if (window.confirm('Are you sure you want to delete this work package?')) {
                  try {
                    await openProjectService.deleteWorkPackage(row.id);
                    fetchWorkPackages();
                  } catch (err: any) {
                    console.error('Error deleting work package:', err);
                    alert('Failed to delete work package');
                  }
                }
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
      ...(isGlobalView
        ? [
            {
              key: 'project_name',
              headerName: 'Project',
              fieldName: 'project_name',

              renderType: DataTableV2RowRenderType.TEXT,
              onRowCellRender: (value: any, row: WorkPackage) => row.project_name || '-',
            },
          ]
        : []),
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

  if (!isGlobalView && !project?.project_uuid) {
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
        <DataTableV2 {...workPackagesTableProps} />
      </Card>

      {dialogOpen && project && (
        <WorkPackageDialog
          open={dialogOpen}
          workPackage={selectedWorkPackage}
          project={project}
          onClose={handleDialogClose}
        />
      )}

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

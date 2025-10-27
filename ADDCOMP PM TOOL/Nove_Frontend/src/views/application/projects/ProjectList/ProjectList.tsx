import {
  Avatar,
  Box,
  Button,
  Card,
  IconButton,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
  Grid,
  FormControlLabel,
  InputAdornment,
  MenuItem,
} from '@mui/material';
import React, { useEffect, useState, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { CustomChip } from 'src/mui-components/CustomChip';
import LoadingDialog from 'src/mui-components/Dialogs/LoadingDialog';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
import { CustomSwitch, CustomTextField, CustomSelect } from 'src/mui-components/formsComponents';
import { ILoadState } from 'src/redux/store.enums';
import { useDispatchWrapper } from 'src/hooks';
import { IStoreState } from 'src/redux';
import { DashboardContent } from 'src/layouts/dashboard';
import { Delete, BorderColor as BorderColorIcon } from '@mui/icons-material';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { ButtonWithWriteAccess } from 'src/security/components/ButtonWithWriteAccess';
import { Iconify } from 'src/components/iconify';
import { MODULE_KEYS } from 'src/constants/enums';
import { paths } from 'src/routes/paths';
import { getBothInitials } from 'src/helpers/formatText';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import {
  DataTableV2RowRenderType,
  IDataTableV2Props,
} from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';
import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';
import { TABLE_CACHING_KEYS, PROJECT_STATUS_OPTIONS } from 'src/constants/constants';
import { formatDate } from 'src/helpers';
import { ManageProjects } from './ManageProjects';
import { IProject } from 'src/redux/child-reducers/projects/projects.types';
import {
  fetchProjectsAsync,
  deleteProjectAsync,
  upsertProjectAsync,
} from 'src/redux/child-reducers/projects/projects.actions';
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import { TaskStatusPopover } from 'src/mui-components/ActiveInActiveStatus';
import Close from '@mui/icons-material/Close';
import { UserAutoSearchMultiSelect } from 'src/views/application/management/user-profiles/views/auto-search/UserAutoSearchMultiSelect';
import { getEmployeePhoto } from 'src/utils/get-employee-photo';
import { Label } from 'src/components/label';
import { varAlpha } from 'src/theme/styles';
import { generalApiService, RecordCountItem } from 'src/services/general-api';

const getRandomColors = (name: string) =>
  `hsl(${((name?.charCodeAt(0) || 0) * 137.5) % 360}, 70%, 50%)`;

export const ProjectList: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatchWrapper();

  const { list, totalRecords, loading } = useSelector(
    (storeState: IStoreState) => storeState.projects.projectsList
  );

  const [selectedProject, setSelectedProject] = useState<IProject | null>(null);
  const [openProjectDialog, setOpenProjectDialog] = useState(false);
  const [status, setStatus] = useState<IProject['status'] | '-1'>('-1');
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>({});
  const [statusCounts, setStatusCounts] = useState<RecordCountItem[]>([]);

  const { 
    state, 
    searchState,
    setSearchState, 
    otherCustomStateProperties, 
    setOtherCustomStateProperties, 
    onPageChange, 
    onRowsPerPageChange 
  } = useTableV2State({
    filtersInitialState: { defaultDateRange: 'last90Days', selectedTab: '-1' },
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 100,
      apiFetchRowCount: 101,
      extraFetchFactor: 1,
    },
    cachingFilters: {
      uniqueKey: TABLE_CACHING_KEYS.PROJECT_LIST,
    },
  });

  const { pagination } = state;

  const handleOtherProperties = (key: string) => (value: any) => {
    setOtherCustomStateProperties((prev: any) => ({ ...(prev || {}), [key]: value }));
  };

  const safeOtherProps = otherCustomStateProperties || {};

  // Memoize filter values to prevent unnecessary re-renders
  const projectName = useMemo(() => safeOtherProps['project_name'] || '', [safeOtherProps['project_name']]);
  const projectManagerUuid = useMemo(() => safeOtherProps['project_manager_uuid'] || '', [safeOtherProps['project_manager_uuid']]);

  const fetchStatusCounts = async () => {
    try {
      const response = await generalApiService.getRecordCounts({
        table_name: 'project_fact',
        duration_type: 'ALL_TIMES',
      });
      if (response.success) {
        setStatusCounts(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch project status counts:', error);
    }
  };

  const fetchProjects = () => {
    fetchStatusCounts();
    
    // Extract search value from searchState if present
    const searchFilters = searchState?.filters || [];
    const projectNameFilter = searchFilters.find((f: any) => f.column?.includes('project_name'));
    const searchValue = projectNameFilter?.value || '';
    
    dispatch(
      fetchProjectsAsync({
        pageNo: pagination.pageNumber,
        itemPerPage: pagination.rowsInPerPage,
        search: searchValue || projectName,
        status: status !== '-1' ? status : undefined,
        project_manager_uuid: projectManagerUuid || undefined,
      }) as any
    );
  };

  // Removed duplicate useEffect - see line 616 for the main fetch effect

  const handleCreateProject = () => {
    setSelectedProject(null);
    setOpenProjectDialog(true);
  };

  const handleEditProject = (project: IProject) => {
    setSelectedProject(project);
    setOpenProjectDialog(true);
  };

  const handleDeleteProject = (project: IProject) => {
    if (window.confirm(`Are you sure you want to delete "${project.project_name}"?`)) {
      dispatch(
        deleteProjectAsync({
          project_uuid: project.project_uuid,
          callback: (isSuccess) => {
            if (isSuccess) {
              dispatch(
                showMessage({
                  displayAs: 'snackbar',
                  message: 'Project deleted successfully',
                  type: 'success',
                })
              );
              fetchProjects();
            }
          },
        })
      );
    }
  };

  const handleProjectDialogClose = () => {
    setOpenProjectDialog(false);
    setSelectedProject(null);
  };

  const handleProjectSuccess = () => {
    fetchProjects();
    handleProjectDialogClose();
  };

  const handleProjectStatusUpdate = (project: IProject, newStatus: 'ACTIVE' | 'INACTIVE') => {
    dispatch(
      upsertProjectAsync({
        projectData: { ...project, status: newStatus },
        callback: (isSuccess) => {
          if (isSuccess) {
            dispatch(
              showMessage({
                displayAs: 'snackbar',
                message: 'Project status updated successfully',
                type: 'success',
              })
            );
            fetchProjects();
          }
        },
      })
    );
  };

  const projectsTableProps: IDataTableV2Props = {
    isPagination: true,
    rowsPerPageOptions: pagination.rowsInPerPage,
    tableCommandBarProps: {
      customCommandBar: (
        <>
          <Grid container spacing={2}>
            <Grid item xs={12} md={2}>
              <CustomTextField
                variant="outlined"
                fullWidth
                label="Project Name"
                placeholder="Project Name"
                value={safeOtherProps['project_name'] || ''}
                onChange={(e) => handleOtherProperties('project_name')(e.target.value as string)}
                InputProps={{
                  endAdornment: safeOtherProps['project_name'] && (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => handleOtherProperties('project_name')('')}
                      >
                        <Close fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

            <Grid item xs={12} md={2}>
              <UserAutoSearchMultiSelect
                label="Project Manager"
                placeholder="Project Manager"
                value={
                  safeOtherProps['project_manager_uuid'] && safeOtherProps['project_manager_name']
                    ? [
                        {
                          user_uuid: safeOtherProps['project_manager_uuid'],
                          user_name: safeOtherProps['project_manager_name'],
                          user_email: '',
                        },
                      ]
                    : []
                }
                onSelect={(selectedUsers) => {
                  if (selectedUsers.length > 0) {
                    const selectedUser = selectedUsers[0];
                    handleOtherProperties('project_manager_uuid')(selectedUser.user_uuid);
                    handleOtherProperties('project_manager_name')(selectedUser.user_name);
                  } else {
                    handleOtherProperties('project_manager_uuid')('');
                    handleOtherProperties('project_manager_name')('');
                  }
                }}
              />
            </Grid>
          </Grid>
        </>
      ),
      leftItems: {
        customPlugins: [],
      },
      afterRefreshItems: {
        customPlugins: [],
      },
      rightItems: {
        customPlugins: [
          {
            key: 'createProject',
            onRender: () => {
              return <Stack direction={'row'} spacing={1}></Stack>;
            },
          },
        ],
      },
      preDefinedPlugins: {
        columnVisibility: {
          columnVisibility: columnVisibility,
          onChange: setColumnVisibility,
        },
        search: {
          state: searchState,
          onChange: setSearchState,
          onSearch: (filters) => {
            fetchProjects();
          },
          loadInitialFilterOncePopoverOpened: [
            {
              column: ['project_name'],
              logicalOperator: 'AND',
              operator: 'CONTAINS',
              value: '',
            },
          ],
        },
        refresh: {
          onClick: () => {
            fetchProjects();
          },
        },
      },
    },
    masterColumns: [
      {
        key: 'actions',
        headerName: 'Actions',
        fieldName: 'actions',
        width: '100px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <StandardTableActions
              onEditClick={() => handleEditProject(row)}
              onDeleteClick={() => handleDeleteProject(row)}
            />
          );
        },
      },
      {
        key: 'status',
        headerName: 'Status',
        fieldName: 'status',
        width: '180px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <TaskStatusPopover
              status={row.status}
              size="medium"
              options={PROJECT_STATUS_OPTIONS}
              onChange={(newStatus) => handleProjectStatusUpdate(row, newStatus)}
            />
          );
        },
      },
      {
        key: 'project_id',
        headerName: 'Project ID',
        fieldName: 'project_id',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <Typography variant="body2" fontWeight={600}>
              {row.project_id}
            </Typography>
          );
        },
      },
      {
        key: 'project_name',
        headerName: 'Project Name',
        fieldName: 'project_name',
        width: '250px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <Tooltip title={row.project_name} arrow>
              <Typography
                variant="body2"
                sx={{
                  cursor: 'pointer',
                  '&:hover': { color: 'primary.main' },
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                onClick={() => handleEditProject(row)}
              >
                {row.project_name}
              </Typography>
            </Tooltip>
          );
        },
      },
      {
        key: 'project_manager',
        headerName: 'Project Manager',
        fieldName: 'project_manager_name',
        width: '180px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          const managerName = row.project_manager_name;

          if (!managerName) {
            return (
              <Tooltip title="No Project Manager" arrow>
                <Avatar sx={{ bgcolor: '#ccc', width: 28, height: 28, fontSize: 12 }}>--</Avatar>
              </Tooltip>
            );
          }

          const photoSrc = getEmployeePhoto(managerName);

          return (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                width: '100%',
                gap: 1,
              }}
            >
              <Tooltip placement="top" title={managerName} arrow>
                <Avatar
                  src={photoSrc}
                  sx={{
                    bgcolor: getRandomColors(managerName),
                    width: 28,
                    height: 28,
                    fontSize: 12,
                  }}
                >
                  {getBothInitials(managerName)}
                </Avatar>
              </Tooltip>
              <Box
                sx={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 120,
                  fontSize: 12,
                }}
              >
                {managerName}
              </Box>
            </Box>
          );
        },
      },
      {
        key: 'finance_manager',
        headerName: 'Finance Manager',
        fieldName: 'finance_manager_name',
        width: '180px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          const managerName = row.finance_manager_name;

          if (!managerName) {
            return (
              <Tooltip title="No Finance Manager" arrow>
                <Avatar sx={{ bgcolor: '#ccc', width: 28, height: 28, fontSize: 12 }}>--</Avatar>
              </Tooltip>
            );
          }

          const photoSrc = getEmployeePhoto(managerName);

          return (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                width: '100%',
                gap: 1,
              }}
            >
              <Tooltip placement="top" title={managerName} arrow>
                <Avatar
                  src={photoSrc}
                  sx={{
                    bgcolor: getRandomColors(managerName),
                    width: 28,
                    height: 28,
                    fontSize: 12,
                  }}
                >
                  {getBothInitials(managerName)}
                </Avatar>
              </Tooltip>
              <Box
                sx={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 120,
                  fontSize: 12,
                }}
              >
                {managerName}
              </Box>
            </Box>
          );
        },
      },
      {
        key: 'billing_company',
        headerName: 'Billing Company',
        fieldName: 'billing_company_name',
        width: '180px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return <Typography variant="body2">{row.billing_company_name || '--'}</Typography>;
        },
      },
      {
        key: 'client_name',
        headerName: 'Client',
        fieldName: 'client_name',
        width: '150px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return <Typography variant="body2">{row.client_name || '--'}</Typography>;
        },
      },
      {
        key: 'budget',
        headerName: 'Budget',
        fieldName: 'budget',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <Typography variant="body2">
              {row.budget !== null && row.budget !== undefined
                ? `€${Number(row.budget).toLocaleString()}`
                : '--'}
            </Typography>
          );
        },
      },
      {
        key: 'actual_cost',
        headerName: 'Actual Cost',
        fieldName: 'actual_cost',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <Typography variant="body2">
              {row.actual_cost !== null && row.actual_cost !== undefined
                ? `€${Number(row.actual_cost).toLocaleString()}`
                : '--'}
            </Typography>
          );
        },
      },
      {
        key: 'estimated_days',
        headerName: 'Est. Days',
        fieldName: 'estimated_days',
        width: '100px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <Typography variant="body2">
              {row.estimated_days !== null && row.estimated_days !== undefined
                ? row.estimated_days
                : '--'}
            </Typography>
          );
        },
      },
      {
        key: 'actual_days',
        headerName: 'Actual Days',
        fieldName: 'actual_days',
        width: '100px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <Typography variant="body2">
              {row.actual_days !== null && row.actual_days !== undefined ? row.actual_days : '--'}
            </Typography>
          );
        },
      },
      {
        key: 'start_date',
        headerName: 'Start Date',
        fieldName: 'start_date',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return <Typography>{row.start_date ? formatDate(row.start_date) : '--'}</Typography>;
        },
      },
      {
        key: 'end_date',
        headerName: 'End Date',
        fieldName: 'end_date',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return <Typography>{row.end_date ? formatDate(row.end_date) : '--'}</Typography>;
        },
      },
      {
        key: 'created_by',
        headerName: 'Created By',
        fieldName: 'created_by_name',
        width: '150px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return <Typography variant="body2">{row.created_by_name || '--'}</Typography>;
        },
      },
      {
        key: 'create_ts',
        headerName: 'Created Date',
        fieldName: 'create_ts',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return <Typography>{row.create_ts ? formatDate(row.create_ts) : '--'}</Typography>;
        },
      },
    ],
    rows: list,
    onPageChange: onPageChange,
    onRowsPerPageChange: onRowsPerPageChange,
  };

  // Fetch projects when filters or pagination changes
  useEffect(() => {
    fetchProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination.pageNumber, pagination.rowsInPerPage, status, projectName, projectManagerUuid]);

  return (
    <DashboardContent metaTitle="Project List">
      <CustomBreadcrumbs
        heading="Projects List"
        links={[{ name: 'Projects', href: paths.dashboard.users }, { name: 'Project List' }]}
        action={
          <ButtonWithWriteAccess
            module={MODULE_KEYS.USERS}
            onClick={handleCreateProject}
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
          >
            Create New Project
          </ButtonWithWriteAccess>
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Card>
        <Tabs
          value={status}
          onChange={(event, newValue) => {
            setStatus(newValue);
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
            value="-1"
            label="All"
            icon={
              <Label
                variant={status === '-1' ? 'filled' : 'soft'}
                color="default"
              >
                {statusCounts.reduce((sum, item) => sum + item.count, 0) || totalRecords}
              </Label>
            }
          />
          <Tab
            key="ACTIVE"
            iconPosition="end"
            value="ACTIVE"
            label="Active"
            icon={
              <Label
                variant={status === 'ACTIVE' ? 'filled' : 'soft'}
                color="success"
              >
                {statusCounts.find((item) => item.status === 'ACTIVE')?.count || 0}
              </Label>
            }
          />
          <Tab
            key="COMPLETED"
            iconPosition="end"
            value="COMPLETED"
            label="Completed"
            icon={
              <Label
                variant={status === 'COMPLETED' ? 'filled' : 'soft'}
                color="info"
              >
                {statusCounts.find((item) => item.status === 'COMPLETED')?.count || 0}
              </Label>
            }
          />
          <Tab
            key="ON_HOLD"
            iconPosition="end"
            value="ON_HOLD"
            label="On Hold"
            icon={
              <Label
                variant={status === 'ON_HOLD' ? 'filled' : 'soft'}
                color="warning"
              >
                {statusCounts.find((item) => item.status === 'ON_HOLD')?.count || 0}
              </Label>
            }
          />
          <Tab
            key="CANCELLED"
            iconPosition="end"
            value="CANCELLED"
            label="Cancelled"
            icon={
              <Label
                variant={status === 'CANCELLED' ? 'filled' : 'soft'}
                color="error"
              >
                {statusCounts.find((item) => item.status === 'CANCELLED')?.count || 0}
              </Label>
            }
          />
        </Tabs>

        <DataTableV2 {...projectsTableProps} selectionMode="multiple" />
      </Card>

      {openProjectDialog && (
        <ManageProjects
          open={openProjectDialog}
          onClose={handleProjectDialogClose}
          project={selectedProject}
          onSuccess={handleProjectSuccess}
        />
      )}

      {/* {loading === ILoadState.pending && <LoadingDialog open={true} />} */}
    </DashboardContent>
  );
};

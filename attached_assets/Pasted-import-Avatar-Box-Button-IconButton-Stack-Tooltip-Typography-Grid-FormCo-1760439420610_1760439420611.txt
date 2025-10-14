import {
  Avatar,
  Box,
  Button,
  IconButton,
  Stack,
  Tooltip,
  Typography,
  Grid,
  FormControlLabel,
  InputAdornment,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { CustomChip } from 'src/mui-components/CustomChip';
import LoadingDialog from 'src/mui-components/Dialogs/LoadingDialog';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
import { CustomSwitch, CustomTextField } from 'src/mui-components/formsComponents';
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
  const [searchText, setSearchText] = useState('');

  const { 
    state, 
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

  const fetchProjects = () => {
    dispatch(
      fetchProjectsAsync({
        pageNo: pagination.pageNumber,
        itemPerPage: pagination.rowsInPerPage,
        search: searchText,
      }) as any
    );
  };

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

  // const projectsTableProps: IDataTableV2Props = {
  //   isPagination: true,
  // // rowsPerPageOptions: pagination.rowsInPerPage,
  // // tableCommandBarProps: {
  // //   customCommandBar: (
  // //       <>
  // //         <DataTableV2CustomFilterCommandBar
  // //           hasFilterApplied={isOtherPropertiesContainsData}
  // //           onClearFilterClick={handleResetFilter}     rowsPerPageOptions: pagination.rowsInPerPage,     tableCommandBarProps: {
  //   customCommandBar: (
  //     <>
  //       <DataTableV2CustomFilterCommandBar
  //         hasFilterApplied={isOtherPropertiesContainsData}
  //         onClearFilterClick={handleResetFilter}
  //        />

  //           <Grid container spacing={2}>
  //             <Grid item xs={12} md={2}>
  //               <CustomTextField
  //                 variant="outlined"
  //                 fullWidth
  //                 label="Project Name"
  //                 placeholder="Project Name"
  //                 value={otherCustomStateProperties["project_name"] || ""}
  //                 onChange={(e) => {
  //                   handleOtherProperties("project_name")(
  //                     e.target.value as string,
  //                   );
  //                 }}
  //                 InputProps={{
  //                   endAdornment: otherCustomStateProperties[
  //                     "project_name"
  //                   ] && (
  //                     <InputAdornment position="end">
  //                       <IconButton
  //                         size="small"
  //                         onClick={() => {
  //                           handleOtherProperties("project_name")("");
  //                         }}
  //                       >
  //                         <Close fontSize="small" />
  //                       </IconButton>
  //                     </InputAdornment>
  //                   ),
  //                 }}
  //               />
  //             </Grid>
  //             <Grid item xs={12} md={2}>
  //               <CustomTextField
  //                 variant="outlined"
  //                 fullWidth
  //                 label="Project Manager"
  //                 placeholder="Project Manager"
  //                 value={
  //                   otherCustomStateProperties["project_manager_name"] || ""
  //                 }
  //                 onChange={(e) => {
  //                   handleOtherProperties("project_manager_name")(
  //                     e.target.value as string,
  //                   );
  //                 }}
  //                 InputProps={{
  //                   endAdornment: otherCustomStateProperties[
  //                     "project_manager_name"
  //                   ] && (
  //                     <InputAdornment position="end">
  //                       <IconButton
  //                         size="small"
  //                         onClick={() => {
  //                           handleOtherProperties("project_manager_name")("");
  //                         }}
  //                       >
  //                         <Close fontSize="small" />
  //                       </IconButton>
  //                     </InputAdornment>
  //                   ),
  //                 }}
  //               />
  //             </Grid>
  //             <Grid item xs={12} md={2}>

  //     {/* {/* // command bar filters
  //     // <Stack direction={'column'} spacing={1} width={'100%'}>
  //     //   <Stack direction={'row'} width={'100%'} spacing={1}>
  //     //     <Grid container spacing={2}>
  //     //       <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
  //     //         <CustomTextField */}
  //     {/* //           variant="outlined"
  //     //           fullWidth
  //     //           label="Search Task"
  //     //           placeholder="Search Task"
  //     //           value={otherCustomStateProperties['title'] || ''}
  //     //           onChange={(e: any) => { */}
  //     {/* //             handleOtherProperties('title')(e.target.value as string);
  //     //           }}
  //     //           InputProps={{ */
  //     //             endAdornment: otherCustomStateProperties['title'] && (
  //     //               <InputAdornment position="end">
  //     //                 <IconButton
  //     //                   size="small"
  //     //                   onClick={() => {
  //     //                     handleOtherProperties('title')('');
  //     //                   }}
  //     //                 >
  //     //                   {/* <Close fontSize="small" /> */}
  //     //                 </IconButton>
  //     //               </InputAdornment>
  //     //             ),
  //     //           }}
  //     //         />
  //     //       </Grid>
  //     //       <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
  //     //         <ControlledCustomSelect
  //     //           label="Status"
  //     //           labelId="status"
  //     //           fullWidth
  //     //           sx={{ minWidth: '150px' }}
  //     //           multiple
  //     //           displayEmpty
  //     //           placeholder="Select Status"
  //     //           value={otherCustomStateProperties['status']}
  //     //           options={statusOptions}
  //     //           onChange={(e: any) => handleStatusChange(e.target.value)}
  //     //         />
  //     //       </Grid>
  //     //       <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
  //     //         {/* <ProjectAutoSearchV2
  //     //           label="Projects"
  //     //           value={{
  //     //             project_name: otherCustomStateProperties.type_name || '',
  //     //             project_uuid: otherCustomStateProperties.type_uuid || '',
  //     //           }}
  //     //           onSelect={(newValue) => {
  //     //             setOtherCustomStateProperties('type_name', newValue.project_name);
  //     //             setOtherCustomStateProperties('type_uuid', newValue.project_uuid);
  //     //           }}
  //     //           placeholder="Select Project"
  //     //           sx={{ minWidth: '200px' }}
  //     //         /> */}
  //     //       </Grid>
  //     //       <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
  //     //         <TaskCategoryAutoSeach
  //     //           label="Categories"
  //     //           // labelId="categories"
  //     //           value={{
  //     //             category_name: otherCustomStateProperties.category_name || '',
  //     //             category_uuid: otherCustomStateProperties.category_uuid || '',
  //     //           }}
  //     //           onSelect={(newValue) => {
  //     //             setOtherCustomStateProperties('category_name', newValue.category_name);
  //     //             setOtherCustomStateProperties('category_uuid', newValue.category_uuid);
  //     //           }}
  //     //           placeholder="Select Category"
  //     //           sx={{ minWidth: '200px' }}
  //     //         />
  //     //       </Grid>

  //     //       <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
  //     //         {/* <UserAutoSearchMultiSelect
  //     //           label="Manager"
  //     //           value={{
  //     //             name: otherCustomStateProperties.project_manager || '',
  //     //             uuid: otherCustomStateProperties.project_manager_uuid || '',
  //     //           }}
  //     //           onSelect={(newValue) => {
  //     //             setOtherCustomStateProperties(
  //     //               'project_manager',
  //     //               `${newValue.first_name} ${newValue.last_name || ''}`.trim()
  //     //             );
  //     //             setOtherCustomStateProperties(
  //     //               'project_manager_uuid',
  //     //               newValue.user_uuid as string
  //     //             );
  //     //           }}
  //     //           placeholder="Select Manager"
  //     //         /> */}
  //     //       </Grid>
  //     //       <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
  //     //         {/* <UserAutoSearchMultiSelectPopover
  //     //           // mode="button"
  //     //           // buttonLabel="Assignee"
  //     //           label="Assignee"
  //     //           value={assignTo.map((assignee) => ({
  //     //             user_uuid: assignee.assignee_uuid,
  //     //             user_name: assignee.assignee_name,
  //     //             user_email: assignee.assignee_email,
  //     //           }))}
  //     //           onSelect={(newValue) => {
  //     //             setAssignTo([
  //     //               ...newValue.map((user) => ({
  //     //                 assignee_uuid: user.user_uuid,
  //     //                 assignee_name: user.user_name,
  //     //                 assignee_email: user.user_email,
  //     //               })),
  //     //             ]);
  //     //           }}
  //     //           // iconMode={true}
  //     //           placeholder="Assignee"
  //     //         /> */}
  //     //       </Grid>
  //     //       {/* <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>

  //     //       </Grid> */}
  //     //     </Grid>
  //     //     <Box>
  //     //       <Tooltip title="Clear Filters">
  //     //         <IconButton
  //     //           onClick={handleResetFilter}
  //     //           size="small"
  //     //           sx={{
  //     //             borderRadius: '5px',
  //     //             border: '1px solid #e0e0e0',
  //     //             backgroundColor: isOtherPropertiesContainsData ? 'warning.main' : 'transparent',
  //     //           }}
  //     //         >
  //     //           {/* <FilterAltOffIcon /> */}
  //     //         </IconButton>
  //     //       </Tooltip>
  //     //     </Box>
  //     //   </Stack>
  //     //   {/* <Stack
  //     //     direction={"row"}
  //     //     alignItems={"center"}
  //     //     spacing={1}
  //     //     width={"100%"}
  //     //   >
  //     //     <Grid container spacing={2}>

  //     //     </Grid>
  //          // </Stack> */}
  //         // </Stack> */}
  //       </>
  //     ),
  //    leftItems: {
  //      customPlugins: [],
  //       },

  //   afterRefreshItems: {
  //     customPlugins: [],
  //   },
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
              <CustomTextField
                variant="outlined"
                fullWidth
                label="Project Manager"
                placeholder="Project Manager"
                value={safeOtherProps['project_manager_name'] || ''}
                onChange={(e) =>
                  handleOtherProperties('project_manager_name')(e.target.value as string)
                }
                InputProps={{
                  endAdornment: safeOtherProps['project_manager_name'] && (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => handleOtherProperties('project_manager_name')('')}
                      >
                        <Close fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <CustomSelect
                            fullWidth
                            sx={{ minWidth: "10%", ml: 1 }}
                            value={status}
                            onChange={(e) => {
                              const value = e.target.value as string;
                              setStatus(value as IProject["status"] | "-1");
                            }}
                            displayEmpty
                            placeholder="Select status"
                          >
                            <MenuItem value="-1">All</MenuItem>
                            <MenuItem value="ACTIVE">ACTIVE</MenuItem>
                            <MenuItem value="Inactive">INACTIVE</MenuItem>
                          </CustomSelect>
                        </Grid>
                      </Grid>
                    </DataTableV2CustomFilterCommandBar>
                  </>
                ),
                leftItems: {
                  customPlugins: [],
                },
                rightItems: {
                  customPlugins: [],
                },
                preDefinedPlugins: {
                  // dateFilter: {
                  // 	state: dateState,
                  // 	onChange: setDateState,
                  // },
                  columnVisibility: {
                    columnVisibility: columnsConfig.columnVisibility,
                    onChange: setColumnVisibility,
                  },

                  search: {
                    state: searchState,
                    onChange: setSearchState,
                    loadInitialFilterOncePopoverOpened: [
                      {
                        column: ["name_of_guest"],
                        logicalOperator: "AND",
                        operator: "CONTAINS",
                        value: "",
                      },
                    ],
                  },

                  refresh: {
                    onClick: () => {
                      fetchList();
                    },
                  },
                },
              },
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
            key: 'createTask',
            onRender: () => {
              return <Stack direction={'row'} spacing={1}></Stack>;
            },
          },
        ],
      },
      preDefinedPlugins: {
        // dateFilter: { state: dateState, onChange: setDateState },
        // search: {
        //   state: searchState,
        //   onChange: setSearchState,
        //   loadInitialFilterOncePopoverOpened: [
        //     {
        //       column: [],
        //       logicalOperator: 'OR',
        //       operator: 'CONTAINS',
        //       value: '',
        //     },
        //   ],
        // },
        // columnVisibility: {
        //   columnVisibility: columnsConfig.columnVisibility,
        //   onChange: setColumnVisibility,
        // },
        // refresh: { onClick: fetchList },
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

  useEffect(() => {
    fetchProjects();
  }, [pagination.pageNumber, pagination.rowsInPerPage, searchText]);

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

      <DataTableV2 {...projectsTableProps} selectionMode="multiple" />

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

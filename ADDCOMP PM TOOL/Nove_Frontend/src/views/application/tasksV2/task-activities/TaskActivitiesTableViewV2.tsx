/* eslint-disable react-hooks/exhaustive-deps */
import type { IStoreState, ITaskActivity } from 'src/redux';
import type { IDataTableV2Props } from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';

import React from 'react';

import {
  Avatar,
  AvatarGroup,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AddOutlined,
  Close,
  Download,
  Flag,
  AddTaskIcon,
  FilterAltOffIcon,
  Visibility,
  Checklist,
} from '@mui/icons-material';

import { main_app_routes } from 'src/routes/paths';

import { ILoadState } from 'src/redux/store.enums';
import { DashboardContent } from 'src/layouts/dashboard';
import { useAppDispatch, useAppSelector, useRecordCountStore } from 'src/redux';
import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import { DataTableV2RowRenderType } from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
import {
  clearRecordCountStateSync,
  createTabsWithRecordcounts,
  defaultTaskActivity,
  fetchRecordCountAsync,
} from 'src/redux/child-reducers';

import { Iconify } from 'src/components/iconify';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { usePopover } from 'src/components/custom-popover';
import { useRouter } from 'src/routes/hooks';
import { TaskActivityFormRightPanel } from './right-panel/TaskActivityFormRightPanel';

// Import your custom components and utilities
import { CustomChip } from 'src/components/CustomChip';
import { CustomTextField, CustomSwitch, ControlledCustomSelect } from 'src/components/formsComponents';
import { TaskStatusRenderer, StatusRenderer } from 'src/components/ActiveInActiveStatus/ActiveInActiveStatus';
import { TaskStatusPopover } from 'src/components/ActiveInActiveStatus/TaskStatusPopover';
import { ProjectAutoSearchV2 } from 'src/components/AutoCompleteSearches/ProjectAutoSearch/ProjectAutoSearchV2';
import { TaskCategoryAutoSeach } from 'src/components/AutoCompleteSearches/TaskCategoryAutoSearch/TaskCategoryAutoSearch';
import { UsersAutoSearch } from 'src/components/AutoCompleteSearches/UsersAutoSearch';
import { UserAutoSearchMultiSelectPopover } from 'src/components/AutoCompleteSearches/UserAutoSearchMultiSelectPopover';

import { formatDate, formatDuration } from 'src/helpers';
import { getBothInitials } from 'src/helpers/formatText';
import { getRandomColors } from 'src/helpers/getRandomColors';
import { useDebounceForObject } from 'src/hooks/useDebounce';
import { TASK_STATUS_OPTIONS, statusOptions } from 'src/constants/constants';
import moment from 'moment';

// Types for task list items
interface IAssignee {
  assignee_uuid: string;
  assignee_name: string;
  assignee_email: string;
}

interface ITaskListItem {
  id: string;
  task_uuid?: string;
  status: string;
  schedule_status?: string;
  title: string;
  priority: string;
  assignee: IAssignee[];
  type_name: string;
  type_uuid?: string;
  category_name: string;
  category_uuid?: string;
  project_manager: string;
  project_manager_uuid?: string;
  estimated_time: string;
  expected_time: string;
  due_date: string;
  create_ts: string;
  schedule_date?: string;
  is_expanded?: number;
}

const TaskActivitiesTableViewV2 = () => {
  const [pagination, setPagination] = React.useState({
    pageNumber: 1,
    rowsPerPage: 100,
  });
  const [openTaskActivityDialog, setOpenTaskActivityDialog] = React.useState<ITaskActivity | null>(null);
  const [saveLoading, setSaveLoading] = React.useState<boolean>(false);
  const [assignTo, setAssignTo] = React.useState<IAssignee[]>([]);
  const [subtaskDialog, setSubtaskDialog] = React.useState<{
    open: boolean;
    task: ITaskListItem | null;
  }>({
    open: false,
    task: null,
  });
  const [flagDialog, setFlagDialog] = React.useState<{
    open: boolean;
    task: ITaskListItem | null;
    rowIndex: number;
  }>({
    open: false,
    task: null,
    rowIndex: -1,
  });

  const popover = usePopover();
  const router = useRouter();

  const dispatch = useAppDispatch();
  const { data: recordCountArray, loading: recordCountLoading } = useRecordCountStore();
  const {
    data: multipleDataArray,
    count: totalCount,
    loading: dataLoading,
  } = useAppSelector(
    (storeState: IStoreState) => storeState.tasks.taskActivities.multiple_task_activities
  );

  const STATUS_FLAG_COLORS: Record<string, string> = {
    UNFLAGGED: '#9CA3AF',
    PLANNED: '#3B82F6',
    ACTIVE: '#FACC15',
    PAUSED: '#111827',
    COMPLETED: '#22C55E',
    OVERDUE: '#EF4444',
  };

  const {
    state: { dateState, searchState, tabs, columnsConfig, otherCustomStateProperties },
    setDateState,
    setSelectedTab,
    setTableTabs,
    setSearchState,
    setColumnVisibility,
    setOtherCustomStateProperties,
    isOtherPropertiesContainsData,
    resetState,
  } = useTableV2State({
    filtersInitialState: {
      defaultDateRange: 'last3Months',
      selectedTab: '-1',
    },
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 100,
      apiFetchRowCount: 101,
      extraFetchFactor: 1,
    },
    otherCustomStateProperties: {
      status: ['TODO', 'PROGRESS', 'HOLD', 'CANCELLED', 'QC', 'READY_TO_PUBLISH', 'DEPLOYED'],
      title: '',
      type_name: '',
      type_uuid: '',
      category_name: '',
      category_uuid: '',
      project_manager: '',
      project_manager_uuid: '',
      schedule_date: '',
    },
  });

  const debouncedSearchName = useDebounceForObject(otherCustomStateProperties, 500);

  const handleOtherProperties = (key: string) => (value: string | string[]) => {
    setOtherCustomStateProperties(key, value);
  };

  const handleResetFilter = () => {
    resetState();
    setAssignTo([]);
  };

  const fetchList = () => {
    dispatch(fetchRecordCountAsync('latest_task_activities'));
    // Add your task list fetch logic here
    // dispatch(
    //   fetchTaskListNewAsync(
    //     pagination.pageNumber,
    //     pagination.rowsPerPage,
    //     101, // apiFetchRowCount
    //     dateState.dates,
    //     searchState,
    //     customerUUID, // You'll need to get this from context
    //     {
    //       ...debouncedSearchName,
    //       schedule_date: otherCustomStateProperties['schedule_date'] || '',
    //     },
    //     assignTo.map((assignee) => assignee.assignee_uuid)
    //   )
    // );
  };

  const handleRowUpdate = (index: number, field: string, value: any) => {
    // Add your row update logic here
    setSaveLoading(true);
    // dispatch(
    //   upsertTaskListItemAsync(
    //     { ...updatedTask, [field]: value },
    //     (isSuccess) => {
    //       if (isSuccess) {
    //         setSaveLoading(false);
    //         fetchList();
    //       }
    //     }
    //   )
    // );
  };

  const handleExportClick = () => {
    // Add your export logic here
    console.log('Export functionality to be implemented');
  };

  const realStatusValues = statusOptions
    .filter((opt) => opt.value !== '-1' && opt.value !== 'ALL_EXCEPT_COMPLETED')
    .map((opt) => opt.value);

  const allExceptCompletedValues = statusOptions
    .filter(
      (opt) =>
        opt.value !== '-1' &&
        opt.value !== 'ALL_EXCEPT_COMPLETED' &&
        opt.value !== 'COMPLETED'
    )
    .map((opt) => opt.value);

  const handleStatusChange = (selectedValues: string[]) => {
    const lastSelected = selectedValues[selectedValues.length - 1];
    const filteredValues = selectedValues.filter(
      (v) => v !== '-1' && v !== 'ALL_EXCEPT_COMPLETED'
    );
    const isAllSelected =
      realStatusValues.every((v) => filteredValues.includes(v)) &&
      filteredValues.length === realStatusValues.length;

    if (lastSelected === '-1') {
      if (isAllSelected) {
        handleOtherProperties('status')([]);
      } else {
        handleOtherProperties('status')(realStatusValues);
      }
    } else if (lastSelected === 'ALL_EXCEPT_COMPLETED') {
      handleOtherProperties('status')(allExceptCompletedValues);
    } else {
      handleOtherProperties('status')(filteredValues);
    }
  };

  const handleFlagClick = (task: ITaskListItem, rowIndex: number) => {
    setFlagDialog({
      open: true,
      task,
      rowIndex,
    });
  };

  const handleFlagDateSelect = (dateType: 'today' | 'tomorrow') => {
    if (flagDialog.task && flagDialog.rowIndex !== -1) {
      let selectedDate;

      if (dateType === 'today') {
        selectedDate = moment().format('YYYY-MM-DD');
      } else {
        selectedDate = moment().add(1, 'day').format('YYYY-MM-DD');
      }

      const currentDate = flagDialog.task.schedule_date;

      if (currentDate !== selectedDate) {
        handleRowUpdate(flagDialog.rowIndex, 'schedule_date', selectedDate);
      } else {
        handleRowUpdate(flagDialog.rowIndex, 'schedule_date', '');
        setTimeout(() => {
          handleRowUpdate(flagDialog.rowIndex, 'schedule_date', selectedDate);
        }, 0);
      }

      setFlagDialog({
        open: false,
        task: null,
        rowIndex: -1,
      });
    }
  };

  const handleFlagDialogClose = () => {
    setFlagDialog({
      open: false,
      task: null,
      rowIndex: -1,
    });
  };

  const tasksTableProps: IDataTableV2Props = {
    isPagination: true,
    totalRecords: totalCount,
    rowsPerPageOptions: pagination.rowsPerPage,
    isDataLoading: dataLoading === ILoadState.pending,
    uniqueRowKeyName: 'id',
    tableCommandBarProps: {
      customCommandBar: (
        <Stack direction={'column'} spacing={1} width={'100%'}>
          <Stack direction={'row'} width={'100%'} spacing={1}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
                <CustomTextField
                  variant="outlined"
                  fullWidth
                  label="Search Task"
                  placeholder="Search Task"
                  value={otherCustomStateProperties['title'] || ''}
                  onChange={(e) => {
                    handleOtherProperties('title')(e.target.value as string);
                  }}
                  InputProps={{
                    endAdornment: otherCustomStateProperties['title'] && (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={() => {
                            handleOtherProperties('title')('');
                          }}
                        >
                          <Close fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
                <ControlledCustomSelect
                  label="Status"
                  labelId="status"
                  fullWidth
                  sx={{ minWidth: '150px' }}
                  multiple
                  displayEmpty
                  placeholder="Select Status"
                  value={otherCustomStateProperties['status']}
                  options={statusOptions}
                  onChange={(e: any) => handleStatusChange(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
                <ProjectAutoSearchV2
                  label="Projects"
                  value={{
                    project_name: otherCustomStateProperties.type_name || '',
                    project_uuid: otherCustomStateProperties.type_uuid || '',
                  }}
                  onSelect={(newValue) => {
                    setOtherCustomStateProperties('type_name', newValue.project_name);
                    setOtherCustomStateProperties('type_uuid', newValue.project_uuid);
                  }}
                  placeholder="Select Project"
                  sx={{ minWidth: '200px' }}
                />
              </Grid>
              <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
                <TaskCategoryAutoSeach
                  label="Categories"
                  value={{
                    category_name: otherCustomStateProperties.category_name || '',
                    category_uuid: otherCustomStateProperties.category_uuid || '',
                  }}
                  onSelect={(newValue) => {
                    setOtherCustomStateProperties('category_name', newValue.category_name);
                    setOtherCustomStateProperties('category_uuid', newValue.category_uuid);
                  }}
                  placeholder="Select Category"
                  sx={{ minWidth: '200px' }}
                />
              </Grid>
              <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
                <UsersAutoSearch
                  label="Manager"
                  value={{
                    name: otherCustomStateProperties.project_manager || '',
                    uuid: otherCustomStateProperties.project_manager_uuid || '',
                  }}
                  onSelect={(newValue) => {
                    setOtherCustomStateProperties(
                      'project_manager',
                      `${newValue.first_name} ${newValue.last_name || ''}`.trim()
                    );
                    setOtherCustomStateProperties('project_manager_uuid', newValue.user_uuid as string);
                  }}
                  placeholder="Select Manager"
                />
              </Grid>
              <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
                <UserAutoSearchMultiSelectPopover
                  label="Assignee"
                  value={assignTo.map((assignee) => ({
                    user_uuid: assignee.assignee_uuid,
                    user_name: assignee.assignee_name,
                    user_email: assignee.assignee_email,
                  }))}
                  onSelect={(newValue) => {
                    setAssignTo([
                      ...newValue.map((user) => ({
                        assignee_uuid: user.user_uuid,
                        assignee_name: user.user_name,
                        assignee_email: user.user_email,
                      })),
                    ]);
                  }}
                  placeholder="Assignee"
                />
              </Grid>
            </Grid>
            <Box>
              <Tooltip title="Clear Filters">
                <IconButton
                  onClick={handleResetFilter}
                  size="small"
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
      afterRefreshItems: {
        customPlugins: [
          {
            key: 'dueDateCheckbox',
            onRender: () => {
              return (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <FormControlLabel
                    sx={{
                      m: 0,
                      '.MuiFormControlLabel-label': { lineHeight: 1 },
                    }}
                    control={
                      <CustomSwitch
                        checked={Boolean(otherCustomStateProperties['schedule_date'])}
                        onChange={(e) => {
                          if (e.target.checked) {
                            handleOtherProperties('schedule_date')(moment(new Date()).format('YYYY-MM-DD'));
                          } else {
                            handleOtherProperties('schedule_date')('');
                          }
                        }}
                      />
                    }
                    label="Schedule Date"
                  />
                  {otherCustomStateProperties['schedule_date'] && (
                    <CustomTextField
                      type="date"
                      size="small"
                      sx={{ minWidth: 140 }}
                      value={otherCustomStateProperties['schedule_date']}
                      onChange={(e) => handleOtherProperties('schedule_date')(e.target.value)}
                    />
                  )}
                </Box>
              );
            },
          },
          {
            key: 'download',
            onRender: () => {
              return (
                <Tooltip title="Download">
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={handleExportClick}
                    disabled={false}
                    sx={{
                      ml: 1,
                      minWidth: 'auto',
                      padding: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Download fontSize="small" />
                  </Button>
                </Tooltip>
              );
            },
          },
        ],
      },
      rightItems: {
        customPlugins: [
          {
            key: 'createTask',
            onRender: () => {
              return (
                <Button
                  variant="contained"
                  size="medium"
                  onClick={() => setOpenTaskActivityDialog(defaultTaskActivity)}
                  startIcon={<AddOutlined />}
                >
                  Create Task
                </Button>
              );
            },
          },
        ],
      },
      preDefinedPlugins: {
        dateFilter: { state: dateState, onChange: setDateState },
        search: {
          state: searchState,
          onChange: setSearchState,
          loadInitialFilterOncePopoverOpened: [
            {
              column: [],
              logicalOperator: 'OR',
              operator: 'CONTAINS',
              value: '',
            },
          ],
        },
        columnVisibility: {
          columnVisibility: columnsConfig.columnVisibility,
          onChange: setColumnVisibility,
        },
        refresh: { onClick: fetchList },
      },
    },
    masterColumns: [
      {
        key: 'view',
        headerName: 'Actions',
        fieldName: '',
        isFirstColumnSticky: true,
        width: '210px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: any) => {
          const hasSubtasks = row.is_expanded === 1;
          return (
            <StandardTableActions
              status={row.status}
              onEditClick={() => setOpenTaskActivityDialog(row)}
              otherActions={
                hasSubtasks
                  ? [
                      {
                        icon: AddTaskIcon,
                        onClick: () => {
                          setSubtaskDialog({
                            open: true,
                            task: row,
                          });
                        },
                        tooltip: 'View Subtasks',
                      },
                    ]
                  : []
              }
            />
          );
        },
      },
      {
        key: 'status',
        headerName: 'Status',
        fieldName: 'status',
        width: '180px',
        renderType: DataTableV2RowRenderType.CHIP_WARNING,
        onRowCellRender: (value, row: any) => {
          const rowIndex = value.column.rowIndex;
          return (
            <TaskStatusPopover
              status={row.status}
              size="medium"
              options={TASK_STATUS_OPTIONS}
              onChange={(val) => handleRowUpdate(rowIndex, 'status', val)}
            />
          );
        },
      },
      {
        key: 'title',
        headerName: 'Title',
        fieldName: 'title',
        width: '250px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: any) => {
          const status = row.schedule_status?.toUpperCase() || 'UNFLAGGED';
          const flagColor = STATUS_FLAG_COLORS[status] || '#9CA3AF';
          const rowIndex = value.column.rowIndex;
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Tooltip title={`${status} - Click to set due date`} arrow>
                <IconButton
                  size="small"
                  onClick={() => handleFlagClick(row, rowIndex)}
                  sx={{ p: 0.5 }}
                >
                  <Flag
                    sx={{
                      fontSize: 20,
                      color: flagColor,
                      cursor: 'pointer',
                    }}
                  />
                </IconButton>
              </Tooltip>
              <Typography
                sx={{
                  wordBreak: 'break-word',
                  whiteSpace: 'normal',
                  maxWidth: 180,
                  fontSize: 14,
                  lineHeight: 1,
                }}
              >
                {row.title}
              </Typography>
            </Box>
          );
        },
      },
      {
        key: 'assignee',
        headerName: 'Assignee',
        fieldName: 'assignee',
        width: '200px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: any) => {
          const assignees = Array.isArray(row.assignee) ? row.assignee : [];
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
              {assignees.length === 1 ? (
                <>
                  <Tooltip placement="top" title={assignees[0].assignee_name} arrow>
                    <Avatar
                      sx={{
                        bgcolor: getRandomColors(assignees[0].assignee_name),
                        width: 28,
                        height: 28,
                        fontSize: 12,
                      }}
                    >
                      {getBothInitials(assignees[0].assignee_name)}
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
                    {assignees[0].assignee_name}
                  </Box>
                </>
              ) : (
                <AvatarGroup
                  max={4}
                  sx={{
                    '& .MuiAvatar-root': {
                      fontSize: 12,
                      width: 28,
                      height: 28,
                      border: '2px solid #fff',
                    },
                  }}
                >
                  {assignees.length > 0 ? (
                    assignees.map((assignee: IAssignee) => (
                      <Tooltip
                        key={assignee.assignee_uuid}
                        title={assignee.assignee_name}
                        placement="top"
                        arrow
                      >
                        <Avatar
                          sx={{
                            bgcolor: getRandomColors(assignee.assignee_name),
                          }}
                        >
                          {getBothInitials(assignee.assignee_name)}
                        </Avatar>
                      </Tooltip>
                    ))
                  ) : (
                    <Tooltip title="No Assignee" arrow>
                      <Avatar sx={{ bgcolor: '#ccc' }}>--</Avatar>
                    </Tooltip>
                  )}
                </AvatarGroup>
              )}
            </Box>
          );
        },
      },
      {
        key: 'priority',
        headerName: 'Priority',
        fieldName: 'priority',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: any) => {
          return <TaskStatusRenderer status={row.priority} />;
        },
      },
      {
        key: 'type_name',
        headerName: 'Project Name',
        fieldName: 'type_name',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      },
      {
        key: 'category_name',
        headerName: 'Category',
        fieldName: 'category_name',
        width: '150px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: any) => {
          return (
            <CustomChip
              color="info"
              content={row.category_name || '--'}
              size="small"
            />
          );
        },
      },
      {
        key: 'due_date',
        headerName: 'Due Date',
        fieldName: 'due_date',
        width: '120px',
        renderType: DataTableV2RowRenderType.DATE_DARK_COLOR,
      },
      {
        key: 'estimated_time',
        headerName: 'Est Time',
        fieldName: 'estimated_time',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: any) => {
          return (
            <Tooltip title={row.estimated_time || ''} arrow>
              <Typography>{formatDuration(row.estimated_time || '')}</Typography>
            </Tooltip>
          );
        },
      },
      {
        key: 'expected_time',
        headerName: 'Exp Time',
        fieldName: 'expected_time',
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: any) => {
          return (
            <Tooltip title={row.expected_time || ''} arrow>
              <Typography>{formatDuration(row.expected_time || '')}</Typography>
            </Tooltip>
          );
        },
      },
      {
        key: 'project_manager',
        headerName: 'Manager',
        fieldName: 'project_manager',
        width: '180px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: any) => {
          const projectManager = row.project_manager;
          if (!projectManager) {
            return (
              <Tooltip title="No Project Manager" arrow>
                <Avatar
                  sx={{ bgcolor: '#ccc', width: 28, height: 28, fontSize: 12 }}
                >
                  --
                </Avatar>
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
              <Tooltip placement="top" title={projectManager} arrow>
                <Avatar
                  sx={{
                    bgcolor: getRandomColors(projectManager),
                    width: 28,
                    height: 28,
                    fontSize: 12,
                  }}
                >
                  {getBothInitials(projectManager)}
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
                {projectManager}
              </Box>
            </Box>
          );
        },
      },
      {
        key: 'create_ts',
        headerName: 'Task Date',
        fieldName: 'create_ts',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: any) => {
          return <Typography>{formatDate(row.create_ts || '')}</Typography>;
        },
      },
    ],
    tableTabProps: {
      selectedTab: tabs.selectedTab,
      tabs: tabs.tabs,
      onTabChange: (newSelectedTab) => {
        setSelectedTab(newSelectedTab);
      },
    },
    rows: multipleDataArray,
    onPageChange: (newPageNumber) => {
      setPagination({ ...pagination, pageNumber: newPageNumber });
    },
    onRowsPerPageChange: (pageNumber, newRowsPerPage) => {
      setPagination({
        pageNumber,
        rowsPerPage: newRowsPerPage,
      });
    },
  };

  React.useEffect(() => {
    const tabsData = createTabsWithRecordcounts(
      [
        { label: 'Active', value: 'ACTIVE', variant: 'success' },
        { label: 'Dead', value: 'DEAD', variant: 'error' },
        { label: 'Opportunity', value: 'OPPORTUNITY', variant: 'grey' },
      ],
      recordCountArray
    );
    setTableTabs(tabsData);
  }, [recordCountArray]);

  React.useEffect(() => {
    fetchList();
  }, [pagination, dateState.dates, tabs.selectedTab, searchState, assignTo, debouncedSearchName]);

  React.useEffect(() => {
    return () => {
      // dispatch(clearTaskActivitiesFullStateSync());
      dispatch(clearRecordCountStateSync());
    };
  }, [dispatch]);

  const hanndeCreateNewClick = () => {
    setOpenTaskActivityDialog(defaultTaskActivity);
  };

  const handleSaveSuccess = () => {
    setOpenTaskActivityDialog(null);
    fetchList();
  };

  return (
    <DashboardContent metaTitle="Task/Activities" sx={{ mt: 3 }}>
      <CustomBreadcrumbs
        heading="Task Activities"
        links={[{ name: 'List' }]}
        action={
          <Button
            onClick={hanndeCreateNewClick}
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
          >
            Create New
          </Button>
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <DataTableV2 {...tasksTableProps} selectionMode="multiple" />

      {openTaskActivityDialog && (
        <TaskActivityFormRightPanel
          open={true}
          data={openTaskActivityDialog}
          onSaveSuccess={handleSaveSuccess}
          onClose={() => setOpenTaskActivityDialog(null)}
        />
      )}

      {subtaskDialog.open && subtaskDialog.task && (
        <TaskActivityFormRightPanel
          open={true}
          data={subtaskDialog.task}
          onSaveSuccess={() => {
            setSubtaskDialog({ open: false, task: null });
            fetchList();
          }}
          onClose={() => setSubtaskDialog({ open: false, task: null })}
        />
      )}

      {/* Flag Date Selection Dialog */}
      <Dialog
        open={flagDialog.open}
        onClose={handleFlagDialogClose}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Set Due Date for "{flagDialog.task?.title}"</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Select a quick date option or use the form for custom dates.
          </Typography>
          <Stack spacing={2}>
            <Button
              variant="outlined"
              fullWidth
              onClick={() => handleFlagDateSelect('today')}
              sx={{ justifyContent: 'flex-start' }}
            >
              {(() => {
                const currentHour = moment().hour();
                const isPast6PM = currentHour >= 18;
                const displayDate = isPast6PM
                  ? moment().add(1, 'day').format('MMM DD, YYYY')
                  : moment().format('MMM DD, YYYY');
                const label = isPast6PM ? 'Today (set to tomorrow)' : 'Today';
                return `${label} - ${displayDate}`;
              })()}
            </Button>
            <Button
              variant="outlined"
              fullWidth
              onClick={() => handleFlagDateSelect('tomorrow')}
              sx={{ justifyContent: 'flex-start' }}
            >
              Tomorrow - {moment().add(1, 'day').format('MMM DD, YYYY')}
            </Button>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleFlagDialogClose} color="primary">
            Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardContent>
  );
};

export default TaskActivitiesTableViewV2;
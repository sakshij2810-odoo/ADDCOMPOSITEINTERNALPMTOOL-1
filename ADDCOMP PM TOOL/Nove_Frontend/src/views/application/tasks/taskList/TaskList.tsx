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
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { TaskStatusRenderer } from 'src/mui-components/ActiveInActiveStatus/ActiveInActiveStatus';
import { CustomChip } from 'src/mui-components/CustomChip';
import LoadingDialog from 'src/mui-components/Dialogs/LoadingDialog';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
import { PageContainer } from 'src/components/container/PageContainer';
import {
  ControlledCustomSelect,
  CustomSwitch,
  CustomTextField,
} from 'src/mui-components/formsComponents';
import { ILoadState } from 'src/redux/store.enums';
import { useDispatchWrapper, useLoggedInUserInfo } from 'src/hooks';

import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import { clearScheduleTaskState } from 'src/redux/child-reducers/scheduleTask/scheduleTaskActions';
import { initialTaksListItem } from 'src/redux/child-reducers/taskList/defaultState';
import { IAssignee, ITaskListItem } from 'src/redux/child-reducers/taskList/taskList.types';
import {
  fetchtasklistdetailAsync,
  fetchTaskListNewAsync,
  upsertTaskListItemAsync,
} from 'src/redux/child-reducers/taskList/taskListActions';
// TODO: CommentFieldRightPanel component needs to be created
// import { CommentFieldRightPanel } from '../../Comments';
import { TaskCategoryDetailsDialog } from '../TaskCategoryDetails/TaskCategoryDetails';
import { ManageTaskListItem } from './ManageTaskListItem';

import { useBillingCompanyContext } from 'src/providers';
import { formatDate, formatDuration } from 'src/helpers';
import { getBothInitials } from 'src/helpers/formatText';
// getRandomColors helper doesn't exist - using inline function
const getRandomColors = (name: string) =>
  `hsl(${((name?.charCodeAt(0) || 0) * 137.5) % 360}, 70%, 50%)`;
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import { useDebounceForObject } from 'src/hooks/use-debounce';
import {
  DataTableV2RowRenderType,
  IDataTableV2MasterColumn,
  IDataTableV2Props,
} from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';

import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';

import ManageTaskDialog from './ManageTasksDialog';

import { statusOptions, TABLE_CACHING_KEYS, TASK_STATUS_OPTIONS } from 'src/constants/constants';
import { STANDARD_APP_DATE_FORMAT } from 'src/utils/format-date-time';

import { useFormik } from 'formik';

// Using CSVExportPlugin instead

import Excel from 'exceljs';
import FileServer from 'file-saver';
import moment from 'moment';

import { useAuthContext as useAuth } from 'src/auth/hooks';
import { IStoreState } from 'src/redux';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { ButtonWithWriteAccess } from 'src/security/components/ButtonWithWriteAccess';
import { MODULE_KEYS } from 'src/constants/enums';
import { Iconify } from 'src/components/iconify';
import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { DashboardContent } from 'src/layouts/dashboard';
import { Flag, Download, Comment, Delete, AddTask as AddTaskIcon, FilterAltOff as FilterAltOffIcon, BorderColor as BorderColorIcon } from '@mui/icons-material';
import { ProjectAutoSearchV2, TaskCategoryAutoSeach } from 'src/components/AutoCompleteSearches';
import { DataTableV2MobileFilter } from 'src/mui-components/TableV2/components/mobileDataTableV2CommandBar/MobileFilter';
import { MobileTableActions } from 'src/components/MobileTableActions/MobileTableActions';
import { UsersAutoSearch } from 'src/components/AutoCompleteSearches/UsersAutoSearch';
import { TaskStatusPopover } from 'src/components/ActiveInActiveStatus/TaskStatusPopover';

// import { alpha } from "@mui/material/styles";

export const TaskList: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const dispatch = useDispatchWrapper();

  const { company } = useBillingCompanyContext();

  // const [selectedTask, setSelectedTask] = React.useState<ITaskListItem | null>(
  //   null,
  // );
  const [selectedTaskOne, setSelectedTaskOne] = React.useState<ITaskListItem | null>(null);
  const [saveLoading, setSaveLoading] = React.useState<boolean>(false);
  const [openCommentDialog, setOpenCommentDialog] = useState<{
    moduleUUID: string;
    contentName: string;
  } | null>(null);
  const [openTaskCategoryDetailsDialog, setOpenTaskCategoryDetailsDialog] = useState<string | null>(
    null
  );

  const { list, totalRecords, loading } = useSelector(
    (storeState: IStoreState) => storeState.tasks.taskList
  );

  console.log('Task list ...........', list);

  const [assignTo, setAssignTo] = React.useState<IAssignee[]>([]);

  // Check if current user is already assigned
  const isCurrentUserAssigned = assignTo.some(
    (assignee) => assignee.assignee_uuid === user.user_uuid
  );

  const [subtaskDialog, setSubtaskDialog] = useState<{
    open: boolean;
    task: ITaskListItem | null;
  }>({
    open: false,
    task: null,
  });

  const [flagDialog, setFlagDialog] = useState<{
    open: boolean;
    task: ITaskListItem | null;
    rowIndex: number;
  }>({
    open: false,
    task: null,
    rowIndex: -1,
  });

  const [assigneePopover, setAssigneePopover] = useState<{
    open: boolean;
    anchorEl: HTMLElement | null;
    assignees: IAssignee[];
  }>({
    open: false,
    anchorEl: null,
    assignees: [],
  });

  // const [pagination, setPagination] = useState<{
  //   pageNumber: number;
  //   rowsPerPage: number;
  // }>({ pageNumber: 1, rowsPerPage: 10 });
  // const {
  //   date,
  //   type,
  //   handleDateSelectChange,
  //   dateDropdownList,
  //   setDate,
  //   setType,
  // } = useDateFilter({ defaultType: "allTimes" });

  const STATUS_FLAG_COLORS: Record<string, string> = {
    UNFLAGGED: '#9CA3AF', // gray
    PLANNED: '#3B82F6', // blue
    ACTIVE: '#FACC15', // yellow
    PAUSED: '#111827', // dark slate
    COMPLETED: '#22C55E', // green
    OVERDUE: '#EF4444', // red
  };

  const { role_value } = useLoggedInUserInfo();

  const handleToggleScheduleTaskOne = () => {
    setSelectedTaskOne(initialTaksListItem);
  };

  const handleAddTaskOne = () => {
    fetchList();
    setSelectedTaskOne(null);
  };
  // handle delete/ active an item from list
  const handleActiveInactiveItem = (data: ITaskListItem) => {
    if (role_value !== 'USER') {
      dispatch(
        upsertTaskListItemAsync({ ...data, type: 'project' }, (isSuccess) => {
          if (isSuccess) {
            fetchList();
          }
          setSelectedTaskOne(null);
          setSaveLoading(false);
        })
      );
    } else {
      dispatch(
        showMessage({
          displayAs: 'snackbar',
          message: 'You are not authorized to perform this action.',
          type: 'error',
        })
      );
    }
  };

  const { values, setValues } = useFormik({
    initialValues: list,
    enableReinitialize: true,
    onSubmit: () => {},
  });

  const handleRowUpdate = (index: number, field: string, value: any) => {
    const updated = [...list];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
    setValues(updated);

    // console.log("updated", updated);
    // console.log("values", values);

    setSaveLoading(true);
    dispatch(
      upsertTaskListItemAsync({ ...updated[index], [field]: value }, (isSuccess) => {
        if (isSuccess) {
          setSaveLoading(false);
        }
      })
    );
  };

  // React.useEffect(() => {
  //   dispatch(toggleSidebar(false));
  // }, []);

  const {
    state,
    setDateState,
    setSearchState,
    setColumnVisibility,
    onPageChange,
    onRowsPerPageChange,
    setOtherCustomStateProperties,
    isOtherPropertiesContainsData,
    resetState,
  } = useTableV2State({
    filtersInitialState: { defaultDateRange: 'last90Days', selectedTab: '-1' },
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 100,
      apiFetchRowCount: 101,
      extraFetchFactor: 1,
    },
    cachingFilters: {
      uniqueKey: TABLE_CACHING_KEYS.TASK_LIST,
    },
    otherCustomStateProperties: {
      status: ['TODO', 'PROGRESS', 'HOLD', 'CANCELLED', 'QC', 'READY_TO_PUBLISH', 'DEPLOYED'],
    },
  });
  const { dateState, searchState, columnsConfig, pagination, otherCustomStateProperties } = state;

  const debouncedSearchName = useDebounceForObject(otherCustomStateProperties, 500);

  // const [dialogv2, setDialogV2] = useState(true);

  const handleOtherProperties = (key: string) => (value: string | string[]) => {
    setOtherCustomStateProperties(key, value);
  };

  const handleResetFilter = () => {
    resetState();
    setAssignTo([]);
    // setStatus("-1");
  };

  const realStatusValues = statusOptions
    .filter((opt) => opt.value !== "-1" && opt.value !== "ALL_EXCEPT_COMPLETED")
    .map((opt) => opt.value);

  const allExceptCompletedValues = statusOptions
    .filter(
      (opt) =>
        opt.value !== "-1" &&
        opt.value !== "ALL_EXCEPT_COMPLETED" &&
        opt.value !== "COMPLETED",
    )
    .map((opt) => opt.value);

  const handleStatusChange = (selectedValues: string[]) => {
    const lastSelected = selectedValues[selectedValues.length - 1];

    const filteredValues = selectedValues.filter(
      (v) => v !== "-1" && v !== "ALL_EXCEPT_COMPLETED",
    );
    const isAllSelected =
      realStatusValues.every((v) => filteredValues.includes(v)) &&
      filteredValues.length === realStatusValues.length;

    if (lastSelected === "-1") {
      if (isAllSelected) {
        handleOtherProperties("status")([]);
      } else {
        handleOtherProperties("status")(realStatusValues);
      }
    } else if (lastSelected === "ALL_EXCEPT_COMPLETED") {
      handleOtherProperties("status")(allExceptCompletedValues);
    } else {
      handleOtherProperties("status")(filteredValues);
    }
  };

  const handleFlagClick = (task: ITaskListItem, rowIndex: number) => {
    setFlagDialog({
      open: true,
      task,
      rowIndex,
    });
  };

  const handleFlagDateSelect = (dateType: "today" | "tomorrow") => {
    if (flagDialog.task && flagDialog.rowIndex !== -1) {
      let selectedDate;

      if (dateType === "today") {
        selectedDate = moment().format("YYYY-MM-DD");
      } else {
        selectedDate = moment().add(1, "day").format("YYYY-MM-DD");
      }

      const currentDate = flagDialog.task.schedule_date;

      if (currentDate !== selectedDate) {
        handleRowUpdate(flagDialog.rowIndex, "schedule_date", selectedDate);
      } else {
        handleRowUpdate(flagDialog.rowIndex, "schedule_date", "");
        setTimeout(() => {
          handleRowUpdate(flagDialog.rowIndex, "schedule_date", selectedDate);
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

  const handleAssigneeClick = (
    event: React.MouseEvent<HTMLElement>,
    assignees: IAssignee[],
  ) => {
    setAssigneePopover({
      open: true,
      anchorEl: event.currentTarget,
      assignees,
    });
  };

  const handleAssigneePopoverClose = () => {
    setAssigneePopover({
      open: false,
      anchorEl: null,
      assignees: [],
    });
  };

  const handleExportClick =
    (masterColumns: IDataTableV2MasterColumn[]) => () => {
      dispatch(
        fetchtasklistdetailAsync(
          dateState.dates,
          searchState,
          debouncedSearchName,
          company.customer_uuid,
          assignTo.map((assignee) => assignee.assignee_uuid),
          async (data) => {
            if (data && data.length > 0) {
              const workbook = new Excel.Workbook();
              const sheet = workbook.addWorksheet("Sheet1", {
                views: [{ state: "frozen", ySplit: 1 }],
              });

              const exportColumns = [
                { key: "status", headerName: "Status", width: 20 },
                { key: "title", headerName: "Title", width: 45 },
                { key: "priority", headerName: "Priority", width: 20 },
                {
                  key: "assignee",
                  headerName: "Assign To",
                  width: 30,
                },
                { key: "type_name", headerName: "Project Name", width: 30 },
                {
                  key: "project_manager",
                  headerName: "Project Manager",
                  width: 30,
                },
                {
                  key: "category_name",
                  headerName: "Task Category",
                  width: 30,
                },
                {
                  key: "estimated_time",
                  headerName: "Estimated Time",
                  width: 25,
                },
                {
                  key: "expected_time",
                  headerName: "Expected Time",
                  width: 25,
                },
                { key: "create_ts", headerName: "Date of Task", width: 25 },
                { key: "due_date", headerName: "Due Date", width: 25 },
              ];

              sheet.columns = exportColumns.map((col) => ({
                key: col.key,
                width: col.width || 25,
              }));

              const tableHeaderRow = exportColumns.map((col) => col.headerName);
              sheet.addRow(tableHeaderRow);
              sheet.getRow(1).font = { bold: true };

              data.forEach((rowData: any) => {
                const row = exportColumns.map((col) => {
                  if (col.key === "assignee") {
                    if (Array.isArray(rowData.assignee)) {
                      return rowData.assignee
                        .map((a: any) => a.assignee_name)
                        .join(", ");
                    }
                    return rowData.assignee?.assignee_name || "--";
                  }
                  return rowData[col.key];
                });

                sheet.addRow(row);
              });

              const buffer = await workbook.xlsx.writeBuffer();
              const date = moment(new Date()).format(STANDARD_APP_DATE_FORMAT);
              FileServer.saveAs(new Blob([buffer]), `Task-list-${date}.xlsx`);
            }
          },
        ),
      );
    };

  const fetchList = () => {
    if (company.customer_uuid) {
      dispatch(
        fetchTaskListNewAsync(
          pagination.pageNumber,
          pagination.rowsInPerPage,
          pagination.apiFetchRowCount,
          dateState.dates,
          searchState,
          company.customer_uuid,
          {
            ...debouncedSearchName,
            schedule_date: otherCustomStateProperties['schedule_date'] || '',
          },
          assignTo.map((assignee) => assignee.assignee_uuid)
        )
      );
    }
  };

  const [subtaskDialog, setSubtaskDialog] = useState<{
    open: boolean;
    task: ITaskListItem | null;
  }>({
    open: false,
    task: null,
  });

  const [flagDialog, setFlagDialog] = useState<{
    open: boolean;
    task: ITaskListItem | null;
    rowIndex: number;
  }>({
    open: false,
    task: null,
    rowIndex: -1,
  });
  const handleExportClick = (masterColumns: IDataTableV2MasterColumn[]) => () => {
    dispatch(
      fetchtasklistdetailAsync(
        dateState.dates,
        searchState, // filters from search bar
        debouncedSearchName, // advanced filters (project, category, etc.)
        company.customer_uuid, // billing company
        assignTo.map((assignee) => assignee.assignee_uuid), // assigned user
        async (data) => {
          if (data && data.length > 0) {
            const workbook = new Excel.Workbook();
            const sheet = workbook.addWorksheet('Sheet1', {
              views: [{ state: 'frozen', ySplit: 1 }], // freeze header row
            });

            const exportColumns = [
              { key: 'status', headerName: 'Status', width: 20 },
              { key: 'title', headerName: 'Title', width: 45 },
              { key: 'priority', headerName: 'Priority', width: 20 },
              {
                key: 'assignee',
                headerName: 'Assign To',
                width: 30,
              },
              { key: 'type_name', headerName: 'Project Name', width: 30 },
              {
                key: 'project_manager',
                headerName: 'Project Manager',
                width: 30,
              },
              {
                key: 'category_name',
                headerName: 'Task Category',
                width: 30,
              },
              {
                key: 'estimated_time',
                headerName: 'Estimated Time',
                width: 25,
              },
              {
                key: 'expected_time',
                headerName: 'Expected Time',
                width: 25,
              },
              { key: 'create_ts', headerName: 'Date of Task', width: 25 },
              { key: 'due_date', headerName: 'Due Date', width: 25 },
            ];

            // Step 2: Set Excel columns
            sheet.columns = exportColumns.map((col) => ({
              key: col.key,
              width: col.width || 25,
            }));

            //Add header row
            const tableHeaderRow = exportColumns.map((col) => col.headerName);
            sheet.addRow(tableHeaderRow);
            sheet.getRow(1).font = { bold: true };

            data.forEach((rowData: any) => {
              const row = exportColumns.map((col) => {
                if (col.key === 'assignee') {
                  if (Array.isArray(rowData.assignee)) {
                    return rowData.assignee.map((a: any) => a.assignee_name).join(', ');
                  }
                  return rowData.assignee?.assignee_name || '--';
                }
                return rowData[col.key];
              });

              sheet.addRow(row);
            });
            // Save Excel file
            const buffer = await workbook.xlsx.writeBuffer();
            const date = moment(new Date()).format(STANDARD_APP_DATE_FORMAT);
            FileServer.saveAs(new Blob([buffer]), `Task-list-${date}.xlsx`);
          }
        }
      )
    );
  };
  const realStatusValues = statusOptions
    .filter((opt) => opt.value !== '-1' && opt.value !== 'ALL_EXCEPT_COMPLETED')
    .map((opt) => opt.value);

  const allExceptCompletedValues = statusOptions
    .filter(
      (opt) =>
        opt.value !== '-1' && opt.value !== 'ALL_EXCEPT_COMPLETED' && opt.value !== 'COMPLETED'
    )
    .map((opt) => opt.value);

  const handleStatusChange = (selectedValues: string[]) => {
    const lastSelected = selectedValues[selectedValues.length - 1];

    const filteredValues = selectedValues.filter((v) => v !== '-1' && v !== 'ALL_EXCEPT_COMPLETED');
    const isAllSelected =
      realStatusValues.every((v) => filteredValues.includes(v)) &&
      filteredValues.length === realStatusValues.length;

    if (lastSelected === '-1') {
      if (isAllSelected) {
        // 👇 Already selected all → Deselect all
        handleOtherProperties('status')([]);
      } else {
        // 👇 Not all selected → Select all real statuses
        handleOtherProperties('status')(realStatusValues);
      }
    } else if (lastSelected === 'ALL_EXCEPT_COMPLETED') {
      // 👇 User selected "All except completed" → Select all statuses except COMPLETED
      handleOtherProperties('status')(allExceptCompletedValues);
    } else {
      // 👇 User selected/deselected individual items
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
        selectedDate = moment().format('YYYY-MM-DD'); // always today
      } else {
        selectedDate = moment().add(1, 'day').format('YYYY-MM-DD'); // always tomorrow
      }

      const currentDate = flagDialog.task.schedule_date;

      if (currentDate !== selectedDate) {
        // normal update
        handleRowUpdate(flagDialog.rowIndex, 'schedule_date', selectedDate);
      } else {
        // force update if date is same
        handleRowUpdate(flagDialog.rowIndex, 'schedule_date', '');
        setTimeout(() => {
          handleRowUpdate(flagDialog.rowIndex, 'schedule_date', selectedDate);
        }, 0);
      }

      // Close the dialog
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

  const taskListProps: IDataTableV2Props = {
    isPagination: true,
    // totalRecords: totalRecords,
    rowsPerPageOptions: pagination.rowsInPerPage,
    extraFetchFactor: pagination.extraFetchFactor,
    isDataLoading: loading !== ILoadState.succeeded,
    uniqueRowKeyName: 'task_uuid',
    tableCommandBarProps: {
      customCommandBar: (
        // command bar filters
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
                  onChange={(e: any) => {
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
                          {/* <Close fontSize="small" /> */}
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
                {/* <ProjectAutoSearchV2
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
                /> */}
              </Grid>
              <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
                <TaskCategoryAutoSeach
                  label="Categories"
                  // labelId="categories"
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
                {/* <UserAutoSearchMultiSelect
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
                    setOtherCustomStateProperties(
                      'project_manager_uuid',
                      newValue.user_uuid as string
                    );
                  }}
                  placeholder="Select Manager"
                /> */}
              </Grid>
              <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>
                {/* <UserAutoSearchMultiSelectPopover
                  // mode="button"
                  // buttonLabel="Assignee"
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
                  // iconMode={true}
                  placeholder="Assignee"
                /> */}
              </Grid>
              {/* <Grid item xs={12} sm={12} md={4} lg={3} xl={2}>

              </Grid> */}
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
                  {/* <FilterAltOffIcon /> */}
                </IconButton>
              </Tooltip>
            </Box>
          </Stack>
          {/* <Stack
            direction={"row"}
            alignItems={"center"}
            spacing={1}
            width={"100%"}
          >
            <Grid container spacing={2}>

            </Grid>
          </Stack> */}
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
                        onChange={(e: any) => {
                          if (e.target.checked) {
                            handleOtherProperties('schedule_date')(
                              moment(new Date()).format('YYYY-MM-DD')
                            );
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
                      onChange={(e: any) => handleOtherProperties('schedule_date')(e.target.value)}
                    />
                  )}
                </Box>
              );
            },
          },
          // {
          //   key: "view",
          //   onRender: () => {
          //     return (
          //       <FormControlLabel
          //         control={
          //           <CustomSwitch
          //             checked={dialogv2}
          //             onChange={() => {
          //               setDialogV2(!dialogv2);
          //             }}
          //             name="gilad"
          //           />
          //         }
          //         label="V2 Version"
          //       />
          //     );
          //   },
          // },
          {
            key: 'myTask',
            onRender: () => {
              return (
                <Button
                  variant="contained"
                  size="small"
                  color={isCurrentUserAssigned ? 'primary' : 'primary'}
                  onClick={() => {
                    if (isCurrentUserAssigned) {
                      // Remove current user from assignee list
                      setAssignTo(
                        assignTo.filter((assignee) => assignee.assignee_uuid !== user.user_uuid)
                      );
                    } else {
                      // Add current user to assignee list
                      setAssignTo([
                        ...assignTo,
                        {
                          assignee_uuid: user.user_uuid,
                          assignee_name: user.first_name + ' ' + user.last_name,
                          assignee_email: user.email,
                        },
                      ]);
                    }
                  }}
                >
                  {isCurrentUserAssigned ? 'My Tasks' : 'My Tasks'}
                </Button>
              );
            },
          },
          {
            key: 'download',
            onRender: (masterColumns: any) => {
              return (
                <>
                  <Tooltip title="Download">
                    <Button
                      variant="contained"
                      color="primary"
                      onClick={handleExportClick(masterColumns)}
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
                </>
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
                <Stack direction={'row'} spacing={1}>
                  <Button
                    variant="contained"
                    size="medium"
                    onClick={handleToggleScheduleTaskOne}
                    startIcon={<AddOutlined />}
                  >
                    Create Task
                  </Button>
                </Stack>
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
        onRowCellRender: (value, row: ITaskListItem) => {
          const hasSubtasks = row.is_expanded === 1;

          // console.log(
          //   "Task:",
          //   row.title,
          //   "is_expanded:",
          //   row.is_expanded,
          //   "Has subtasks:",
          //   hasSubtasks,
          // );
          return (
            <StandardTableActions
              status={row.status as 'TODO'}
              onDeleteClick={() => {
                handleActiveInactiveItem({ ...row, status: 'ARCHIVE' });
              }}
              onEditClick={() => {
                setSelectedTaskOne(row);
              }}
              onCommentClick={() => {
                setOpenCommentDialog({
                  moduleUUID: row.task_uuid as string,
                  contentName: row.title as string,
                });
              }}
              onViewDetails={() => {
                setOpenTaskCategoryDetailsDialog(row.category_uuid ? row.category_uuid : 'N/A');
              }}
              otherActions={
                hasSubtasks
                  ? [
                      {
                        icon: AddTaskIcon,
                        onClick: () => {
                          console.log('Opening subtasks dialog for:', row.title);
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
        onRowCellRender: (value, row: ITaskListItem) => {
          const rowIndex = value.column.rowIndex;
          return (
            <TaskStatusPopover
              status={row.status}
              size="medium"
              options={TASK_STATUS_OPTIONS}
              onChange={(val) => handleRowUpdate(rowIndex, "status", val)}
            />
          );
        },
      },
      // {
      //   key: "schedule_status",
      //   headerName: "Flag",
      //   fieldName: "schedule_status",
      //   width: "120px",
      //   renderType: DataTableV2RowRenderType.CHIP_WARNING,
      //   onRowCellRender: (value, row: ITaskListItem) => {
      //     return <StatusRenderer status={row.schedule_status} size="medium" />;
      //   },
      // },
      {
        key: 'title',
        headerName: 'Title',
        fieldName: 'title',
        width: '250px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: ITaskListItem) => {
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
              {/* <StatusRenderer status={row.schedule_status}  size="medium"/> */}
            </Box>
          );
        },
      },

      {
        key: 'assignee.assignee_name',
        headerName: 'Assignee',
        fieldName: 'assignee.assignee_name',
        width: '200px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: ITaskListItem) => {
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
        onRowCellRender: (value, row: ITaskListItem) => {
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
        onRowCellRender: (value, row: ITaskListItem) => {
          return <CustomChip color="info" content={row.category_name || '--'} size="small" />;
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
        onRowCellRender: (value, row: ITaskListItem) => {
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
        onRowCellRender: (value, row: ITaskListItem) => {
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
        onRowCellRender: (value, row: ITaskListItem) => {
          const projectManager = row.project_manager;

          if (!projectManager) {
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
        onRowCellRender: (value, row: ITaskListItem) => {
          return <Typography>{formatDate(row.create_ts || '')}</Typography>;
        },
      },
    ],
    rows: list,
    onPageChange: onPageChange,
    onRowsPerPageChange: onRowsPerPageChange,
    // mobileColumns: [],
  };

  useEffect(() => {
    fetchList();
  }, [
    company.customer_uuid,
    pagination,
    dateState.dates,
    searchState,
    assignTo.map((assignee) => assignee.assignee_uuid).join(','),
    debouncedSearchName,
  ]);

  useEffect(() => {
    return () => {
      dispatch(clearScheduleTaskState());
    };
  }, []);

  return (
    <DashboardContent metaTitle="Task List">
      {/* <CustomBreadcrumbs
        heading="Tasks List"
        links={[{ name: 'Tasks', href: paths.dashboard.users }, { name: 'Task List' }]}
        action={
          <ButtonWithWriteAccess
            module={MODULE_KEYS.USERS}
            component={RouterLink}
            onClick={handleToggleScheduleTaskOne}
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
          >
            Create New Task
          </ButtonWithWriteAccess>
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      /> */}

      <DataTableV2 {...taskListProps} />

      {selectedTaskOne && (
        <ManageTaskDialog
          task={selectedTaskOne}
          onAdd={handleAddTaskOne}
          onClose={() => setSelectedTaskOne(null)}
          setLoading={setSaveLoading}
        />
      )}
      {/* TODO: CommentFieldRightPanel component needs to be created */}
      {/* {openCommentDialog && (
        <CommentFieldRightPanel
          open={true}
          moduleUUID={openCommentDialog.moduleUUID}
          contentName={openCommentDialog.contentName}
          moduleName="TASK"
          onClose={() => setOpenCommentDialog(null)}
        />
      )} */}
      {openTaskCategoryDetailsDialog && (
        <TaskCategoryDetailsDialog
          open={true}
          categoryUUID={openTaskCategoryDetailsDialog}
          onClose={() => setOpenTaskCategoryDetailsDialog(null)}
        />
      )}
      {subtaskDialog.open && subtaskDialog.task && (
        <ManageTaskDialog
          task={subtaskDialog.task}
          onAdd={() => {
            console.log('Subtask added');
            setSubtaskDialog({ open: false, task: null });
            fetchList();
          }}
          onClose={() => setSubtaskDialog({ open: false, task: null })}
          setLoading={setSaveLoading}
        />
      )}

      {saveLoading && <LoadingDialog open={saveLoading} />}
      <LoadingDialog open={saveLoading} />

      {/* Flag Date Selection Dialog */}
      <Dialog open={flagDialog.open} onClose={handleFlagDialogClose} maxWidth="xs" fullWidth>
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

      {/* Assignee Popover */}
      <Popover
        open={assigneePopover.open}
        anchorEl={assigneePopover.anchorEl}
        onClose={handleAssigneePopoverClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
      >
        <Box sx={{ p: 2, minWidth: 200 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            Assignees
          </Typography>
          {assigneePopover.assignees.length > 0 ? (
            <Stack spacing={1}>
              {assigneePopover.assignees.map((assignee: IAssignee) => (
                <Box
                  key={assignee.assignee_uuid}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <Avatar
                    sx={{
                      bgcolor: getRandomColors(assignee.assignee_name),
                      width: 24,
                      height: 24,
                      fontSize: 10,
                    }}
                  >
                    {getBothInitials(assignee.assignee_name)}
                  </Avatar>
                  <Typography variant="body2">{assignee.assignee_name}</Typography>
                </Box>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No assignees
            </Typography>
          )}
        </Box>
      </Popover>
    </DashboardContent>
  );
};

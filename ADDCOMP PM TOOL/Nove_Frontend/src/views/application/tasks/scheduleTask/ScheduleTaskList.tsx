import { useNavigate } from 'react-router-dom';
import { useDispatchWrapper } from 'src/hooks';
import { useSelector } from 'react-redux';
import { IStoreState } from 'src/redux/initialStoreState';
import React, { useEffect, useState } from 'react';
// TODO: scheduleTask redux module needs to be created
// import { IScheduleTask } from 'src/redux/child-reducers/scheduleTask.types';
import { useDateFilter } from 'src/mui-components/TableV1/hooks/useDateFilter';
import {
  IDataTableProps,
  MobileLogoRenderType,
  RenderType,
} from 'src/mui-components/TableV1/interfaces/IDataTableProps';
import { LoadState, MODULE_IDS } from 'src/constants/enums';
import { CustomSelect } from 'src/mui-components/formsComponents';
import { Avatar, Box, Button, MenuItem, Typography } from '@mui/material';
import { DateFilterDropdown } from 'src/mui-components/TableV1/components/DateFilterDropdown/DateFilterDropdown';
import { CustomDatePicker } from 'src/mui-components/formsComponents/CustomDatePicker';
import moment from 'moment';
import { CSVExportPlugin, RefreshPlugin, SearchPlugin } from 'src/mui-components/TableV1/plugins';
import {
  StatusRenderer,
  TaskStatusRenderer,
} from 'src/mui-components/ActiveInActiveStatus/ActiveInActiveStatus';
// TODO: scheduleTask redux module needs to be created
// import {
//   clearScheduleTaskState,
//   fetchScheduleTaskListAsync,
//   upsertScheduleTaskAsync,
// } from 'src/redux/child-reducers/scheduleTaskActions';
import { PageContainer } from 'src/components/container/PageContainer';
import { StandardCard } from 'src/components/Cards';
import { DataTable } from 'src/mui-components/TableV1/DataTable';
import { ManageScheduleTask } from './ManageScheduleTask';
// TODO: scheduleTask redux module needs to be created
// import { initialScheduleTask } from 'src/redux/child-reducers/defaultState';

// Temporary placeholder until scheduleTask module is created
type IScheduleTask = any;
const initialScheduleTask = null;
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import LoadingDialog from 'src/mui-components/Dialogs/LoadingDialog';
import { CustomChip } from 'src/mui-components/CustomChip';
import { TaskCategoryDetailsDialog } from '../TaskCategoryDetails/TaskCategoryDetails';
import { RoleBasedCustomButton } from 'src/security/RoleBasedComponents/RoleBasedCustomButton/RoleBasedCustomButton';

export const ScheduleTaskList: React.FC = () => {
  const navigate = useNavigate();

  const dispatch = useDispatchWrapper();
  const [selectedTask, setSelectedTask] = React.useState<IScheduleTask | null>(null);
  const [saveLoading, setSaveLoading] = React.useState<boolean>(false);
  const [openTaskCategoryDetailsDialog, setOpenTaskCategoryDetailsDialog] = useState<string | null>(
    null
  );

  // TODO: scheduleTask redux module needs to be created
  // const { list, totalRecords, loading } = useSelector(
  //   (storeState: IStoreState) => storeState.scheduleTask
  // );
  const list: any[] = [];
  const totalRecords = 0;
  const loading = LoadState.NotStarted;

  const [status, setStatus] = useState<IScheduleTask['status'] | '-1'>('TODO');
  const [searchColumns, setSearchColumns] = useState<string[]>(['title']);
  const [search, setSearch] = useState<string>('');
  const [pagination, setPagination] = useState<{
    pageNumber: number;
    rowsPerPage: number;
  }>({ pageNumber: 1, rowsPerPage: 10 });
  const { date, type, handleDateSelectChange, dateDropdownList, setDate } = useDateFilter({
    defaultType: 'allTimes',
  });

  const handleToggleScheduleTask = () => {
    setSelectedTask(initialScheduleTask);
  };

  // handle delete/ active an item from list
  const handleActiveInactiveItem = (data: IScheduleTask) => {
    dispatch(
      upsertScheduleTaskAsync({ ...data, type: 'Project' }, (isSuccess) => {
        if (isSuccess) {
          fetchList();
        }
        setSelectedTask(null);
        setSaveLoading(false);
      })
    );
  };

  const handleAddScheduleTask = (scheduleTask: IScheduleTask, file: any) => {
    setSaveLoading(true);
    dispatch(
      upsertScheduleTaskAsync({ ...scheduleTask, type: 'Project' }, (isSuccess) => {
        if (isSuccess) {
          dispatch(
            showMessage({
              displayAs: 'snackbar',
              message: 'Task updated successfully.',
              type: 'success',
            })
          );
        }
        setSaveLoading(false);
        setSelectedTask(null);
        fetchList();
      })
    );
  };
  const scheduleTaskProps: IDataTableProps = {
    isPagination: true,
    totalRecords: totalRecords,
    rowsPerPageOptions: pagination.rowsPerPage,
    isDataLoading: loading !== LoadState.Loaded,
    uniqueRowKeyName: 'id',
    tableCommandBarProps: {
      leftItems: {
        customPlugins: [
          {
            key: 'status',
            onRender: () => (
              <CustomSelect
                sx={{ minWidth: '120px' }}
                value={status}
                onChange={(e: any) => setStatus(e.target.value as 'TODO')}
              >
                <MenuItem value="-1">All Status</MenuItem>
                <MenuItem value="TODO">Todo</MenuItem>
              </CustomSelect>
            ),
          },
          {
            key: 'byDate',
            onRender: () => (
              <DateFilterDropdown
                value={type}
                options={dateDropdownList}
                onChange={handleDateSelectChange}
              />
            ),
          },
          {
            key: 'fromDate',
            onRender: () =>
              type === 'custom' ? (
                <CustomDatePicker
                  sx={{ minWidth: '150px' }}
                  value={date.fromDate}
                  onChange={(newValue) => {
                    const newDate = moment(newValue).format('YYYY-MM-DD');
                    setDate({ ...date, fromDate: newDate });
                  }}
                />
              ) : (
                <></>
              ),
          },
          {
            key: 'toDate',
            onRender: () =>
              type === 'custom' ? (
                <CustomDatePicker
                  sx={{ minWidth: '150px' }}
                  value={date.toDate}
                  onChange={(newValue) => {
                    const newDate = moment(newValue).format('YYYY-MM-DD');
                    setDate({ ...date, toDate: newDate });
                  }}
                />
              ) : (
                <></>
              ),
          },
          {
            key: 'csvExport',
            onRender: (columns, items) => (
              <CSVExportPlugin columns={columns} items={items} filePrefixName="Report" />
            ),
          },
          {
            key: 'refresh',
            onRender: () => <RefreshPlugin onClick={fetchList} />,
          },
        ],
      },
      rightItems: {
        plugins: {},
        customPlugins: [
          {
            key: 'search',
            onRender: () => {
              return (
                <SearchPlugin
                  selectedDropdownValue={searchColumns}
                  dropdownOptions={[
                    { label: 'Priority', value: 'priority' },
                    { label: 'Title', value: 'title' },
                    { label: 'Project Name', value: 'type_name' },
                    { label: 'Project Manager', value: 'project_manager' },
                    { label: 'Task Category', value: 'category_name' },
                    { label: 'Assign to', value: 'assigned_to_name' },
                  ]}
                  onDropdownChange={(value) => setSearchColumns(value)}
                  onChange={(newValue) => {
                    setSearch(newValue);
                  }}
                />
              );
            },
          },
        ],
      },
    },
    mobileLogo: {
      type: MobileLogoRenderType.reactNode,
      onMobileLogoRender: (data: any) => {
        return (
          <Avatar
            sx={{
              width: 45,
              height: 45,
              color: '#fff',
              ml: '-8px',
              mr: 2,
            }}
          ></Avatar>
        );
      },
    },
    columns: [
      {
        key: 'view',
        headerName: 'Actions',
        fieldName: '',
        renderType: RenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IScheduleTask) => {
          return (
            <StandardTableActions
              status={row.status as 'TODO'}
              onDeleteClick={() => {
                handleActiveInactiveItem({ ...row, status: 'ARCHIVE' });
              }}
              onEditClick={() => {
                setSelectedTask(row);
              }}
              onViewDetails={() => {
                setOpenTaskCategoryDetailsDialog(row.category_uuid ? row.category_uuid : 'N/A');
              }}
            />
          );
        },
      },
      {
        key: 'status',
        headerName: 'Status',
        fieldName: 'status',
        exportCellWidth: 30,
        renderType: RenderType.CHIP_WARNING,
        onRowCellRender: (value, row: IScheduleTask) => {
          return <StatusRenderer status={row.status} />;
        },
      },
      {
        key: 'priority',
        headerName: 'Priority',
        fieldName: 'priority',
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IScheduleTask) => {
          return <TaskStatusRenderer status={row.priority} />;
        },
      },
      {
        key: 'title',
        headerName: 'Title',
        fieldName: 'title',
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
      },
      {
        key: 'type_name',
        headerName: 'Project Name',
        fieldName: 'type_name',
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
      },
      {
        key: 'project_manager',
        headerName: 'Project Manager',
        fieldName: 'project_manager',
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
      },
      {
        key: 'category_name',
        headerName: 'Task Category',
        fieldName: 'category_name',
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IScheduleTask) => {
          return <CustomChip color="info" content={row.category_name || '--'} size="small" />;
        },
      },
      {
        key: 'assigned_to_name',
        headerName: 'Assign to',
        fieldName: 'assigned_to_name',
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
      },
      {
        key: 'task_type',
        headerName: 'Task Type',
        fieldName: 'task_type',
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
      },
      {
        key: 'task_details',
        headerName: 'Schedule Details',
        fieldName: 'task_details',
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
      },
    ],
    items: list,
    onPageChange: (newPageNumber: number) => {
      setPagination({ ...pagination, pageNumber: newPageNumber });
    },
    onRowsPerPageChange: (pageNumber: number, rowsPerPage: number) => {
      setPagination({
        pageNumber: pageNumber,
        rowsPerPage: rowsPerPage,
      });
    },
  };
  const fetchList = () => {
    dispatch(
      fetchScheduleTaskListAsync({
        status: status,
        page: pagination.pageNumber,
        rowsPerPage: pagination.rowsPerPage,
        columns: searchColumns,
        value: search,
        fromDate: date.fromDate,
        toDate: date.toDate,
      })
    );
  };

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination, date, status, search, date]);

  useEffect(() => {
    return () => {
      dispatch(clearScheduleTaskState());
    };
  }, []);
  return (
    <PageContainer title="Schedule Task list" description="this is inner page">
      <StandardCard>
        <Box
          display={'flex'}
          justifyContent={'space-between'}
          sx={{
            mx: 5,
            my: 2,
          }}
        >
          <Typography variant="h2" fontWeight={'700'}>
            Schedule Task List
          </Typography>
          <RoleBasedCustomButton
            moduleId={MODULE_IDS.SCHEDULE_TASK}
            variant="contained"
            onClick={handleToggleScheduleTask}
          >
            Schedule a Task
          </RoleBasedCustomButton>
        </Box>

        <DataTable {...scheduleTaskProps} />
      </StandardCard>
      {selectedTask && (
        <ManageScheduleTask
          task={selectedTask}
          onAdd={handleAddScheduleTask}
          onClose={() => setSelectedTask(null)}
        />
      )}
      {openTaskCategoryDetailsDialog && (
        <TaskCategoryDetailsDialog
          open={true}
          categoryUUID={openTaskCategoryDetailsDialog}
          onClose={() => setOpenTaskCategoryDetailsDialog(null)}
        />
      )}
      <LoadingDialog open={saveLoading} />
    </PageContainer>
  );
};

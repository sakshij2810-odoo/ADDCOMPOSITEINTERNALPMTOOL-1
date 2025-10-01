/* eslint-disable react-hooks/exhaustive-deps */
import type { IStoreState } from 'src/redux';
import type { IDailyTask, ITask } from 'src/redux/child-reducers/tasks';
import type { IDataTableV2Props } from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';

import React from 'react';
import { Avatar, AvatarGroup, Box, Button, Chip, Stack, Tooltip, Typography } from '@mui/material';
import { PlayArrow, CheckCircle, Cancel, Flag } from '@mui/icons-material';

import { main_app_routes } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { ILoadState } from 'src/redux/store.enums';
import { DashboardContent } from 'src/layouts/dashboard';
import { useAppDispatch, useAppSelector } from 'src/redux';
import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import { DataTableV2RowRenderType } from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
import {
  fetchDailyTasks,
  startDailyTask,
  completeDailyTask,
  deleteDailyTask,
  DailyTaskStatus,
  TaskPriority,
} from 'src/redux/child-reducers/tasks';

import { Iconify } from 'src/components/iconify';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { useRouter } from 'src/routes/hooks';
import { useBoolean } from 'src/hooks/use-boolean';
import { ButtonWithWriteAccess } from 'src/security/components/ButtonWithWriteAccess';
import { MODULE_KEYS } from 'src/constants/enums';

import { ManageSingleDailyTask } from './ManageSingleDailyTask';
import { TaskStatusPopover } from './components/TaskStatusPopover';
import { formatDate } from 'src/helpers';
import moment from 'moment';

const DailyTasksTable = () => {
  const [pagination, setPagination] = React.useState({
    pageNumber: 1,
    rowsPerPage: 50,
  });

  const router = useRouter();
  const openCreateTaskDialog = useBoolean(false);
  const [selectedTask, setSelectedTask] = React.useState<IDailyTask | null>(null);

  const dispatch = useAppDispatch();
  const { dailyTasks } = useAppSelector((storeState: IStoreState) => storeState.tasks.dailyTasks);

  const {
    state: { dateState, searchState, tabs, columnsConfig },
    setDateState,
    setSelectedTab,
    setTableTabs,
    setSearchState,
    setColumnVisibility,
  } = useTableV2State({
    filtersInitialState: {
      defaultDateRange: 'today',
      selectedTab: DailyTaskStatus.PENDING,
    },
  });

  const fetchList = () => {
    dispatch(
      fetchDailyTasks({
        page: pagination.pageNumber,
        limit: pagination.rowsPerPage,
        date: dateState.dates.fromDate,
        status: tabs.selectedTab as DailyTaskStatus,
      })
    );
  };

  React.useEffect(() => {
    fetchList();
  }, [pagination, dateState.dates, tabs.selectedTab, searchState]);

  React.useEffect(() => {
    // Set up status tabs
    setTableTabs([
      { label: 'All', value: '-1' },
      { label: 'Pending', value: DailyTaskStatus.PENDING },
      { label: 'In Progress', value: DailyTaskStatus.IN_PROGRESS },
      { label: 'Completed', value: DailyTaskStatus.COMPLETED },
      { label: 'Cancelled', value: DailyTaskStatus.CANCELLED },
    ]);
  }, []);

  const handleStartTask = (taskId: string) => {
    dispatch(
      startDailyTask(taskId, () => {
        fetchList();
      })
    );
  };

  const handleCompleteTask = (taskId: string) => {
    dispatch(
      completeDailyTask(taskId, undefined, undefined, () => {
        fetchList();
      })
    );
  };

  const handleDeleteTask = (taskId: string) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      dispatch(
        deleteDailyTask(taskId, () => {
          fetchList();
        })
      );
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return 'error';
      case TaskPriority.HIGH:
        return 'warning';
      case TaskPriority.MEDIUM:
        return 'info';
      case TaskPriority.LOW:
        return 'default';
      default:
        return 'default';
    }
  };

  const getStatusColor = (status: DailyTaskStatus) => {
    switch (status) {
      case DailyTaskStatus.PENDING:
        return 'default';
      case DailyTaskStatus.IN_PROGRESS:
        return 'primary';
      case DailyTaskStatus.COMPLETED:
        return 'success';
      case DailyTaskStatus.CANCELLED:
        return 'error';
      default:
        return 'default';
    }
  };

  const dailyTasksTableProps: IDataTableV2Props = {
    uniqueRowKeyName: 'id',
    extraFetchFactor: 1,
    isPagination: true,
    totalRecords: dailyTasks.total,
    rowsPerPageOptions: pagination.rowsPerPage,
    isDataLoading: dailyTasks.loading === ILoadState.loading,
    tableCommandBarProps: {
      preDefinedPlugins: {
        dateFilter: {
          state: dateState,
          onChange: setDateState,
        },
        search: {
          state: searchState,
          onChange: setSearchState,
        },
        columnVisibility: {
          columnVisibility: columnsConfig.columnVisibility,
          onChange: setColumnVisibility,
        },
        refresh: {
          onClick: fetchList,
        },
      },
      leftItems: {
        customPlugins: [
          <ButtonWithWriteAccess
            key="create"
            moduleKey={MODULE_KEYS.TASKS}
            variant="contained"
            startIcon={<Iconify icon="eva:plus-fill" />}
            onClick={openCreateTaskDialog.onTrue}
          >
            New Task
          </ButtonWithWriteAccess>,
        ],
      },
      rightItems: {
        customPlugins: [],
      },
    },

    masterColumns: [
      {
        key: 'actions',
        headerName: 'Actions',
        fieldName: '',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        width: '90px',
        isFirstColumnSticky: true,
        onRowCellRender: (value, row: IDailyTask) => (
          <StandardTableActions
            onEditClick={() => {
              router.push(`${main_app_routes.app.tasks.root}/manage/${row.id}`);
            }}
            onDeleteClick={() => handleDeleteTask(row.id)}
          />
        ),
      },
      {
        key: 'status',
        headerName: 'Status',
        fieldName: 'status',
        enableSorting: true,
        width: '130px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IDailyTask) => (
          <Chip
            label={row.status}
            size="small"
            color={getStatusColor(row.status)}
            variant="filled"
          />
        ),
      },
      {
        key: 'task_title',
        headerName: 'Task Title',
        fieldName: 'task.title',
        enableSorting: true,
        width: '250px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IDailyTask) => (
          <Box>
            <Typography variant="body2" fontWeight={600}>
              {row.task?.title || '-'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {row.task?.description || ''}
            </Typography>
          </Box>
        ),
      },
      {
        key: 'priority',
        headerName: 'Priority',
        fieldName: 'task.priority',
        enableSorting: true,
        width: '110px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IDailyTask) => (
          <Chip
            label={row.task?.priority || 'MEDIUM'}
            size="small"
            color={getPriorityColor(row.task?.priority || 'MEDIUM')}
            icon={<Flag />}
          />
        ),
      },
      {
        key: 'task_type',
        headerName: 'Type',
        fieldName: 'task.taskType',
        enableSorting: true,
        width: '140px',
        renderType: DataTableV2RowRenderType.TEXT,
      },
      {
        key: 'project',
        headerName: 'Project',
        fieldName: 'task.project.name',
        enableSorting: true,
        width: '180px',
        renderType: DataTableV2RowRenderType.TEXT,
      },
      {
        key: 'date',
        headerName: 'Date',
        fieldName: 'date',
        enableSorting: true,
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IDailyTask) => (
          <Typography variant="body2">
            {moment(row.date).format('MMM DD, YYYY')}
          </Typography>
        ),
      },
      {
        key: 'time_spent',
        headerName: 'Time Spent',
        fieldName: 'timeSpentMinutes',
        enableSorting: true,
        width: '120px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IDailyTask) => (
          <Typography variant="body2">
            {row.timeSpentMinutes ? `${row.timeSpentMinutes} min` : '-'}
          </Typography>
        ),
      },
      {
        key: 'started_at',
        headerName: 'Started At',
        fieldName: 'startedAt',
        enableSorting: true,
        width: '140px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IDailyTask) => (
          <Typography variant="body2">
            {row.startedAt ? moment(row.startedAt).format('hh:mm A') : '-'}
          </Typography>
        ),
      },
      {
        key: 'completed_at',
        headerName: 'Completed At',
        fieldName: 'completedAt',
        enableSorting: true,
        width: '140px',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IDailyTask) => (
          <Typography variant="body2">
            {row.completedAt ? moment(row.completedAt).format('hh:mm A') : '-'}
          </Typography>
        ),
      },
      {
        key: 'quick_actions',
        headerName: 'Quick Actions',
        fieldName: '',
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        width: '150px',
        onRowCellRender: (value, row: IDailyTask) => (
          <Stack direction="row" spacing={1}>
            {row.status === DailyTaskStatus.PENDING && (
              <Tooltip title="Start Task">
                <Button
                  size="small"
                  variant="outlined"
                  color="primary"
                  onClick={() => handleStartTask(row.id)}
                  startIcon={<PlayArrow />}
                >
                  Start
                </Button>
              </Tooltip>
            )}
            {row.status === DailyTaskStatus.IN_PROGRESS && (
              <Tooltip title="Complete Task">
                <Button
                  size="small"
                  variant="outlined"
                  color="success"
                  onClick={() => handleCompleteTask(row.id)}
                  startIcon={<CheckCircle />}
                >
                  Complete
                </Button>
              </Tooltip>
            )}
          </Stack>
        ),
      },
    ],
    data: dailyTasks.data || [],
    onPaginationChange: setPagination,
    pagination: pagination,
  };

  return (
    <DashboardContent maxWidth="xl">
      <CustomBreadcrumbs
        heading="Daily Tasks"
        links={[
          { name: 'Dashboard', href: main_app_routes.app.root },
          { name: 'Tasks', href: main_app_routes.app.tasks.root },
          { name: 'Daily Tasks' },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <DataTableV2
        {...dailyTasksTableProps}
        tabs={{
          tabs: tabs.tabs,
          selectedTab: tabs.selectedTab,
          onTabChange: setSelectedTab,
        }}
      />

      {openCreateTaskDialog.value && (
        <ManageSingleDailyTask
          open={openCreateTaskDialog.value}
          onClose={() => {
            openCreateTaskDialog.onFalse();
            fetchList();
          }}
        />
      )}
    </DashboardContent>
  );
};

export default DailyTasksTable;

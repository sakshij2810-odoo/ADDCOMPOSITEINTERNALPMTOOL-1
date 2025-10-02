import { Box, Grid, MenuItem, Stack } from '@mui/material';
import React, { useState } from 'react';
import { DragDropContext, Draggable, Droppable } from 'react-beautiful-dnd';
import { BoardCard } from '../components/BoardCard/BoardCard';
import { BoardCardHeader } from '../components/BoardCardHeader/BoardCardHeader';
// import { formatDate } from "../../../../helpers";
import { useSelector } from 'react-redux';
import { StandardCard } from '../../../../components/Cards';
import { PageContainer } from '../../../../components/container/PageContainer';
import { Dialog } from '../../../../components/Dialogs/Dialog';
import { PageLoader } from '../../../../components/PageLoader/PageLoader';
import { LoadState } from '../../../../constants/enums';
import { useDispatchWrapper } from '../../../../hooks';
import { IStoreState } from '../../../../redux/initialStoreState';
import { showMessage } from '../../../../redux/messages/messagesActions';
import {
  ITaskBaord,
  ITaskBoardItem,
  initialTaskBoardState,
} from '../../../../redux/taskBoard/taskBoard.types';
import {
  fetchTaskbaordAsync,
  fetchTaskboardSuccess,
  getTaskCount,
  upsertTaskBoardAsync,
} from '../../../../redux/taskBoard/taskBoardActions';
import { TimeTakenDialog } from './TimeTakenDialog';
import { CustomSelect } from '../../../../components/formsComponents';
import { CustomDatePicker } from '../../../../components/formsComponents/CustomDatePicker';
import moment from 'moment';
import { useDateFilter } from '../../../../components/Table/hooks/useDateFilter';
import { UsersAutoSearch } from '../../../../components/AutoCompleteSearches/UsersAutoSearch';
import { DateFilterDropdown } from '../../../../components/Table/components/DateFilterDropdown/DateFilterDropdown';
import { RefreshPlugin } from '../../../../components/Table/plugins';
import { useLocation } from 'react-router-dom';
import { useBillingCompanyContext } from '../../../../providers';
import { ProjectAutoSearch } from '../../../../components/AutoCompleteSearches/ProjectAutoSearch/ProjectAutoSearch';

export const boardOptions = {
  containerClass: 'board',
  layoutDuration: 400,
  dragEnabled: true,
  dragSortHeuristics: {
    sortInterval: 0,
  },
  // It's possible to drag the column only
  // by clicking on the header.
  dragStartPredicate: {
    handle: '.board-column-header',
  },
};

export const Board: React.FC = () => {
  const { data: tasksBoardData, loading } = useSelector(
    (storeState: IStoreState) => storeState.taskBoard
  );
  const [taskBoardState, setTaskBoardState] = useState<ITaskBaord>(initialTaskBoardState['data']);
  const dispatch = useDispatchWrapper();
  const { comapny } = useBillingCompanyContext();
  const billing_company_uuid = comapny.customer_uuid;
  const location = useLocation();
  const taskStatus = location.state?.status || '-1';

  const [searchColumns, setSearchColumns] = useState<string[]>(['assigned_to_name']);
  const [openEdit, setOpenEdit] = React.useState<ITaskBoardItem | null>(null);
  const [status, setStatus] = React.useState<ITaskBaord['status'] | '-1'>('-1');
  const [selectedProject, setSelectedProject] = React.useState({
    project_name: '',
    project_uuid: '',
  });

  React.useEffect(() => {
    setStatus(taskStatus);
  }, [taskStatus]);
  const { date, type, handleDateSelectChange, dateDropdownList, setDate, setType } = useDateFilter({
    defaultType: 'allTimes',
  });
  const [assignTo, setAssignTo] = React.useState({
    name: '',
    uuid: '',
  });
  const [openDeleteTask, setOpenDeleteTask] = React.useState<ITaskBoardItem | null>(null);
  const [taskCount, setTaskCount] = React.useState({
    TODO: 0,
    PROGRESS: 0,
    HOLD: 0,
    COMPLETED: 0,
    ARCHIVE: 0,
  });
  // const [sourceColumn, setSourceColumn] = React.useState<string>()
  // const [destColumn, setDestColumn] = React.useState<string>()
  // const [sourceTasks, setSourceTasks] = React.useState<ITaskBoardItem[]>()
  // const [destTasks, setDestTasks] = React.useState<ITaskBoardItem[]>()
  const customer = useBillingCompanyContext();

  const handleDragEnd = (result: any) => {
    const { source, destination } = result;
    if (!destination) return;

    // Reorder tasks within the same column
    if (source.droppableId === destination.droppableId) {
      const column = destination.droppableId;
      const newTasks = !taskBoardState[column as 'TODO']
        ? []
        : [...taskBoardState[column as 'TODO']];
      const [movedTask] = newTasks.splice(source.index, 1);
      newTasks.splice(destination.index, 0, movedTask);
      dispatch(fetchTaskboardSuccess({ ...taskBoardState, [column]: newTasks }));
      dispatch(upsertTaskBoardAsync(movedTask, 'update', (isSuccess: any) => {}));
    }
    // Move tasks between columns
    else {
      const sourceColumn = source.droppableId;
      const destColumn = destination.droppableId;
      const sourceTasks = !taskBoardState[sourceColumn as 'TODO']
        ? []
        : [...taskBoardState[sourceColumn as 'TODO']];
      const destTasks = !taskBoardState[destColumn as 'TODO']
        ? []
        : [...taskBoardState[destColumn as 'TODO']];
      const [movedTask] = sourceTasks.splice(source.index, 1);
      destTasks.splice(destination.index, 0, movedTask);
      dispatch(
        fetchTaskboardSuccess({
          ...taskBoardState,
          [sourceColumn]: sourceTasks,
          [destColumn]: destTasks,
        })
      );
      dispatch(upsertTaskBoardAsync({ ...movedTask, status: destColumn }, 'update', () => {}));
      if (destination.droppableId === 'COMPLETED') {
        setOpenEdit(movedTask);
      }
    }
  };
  const handleTimeTaken = async (taskToUpdate: ITaskBoardItem) => {
    await dispatch(
      upsertTaskBoardAsync(
        { ...taskToUpdate, status: 'COMPLETED' },
        'update',
        () => {
          // Success callback
          dispatch(
            showMessage({
              message: 'Task completed successfully.',
              type: 'success',
              displayAs: 'snackbar',
            })
          );
        },
        'COMPLETED'
      )
    );

    // Close the time taken dialog
    setOpenEdit(null);
  };

  const handleDelete = (key: string, uuid: string) => () => {
    const tasks = [...taskBoardState[key as 'TODO']];
    const task = tasks.find((x) => x.task_uuid === uuid);
    if (task) {
      // tasks.splice(index, 1);
      // dispatch(
      //   fetchTaskboardSuccess({
      //     ...taskBoardState,
      //     [key]: tasks,
      //   }),
      // );
      setOpenDeleteTask(task);
    }
  };
  const handleDeleteTaskModal = (taskToDelete: ITaskBoardItem) => {
    dispatch(
      upsertTaskBoardAsync(
        { ...taskToDelete, status: 'ARCHIVE' },
        'delete', // need to be modified
        (isSuccess: any) => {
          if (isSuccess) {
            dispatch(
              showMessage({
                message: 'Task removed successully.',
                type: 'success',
                displayAs: 'snackbar',
              })
            );
          }
        },
        taskToDelete.status
      )
    );
    setOpenDeleteTask(null);
  };
  const handleAddNewTask = (key: ITaskBoardItem['status']) => (newtask: ITaskBoardItem) => {
    const tasks = !taskBoardState[key as 'TODO'] ? [] : [...taskBoardState[key as 'TODO']];
    //@ts-ignore
    tasks.splice(0, 0, newtask);
    const finalState = { ...taskBoardState, [key]: tasks };

    console.log('newtask....', newtask);
    dispatch(
      upsertTaskBoardAsync(
        {
          ...newtask,
          status: key,
          type: 'project',
          billing_company_uuid: billing_company_uuid || '',
        },
        'new',
        (isSuccess: any) => {
          dispatch(
            showMessage({
              message: 'Task created successfully.',
              type: 'success',
              displayAs: 'snackbar',
            })
          );
        }
      )
    );
  };

  const fetchList = () => {
    if (customer.comapny.customer_uuid) {
      dispatch(
        fetchTaskbaordAsync(
          {
            status: status,
            columns: searchColumns,
            value: assignTo.name,
            fromDate: date.fromDate,
            toDate: date.toDate,
            projectName: selectedProject.project_name,
          },
          customer.comapny.customer_uuid
        )
      );
    }
  };

  React.useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, status, assignTo, date, selectedProject]);

  // React.useEffect(() => {
  //   dispatch(fetchTaskbaordAsync());
  // }, []);

  React.useEffect(() => {
    setTaskBoardState(tasksBoardData);
  }, [tasksBoardData]);

  // fetch task count

  React.useEffect(() => {
    const fetchTaskCount = async () => {
      const data = await getTaskCount(customer.comapny.customer_uuid || '');
      setTaskCount(data);
    };

    fetchTaskCount();
  }, [tasksBoardData]);

  return (
    <PageLoader loading={loading === LoadState.InProgress}>
      <Grid container spacing={2} sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <Grid item xs={12} md={4}>
          <ProjectAutoSearch
            // label="Filter by Project"
            value={{
              project_name: selectedProject.project_name,
              project_uuid: selectedProject.project_uuid,
            }}
            onSelect={(newValue) => {
              setSelectedProject({
                project_name: newValue.project_name as string,
                project_uuid: newValue.project_uuid as string,
              });
            }}
            placeholder="Select Project"
            sx={{ width: '100%' }}
          />
        </Grid>
        <Grid item xs={12} md={5}>
          <Stack direction="row" mb={2} gap={2}>
            <CustomSelect
              sx={{ minWidth: '120px' }}
              value={status}
              onChange={(e: any) => setStatus(e.target.value as 'TODO')}
            >
              <MenuItem value="-1">All Status</MenuItem>
              <MenuItem value="TODO">Todo</MenuItem>
              <MenuItem value="PROGRESS">Progress</MenuItem>
              <MenuItem value="HOLD">Hold</MenuItem>
              <MenuItem value="COMPLETED">Completed</MenuItem>
            </CustomSelect>
            <Stack direction="row" spacing={2}>
              <DateFilterDropdown
                value={type}
                options={dateDropdownList}
                onChange={handleDateSelectChange}
              />
              {type === 'custom' ? (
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
              )}
            </Stack>
            <Box sx={{ minWidth: '150px' }}>
              <UsersAutoSearch
                value={{
                  name: assignTo.name,
                  uuid: assignTo.uuid,
                }}
                onSelect={(newValue) => {
                  setAssignTo({
                    name: `${newValue.first_name} ${newValue.last_name || ''}`.trim(),
                    uuid: newValue.user_uuid as string,
                  });
                }}
                placeholder="Assign to"
              />
            </Box>
            <RefreshPlugin onClick={fetchList} />
          </Stack>
        </Grid>
      </Grid>
      <PageContainer title={'Task Board'} description="this is inner page">
        <StandardCard sx={{ minHeight: '80vh' }}>
          <DragDropContext onDragEnd={handleDragEnd}>
            <Grid container spacing={2}>
              <Grid item xs={14} md={3}>
                <BoardCardHeader
                  title="TODO"
                  varaint="TODO"
                  onAddClick={handleAddNewTask('TODO')}
                  count={taskCount.TODO || 0}
                />
                <Droppable droppableId="TODO">
                  {(provided: any) => (
                    <Box ref={provided.innerRef} {...provided.droppableProps}>
                      {(taskBoardState.TODO || []).map((task, index: number) => {
                        return (
                          <Draggable
                            key={task.task_uuid}
                            draggableId={(task.task_uuid || '').toString()}
                            index={index}
                          >
                            {(provided: any) => (
                              <Box
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                sx={{ p: 0, m: 0 }}
                              >
                                <BoardCard
                                  varaint="TODO"
                                  task={task}
                                  onDeleteClick={handleDelete('TODO', task.task_uuid as string)}
                                  // onChangeFile={handleFileChange}
                                />
                              </Box>
                            )}
                          </Draggable>
                        );
                      })}
                    </Box>
                  )}
                </Droppable>
              </Grid>
              <Grid item xs={14} md={3}>
                <BoardCardHeader
                  title="In Progress"
                  varaint="PROGRESS"
                  onAddClick={handleAddNewTask('PROGRESS')}
                  count={taskCount.PROGRESS || 0}
                />
                <Droppable droppableId="PROGRESS">
                  {(provided: any) => (
                    <Box ref={provided.innerRef} {...provided.droppableProps}>
                      {(taskBoardState.PROGRESS || []).map((task, index) => {
                        return (
                          <Draggable
                            key={task.task_uuid}
                            draggableId={(task.task_uuid || '').toString()}
                            index={index}
                          >
                            {(provided: any) => (
                              <Box
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                sx={{ p: 0, m: 0 }}
                              >
                                <BoardCard
                                  varaint="PROGRESS"
                                  task={task}
                                  onDeleteClick={handleDelete('PROGRESS', task.task_uuid as string)}
                                />
                              </Box>
                            )}
                          </Draggable>
                        );
                      })}
                    </Box>
                  )}
                </Droppable>
              </Grid>
              <Grid item xs={14} md={3}>
                <BoardCardHeader
                  title="On Hold"
                  varaint="HOLD"
                  onAddClick={handleAddNewTask('HOLD')}
                  count={taskCount.HOLD || 0}
                />
                <Droppable droppableId="HOLD">
                  {(provided: any) => (
                    <Box ref={provided.innerRef} {...provided.droppableProps}>
                      {(taskBoardState.HOLD || []).map((task, index) => {
                        return (
                          <Draggable
                            key={task.task_uuid}
                            draggableId={(task.task_uuid || '').toString()}
                            index={index}
                          >
                            {(provided: any) => (
                              <Box
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                sx={{ p: 0, m: 0 }}
                              >
                                <BoardCard
                                  varaint="HOLD"
                                  task={task}
                                  onDeleteClick={handleDelete('HOLD', task.task_uuid as string)}
                                />
                              </Box>
                            )}
                          </Draggable>
                        );
                      })}
                    </Box>
                  )}
                </Droppable>
              </Grid>
              <Grid item xs={14} md={3}>
                <BoardCardHeader
                  title="Completed"
                  varaint="COMPLETED"
                  onAddClick={handleAddNewTask('COMPLETED')}
                  count={taskCount.COMPLETED || 0}
                />
                <Droppable droppableId="COMPLETED">
                  {(provided: any) => (
                    <Box ref={provided.innerRef} {...provided.droppableProps}>
                      {(taskBoardState.COMPLETED || []).map((task, index) => {
                        return (
                          <Draggable
                            key={task.task_uuid}
                            draggableId={(task.task_uuid || '').toString()}
                            index={index}
                          >
                            {(provided: any) => (
                              <Box
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                sx={{ p: 0, m: 0 }}
                              >
                                <BoardCard
                                  varaint="COMPLETED"
                                  task={task}
                                  onDeleteClick={handleDelete(
                                    'COMPLETED',
                                    task.task_uuid as string
                                  )}
                                />
                              </Box>
                            )}
                          </Draggable>
                        );
                      })}
                    </Box>
                  )}
                </Droppable>
                {/* time taken dialog */}
                {openEdit && (
                  <TimeTakenDialog
                    open={!!openEdit}
                    task={openEdit}
                    onSubmit={handleTimeTaken}
                    onClose={() => setOpenEdit(null)}
                  />
                )}
                {openDeleteTask && (
                  <Dialog
                    title="Are you sure want to delete this task?"
                    size="sm"
                    open={!!openDeleteTask}
                    onClose={() => setOpenDeleteTask(null)}
                    actions={[
                      {
                        type: 'button',
                        label: 'Close',
                        variant: 'text',
                        onClick: () => setOpenDeleteTask(null),
                      },
                      {
                        type: 'submit',
                        label: 'Delete',
                        variant: 'contained',
                        onClick: () => handleDeleteTaskModal(openDeleteTask),
                      },
                    ]}
                  />
                )}
              </Grid>
            </Grid>
          </DragDropContext>
        </StandardCard>
      </PageContainer>
    </PageLoader>
  );
};

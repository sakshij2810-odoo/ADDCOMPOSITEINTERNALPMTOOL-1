import { Box, Grid, MenuItem, Stack } from '@mui/material';
import React, { useState } from 'react';
import { DragDropContext, Draggable, Droppable } from 'react-beautiful-dnd';
import { BoardCard } from '../components/BoardCard/BoardCard';
import { BoardCardHeader } from '../components/BoardCardHeader/BoardCardHeader';
// import { formatDate } from "../../../../helpers";
import { useSelector } from 'react-redux';

import { PageContainer } from 'src/components/container/PageContainer';
import { Dialog } from 'src/mui-components/Dialogs/Dialog';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';

import { useDispatchWrapper } from 'src/hooks';

import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import { ITaskBaord, ITaskBoardItem } from 'src/redux/child-reducers/taskBoard/taskBoard.types';

import { TimeTakenDialog } from './TimeTakenDialog';
import { CustomSelect } from 'src/mui-components/formsComponents';
import { CustomDatePicker } from 'src/mui-components/formsComponents/CustomDatePicker';
import moment from 'moment';
import { useDateFilter } from 'src/mui-components/TableV1/hooks/useDateFilter';
import { DateFilterDropdown } from 'src/mui-components/TableV1/components/DateFilterDropdown/DateFilterDropdown';
import { RefreshPlugin } from 'src/mui-components/TableV1/plugins';
import { useLocation } from 'react-router-dom';
import { useBillingCompanyContext } from 'src/providers';
import { ProjectAutoSearch } from 'src/components/AutoCompleteSearches/ProjectAutoSearchV2';
import {
  ILoadState,
  initialTaskBoardState,
  IStoreState,
  upsertTaskBoardAsync,
  fetchTaskboardSuccess,
  fetchTaskbaordAsync,
} from 'src/redux';
import { MuiStandardCard } from 'src/mui-components/MuiStandardCard';
import axios_base_api from 'src/utils/axios-base-api';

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
  const { data, loading } = useSelector((storeState: IStoreState) => storeState.tasks.taskBoard);
  const [taskBoardState, setTaskBoardState] = useState<ITaskBaord>(initialTaskBoardState['data']);
  const dispatch = useDispatchWrapper();
  const { company } = useBillingCompanyContext();
  const billing_company_uuid = company.customer_uuid;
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
  const { date, type, handleDateSelectChange, dateDropdownList, setDate } = useDateFilter({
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
  const isDraggingRef = React.useRef(false);

  const handleDragStart = (start: any) => {
    isDraggingRef.current = true;
    console.log('🚀 [DRAG-DROP] Drag start event:', {
      draggableId: start.draggableId,
      source: start.source,
      type: start.type,
    });
  };

  const handleDragEnd = (result: any) => {
    console.log('🎯 [DRAG-DROP] Drag end event:', result);
    const { source, destination } = result;

    // Keep isDraggingRef true until after React finishes rendering
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        isDraggingRef.current = false;
        console.log('✅ [DRAG-DROP] Drag flag released, effects can now run');
      });
    });

    if (!destination) {
      console.log('⚠️ [DRAG-DROP] No destination, aborting drag');
      return;
    }

    console.log('📊 [DRAG-DROP] Current taskBoardState:', {
      TODO: taskBoardState?.TODO?.length || 0,
      PROGRESS: taskBoardState?.PROGRESS?.length || 0,
      HOLD: taskBoardState?.HOLD?.length || 0,
      COMPLETED: taskBoardState?.COMPLETED?.length || 0,
    });

    // Reorder tasks within the same column
    if (source.droppableId === destination.droppableId) {
      console.log('↔️ [DRAG-DROP] Reordering within same column:', source.droppableId);
      const column = destination.droppableId;
      const newTasks = !taskBoardState[column as 'TODO']
        ? []
        : [...taskBoardState[column as 'TODO']];
      const [movedTask] = newTasks.splice(source.index, 1);
      newTasks.splice(destination.index, 0, movedTask);
      console.log(
        '✅ [DRAG-DROP] Reordered tasks:',
        newTasks.map((t) => t.task_uuid)
      );

      // Update local state immediately for instant UI feedback
      const newState = { ...taskBoardState, [column]: newTasks };
      setTaskBoardState(newState);

      // Save to backend without triggering Redux loading state
      const { id, create_ts, insert_ts, ...payload } = movedTask;
      axios_base_api
        .post('/api/v1/task/upsert-task', payload)
        .then(() => {
          // Update Redux store to match local state - include full ITaskBaord structure
          const fullState: ITaskBaord = {
            ...newState,
            assigned_to_id: newState.assigned_to_id || null,
            priority: newState.priority || null,
            status: newState.status || 'ACTIVE',
          };
          dispatch(fetchTaskboardSuccess(fullState));
          console.log('💾 [DRAG-DROP] Task saved and Redux store updated');
        })
        .catch((err) => {
          console.error('💥 [DRAG-DROP] Failed to save task:', err);
          // Rollback local state to match Redux on failure
          setTaskBoardState(taskBoardState);
          dispatch(
            showMessage({
              type: 'error',
              message: 'Failed to save task changes',
              displayAs: 'snackbar',
            })
          );
        });
    }
    // Move tasks between columns
    else {
      console.log('🔄 [DRAG-DROP] Moving between columns:', {
        from: source.droppableId,
        to: destination.droppableId,
      });
      const sourceColumn = source.droppableId;
      const destColumn = destination.droppableId;
      const sourceTasks = !taskBoardState[sourceColumn as 'TODO']
        ? []
        : [...taskBoardState[sourceColumn as 'TODO']];
      const destTasks = !taskBoardState[destColumn as 'TODO']
        ? []
        : [...taskBoardState[destColumn as 'TODO']];
      console.log(
        '📦 [DRAG-DROP] Source tasks:',
        sourceTasks.length,
        'Dest tasks:',
        destTasks.length
      );
      const [movedTask] = sourceTasks.splice(source.index, 1);
      destTasks.splice(destination.index, 0, movedTask);
      console.log(
        '✅ [DRAG-DROP] Moved task:',
        movedTask.task_uuid,
        'from',
        sourceColumn,
        'to',
        destColumn
      );

      // Update local state immediately for instant UI feedback
      setTaskBoardState({
        ...taskBoardState,
        [sourceColumn]: sourceTasks,
        [destColumn]: destTasks,
      });

      // Save to backend without triggering Redux loading state
      const updatedTask = { ...movedTask, status: destColumn };
      const { id, create_ts, insert_ts, ...payload } = updatedTask;
      const newState = {
        ...taskBoardState,
        [sourceColumn]: sourceTasks,
        [destColumn]: destTasks,
      };
      axios_base_api
        .post('/api/v1/task/upsert-task', payload)
        .then(() => {
          // Update Redux store to match local state - include full ITaskBaord structure
          const fullState: ITaskBaord = {
            ...newState,
            assigned_to_id: newState.assigned_to_id || null,
            priority: newState.priority || null,
            status: newState.status || 'ACTIVE',
          };
          dispatch(fetchTaskboardSuccess(fullState));
          console.log('💾 [DRAG-DROP] Task saved and Redux store updated');
        })
        .catch((err) => {
          console.error('💥 [DRAG-DROP] Failed to save task:', err);
          // Rollback local state to match Redux on failure
          setTaskBoardState(taskBoardState);
          dispatch(
            showMessage({
              type: 'error',
              message: 'Failed to save task changes',
              displayAs: 'snackbar',
            })
          );
        });

      if (destination.droppableId === 'COMPLETED') {
        setOpenEdit(updatedTask);
      }
    }
  };
  const handleTimeTaken = async (taskToUpdate: ITaskBoardItem) => {
    await dispatch(
      upsertTaskBoardAsync({
        taskBoardItem: { ...taskToUpdate, status: 'COMPLETED' },
        mode: 'update',
        status: 'COMPLETED',
      })
    ).then(() => {
      // Success callback
      dispatch(
        showMessage({
          message: 'Task completed successfully.',
          type: 'success',
          displayAs: 'snackbar',
        })
      );
    });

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
      upsertTaskBoardAsync({
        taskBoardItem: { ...taskToDelete, status: 'ARCHIVE' },
        mode: 'delete',
        status: taskToDelete.status,
      })
    ).then(() => {
      dispatch(
        showMessage({
          message: 'Task removed successfully.',
          type: 'success',
          displayAs: 'snackbar',
        })
      );
    });
    setOpenDeleteTask(null);
  };
  const handleAddNewTask = (key: ITaskBoardItem['status']) => (newtask: ITaskBoardItem) => {
    const tasks = !taskBoardState[key as 'TODO'] ? [] : [...taskBoardState[key as 'TODO']];
    //@ts-ignore
    tasks.splice(0, 0, newtask);
    const finalState = { ...taskBoardState, [key]: tasks };

    dispatch(
      upsertTaskBoardAsync({
        taskBoardItem: {
          ...newtask,
          status: key,
          type: 'project',
          billing_company_uuid: billing_company_uuid || '',
        },
        mode: 'new',
      })
    ).then(() => {
      dispatch(
        showMessage({
          message: 'Task created successfully.',
          type: 'success',
          displayAs: 'snackbar',
        })
      );
    });
  };

  const fetchList = () => {
    dispatch(
      fetchTaskbaordAsync({
        filterOptions: {
          status: status === '-1' ? undefined : status,
          columns: searchColumns,
          value: assignTo.name,
          fromDate: date.fromDate,
          toDate: date.toDate,
          projectName: selectedProject.project_name,
          project_uuid: selectedProject.project_uuid,
        },
        billing_company_uuid: billing_company_uuid || undefined,
      })
    );
  };

  React.useEffect(() => {
    if (!isDraggingRef.current) {
      fetchList();
    }
  }, [date, status, assignTo, date, selectedProject]);

  React.useEffect(() => {
    console.log('📥 [TASK-BOARD] Data received from Redux:', {
      TODO: data?.TODO?.length || 0,
      PROGRESS: data?.PROGRESS?.length || 0,
      HOLD: data?.HOLD?.length || 0,
      COMPLETED: data?.COMPLETED?.length || 0,
      ARCHIVE: data?.ARCHIVE?.length || 0,
    });
    setTaskBoardState(data);
  }, [data]);

  // fetch task count

  // React.useEffect(() => {
  //   const fetchTaskCount = async () => {
  //     const data = await getTaskCount(customer.company.customer_uuid || '');
  //     setTaskCount(data);
  //   };

  //   fetchTaskCount();
  // }, [tasksBoardData]);

  console.log('🎨 [TASK-BOARD] Rendering with state:', {
    TODO: taskBoardState?.TODO?.length || 0,
    PROGRESS: taskBoardState?.PROGRESS?.length || 0,
    HOLD: taskBoardState?.HOLD?.length || 0,
    COMPLETED: taskBoardState?.COMPLETED?.length || 0,
    filters: {
      status,
      project: selectedProject.project_name,
      assignTo: assignTo.name,
    },
  });

  return (
    <PageLoader loading={loading === ILoadState.pending}>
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
              {/* <UserAutoSearchMultiSelect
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
              /> */}
            </Box>
            <RefreshPlugin onClick={fetchList} />
          </Stack>
        </Grid>
      </Grid>
      <PageContainer title={'Task Board'} description="this is inner page">
        <MuiStandardCard sx={{ minHeight: '80vh' }}>
          <DragDropContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={3} sx={{ bgcolor: '#f5f5f5', borderRadius: 1, p: 1.5 }}>
                <BoardCardHeader
                  title="TODO"
                  varaint="TODO"
                  onAddClick={handleAddNewTask('TODO')}
                  count={taskCount.TODO || 0}
                />
                <Droppable droppableId="TODO">
                  {(provided: any) => (
                    <Box ref={provided.innerRef} {...provided.droppableProps}>
                      {(taskBoardState?.TODO || []).map((task, index: number) => {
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
                      {provided.placeholder}
                    </Box>
                  )}
                </Droppable>
              </Grid>
              <Grid item xs={12} md={3} sx={{ bgcolor: '#f5f5f5', borderRadius: 1, p: 1.5 }}>
                <BoardCardHeader
                  title="In Progress"
                  varaint="PROGRESS"
                  onAddClick={handleAddNewTask('PROGRESS')}
                  count={taskCount.PROGRESS || 0}
                />
                <Droppable droppableId="PROGRESS">
                  {(provided: any) => (
                    <Box ref={provided.innerRef} {...provided.droppableProps}>
                      {(taskBoardState?.PROGRESS || []).map((task, index) => {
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
                      {provided.placeholder}
                    </Box>
                  )}
                </Droppable>
              </Grid>
              <Grid item xs={12} md={3} sx={{ bgcolor: '#f5f5f5', borderRadius: 1, p: 1.5 }}>
                <BoardCardHeader
                  title="On Hold"
                  varaint="HOLD"
                  onAddClick={handleAddNewTask('HOLD')}
                  count={taskCount.HOLD || 0}
                />
                <Droppable droppableId="HOLD">
                  {(provided: any) => (
                    <Box ref={provided.innerRef} {...provided.droppableProps}>
                      {(taskBoardState?.HOLD || []).map((task, index) => {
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
                      {provided.placeholder}
                    </Box>
                  )}
                </Droppable>
              </Grid>
              <Grid item xs={12} md={3} sx={{ bgcolor: '#f5f5f5', borderRadius: 1, p: 1.5 }}>
                <BoardCardHeader
                  title="Completed"
                  varaint="COMPLETED"
                  onAddClick={handleAddNewTask('COMPLETED')}
                  count={taskCount.COMPLETED || 0}
                />
                <Droppable droppableId="COMPLETED">
                  {(provided: any) => (
                    <Box ref={provided.innerRef} {...provided.droppableProps}>
                      {(taskBoardState?.COMPLETED || []).map((task, index) => {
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
                      {provided.placeholder}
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
        </MuiStandardCard>
      </PageContainer>
    </PageLoader>
  );
};

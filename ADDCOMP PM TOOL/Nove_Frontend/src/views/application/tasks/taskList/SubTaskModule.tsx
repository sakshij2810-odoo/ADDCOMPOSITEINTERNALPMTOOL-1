import React, { useState } from 'react';
import {
  Avatar,
  AvatarGroup,
  Box,
  Button,
  Checkbox,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useTheme,
  Paper,
  Chip,
  Fade,
  LinearProgress,
  Divider,
} from '@mui/material';

import { Schedule, Assignment, Person, Flag, Add } from '@mui/icons-material';

import { useFormik } from 'formik';
import {
  clearSubTaskListItem,
  fetchSubTaskListAsync,
  upsertSubTaskListItemAsync,
  deleteSubTaskListItemAsync,
  upsertTaskListItemAsync,
} from 'src/redux/child-reducers/taskList';
import { useBillingCompanyContext } from 'src/providers';
import { useDispatchWrapper } from 'src/hooks';
import { IAssignee, ITaskListItem } from 'src/redux/child-reducers/taskList/taskList.types';
import { UserAutoSearchMultiSelectPopover } from 'src/components/AutoCompleteSearches/UserAutoSearchMultiSelectPopover';

import { useSelector } from 'react-redux';
import {
  initialTaksListItem,
  initialTaskListState,
} from 'src/redux/child-reducers/taskList/taskList.state';

import ManageTaskDialog from './ManageTasksDialog';

import { TaskStatusRenderer } from 'src/mui-components/ActiveInActiveStatus/ActiveInActiveStatus';
import { TaskStatusPopover } from 'src/mui-components/ActiveInActiveStatus/TaskStatusPopover';
import { IStoreState } from 'src/redux';
import { PriorityPopover } from 'src/components/PriorityPopover/PriorityPopover';
import { CustomDatePickerPopover } from 'src/components/formsComponents/CustomDatePickerPopover';
import { TASK_STATUS_OPTIONS } from 'src/constants/constants';

// API Payload (match your backend)

// Local subtask row type for UI
type SubtaskRow = {
  name: string;
  assignee: IAssignee[];
  priority: boolean; // true = high, false = low; adapt to dropdown for more values
  dueDate: string;
  completed: boolean;
};

const defaultSubtask: ITaskListItem = initialTaksListItem;

interface SubtasksModuleProps {
  parentTaskUuid: string;
  typeName: string;
  typeUuid: string;

  // onAdd: () => void;
}

const SubtasksModule: React.FC<SubtasksModuleProps> = ({
  parentTaskUuid,
  typeName,
  typeUuid,

  // onAdd,
}) => {
  const { company } = useBillingCompanyContext();
  const theme = useTheme();

  const { subTaskList: subTasks, subTaskListLoading: loading } = useSelector(
    (storeState: IStoreState) => storeState.tasks.taskList
  );
  const [subtasks, setSubtasks] = useState<ITaskListItem[]>([]);
  const [inputMode, setInputMode] = useState(false);
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [tempTask, setTempTask] = useState<ITaskListItem>({
    ...defaultSubtask,
  });
  const [selectedTaskOne, setSelectedTaskOne] = React.useState<ITaskListItem | null>(null);
  const [saveLoading, setSaveLoading] = React.useState<boolean>(false);
  const [selected, setSelected] = React.useState<readonly string[]>([]);
  // const [loading, setLoading] = React.useState<boolean>(false);
  const dispatch = useDispatchWrapper();

  const { values, errors, handleChange, handleSubmit, setValues, setFieldValue, resetForm } = useFormik({
    initialValues:
      editIdx !== null ? subtasks[editIdx] : { ...defaultSubtask, parent_uuid: parentTaskUuid },
    enableReinitialize: true,
    validate: (values) => {
      const errors: any = {};
      if (!values.title) errors.title = 'Title is required';
      return errors;
    },
    onSubmit: async (values) => {
      setSaveLoading(true);
      dispatch(
        upsertSubTaskListItemAsync({
          task: {
            ...values,
            type: values.type,
            ...(!values.task_uuid && {
              billing_company_uuid: company.customer_uuid,
              billing_company_name: company.company_name,
              type_name: typeName,
              type_uuid: typeUuid,
            }),
          },
          onSuccess: () => {
            // After successful save, fetch subtasks again to refresh Redux store
            dispatch(fetchSubTaskListAsync({ parent_uuid: parentTaskUuid }));
            setInputMode(false); // close the add form if open
            setEditIdx(null); // reset edit index
            setTempTask({ ...defaultSubtask });
            setSaveLoading(false);
            // Reset formik form to default values
            resetForm({ values: { ...defaultSubtask, parent_uuid: parentTaskUuid } });
          }
        })
      );
    },
  });

  const handleRowUpdate = (index: number, field: string, value: any) => {
    const updated = [...subtasks];

    updated[index] = {
      ...updated[index],
      [field]: value,
    };

    setSubtasks(updated);

    // API call to upsert the updated row
    dispatch(
      upsertSubTaskListItemAsync({
        task: {
          ...updated[index],
          [field]: value, // ensure latest field value is included
        },
        onSuccess: () => {
          // Optionally refresh full list (comment out if you trust local state)
          // dispatch(fetchSubTaskListAsync({ parent_uuid: parentTaskUuid }));
        }
      })
    );
  };

  // Start adding a new subtask
  const beginAdd = () => {
    setTempTask({ ...defaultSubtask });
    setInputMode(true);
    setValues({ ...defaultSubtask, parent_uuid: parentTaskUuid }); // Reset formik form values
  };

  React.useEffect(() => {
    if (Array.isArray(subTasks)) {
      setSubtasks(subTasks);
    } else if (subTasks) {
      setSubtasks([subTasks]);
    }
  }, [subTasks]);

  const fetchList = () => {
    if (parentTaskUuid) {
      dispatch(fetchSubTaskListAsync({ parent_uuid: parentTaskUuid }));
    }
  };

  React.useEffect(() => {
    fetchList();
  }, [parentTaskUuid]);

  const cancelAdd = () => setInputMode(false);

  const handleDelete = (idx: number) => {
    const taskToDelete = subtasks[idx];
    if (!taskToDelete?.task_uuid) return;

    dispatch(
      deleteSubTaskListItemAsync({
        task_uuid: taskToDelete.task_uuid,
        onSuccess: () => {
          dispatch(fetchSubTaskListAsync({ parent_uuid: parentTaskUuid }));
        },
        onError: () => {
          // Error message already shown by Redux action
        }
      })
    );
  };

  const completedStatuses = ['COMPLETED', 'DEPLOYED', 'READY_TO_PUBLISH'];

  const onToggleComplete = (idx: number) => {
    const updated = [...subtasks];
    updated[idx].status = completedStatuses.includes(updated[idx].status) ? 'TODO' : 'COMPLETED';
    setSubtasks(updated);
  };

  React.useEffect(() => {
    return () => {
      dispatch(clearSubTaskListItem());
    };
  }, []);

  const handleAddTaskOne = () => {
    fetchList();
    setSelectedTaskOne(null);
  };

  // Calculate completion percentage
  const safeSubTasks = Array.isArray(subTasks) ? subTasks : [];
  const completedCount = safeSubTasks.filter((t) => t.status === 'COMPLETED').length;
  const totalCount = safeSubTasks.length;
  const completionPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <Box>
      {/* Enhanced Header with Progress */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          backgroundColor: 'background.paper',
        }}
      >
        <Stack direction="row" alignItems="center" spacing={2}>
          <Assignment color="primary" sx={{ fontSize: 28 }} />
          <Box>
            <Typography variant="h6" fontWeight={600} color="text.primary">
              Subtasks
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {totalCount > 0 ? `${completedCount} of ${totalCount} completed` : 'No subtasks yet'}
            </Typography>
          </Box>
          {totalCount > 0 && (
            <Chip
              label={`${Math.round(completionPercentage)}%`}
              color="primary"
              variant="outlined"
              sx={{ ml: 'auto' }}
            />
          )}
          {/* Add New Subtask Button - Show in same stack when no subtasks */}
          {totalCount === 0 && !inputMode && (
            <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
              <Button
                startIcon={<Add />}
                onClick={beginAdd}
                variant="text"
                sx={{
                  textTransform: 'none',
                  py: 1.5,
                  px: 3,
                  color: 'text.secondary',
                  border: 'none',
                  '&:hover': {
                    color: 'primary.main',
                    backgroundColor: 'primary.50',
                  },
                }}
              >
                Add New Subtask
              </Button>
            </Box>
          )}
        </Stack>

        {/* Progress Bar */}
        {totalCount > 0 && (
          <Box sx={{ width: '100%', mt: 1 }}>
            <LinearProgress
              variant="determinate"
              value={completionPercentage}
              sx={{
                height: 8,
                borderRadius: 4,
                backgroundColor: 'grey.200',
                '& .MuiLinearProgress-bar': {
                  borderRadius: 4,
                },
              }}
            />
          </Box>
        )}
      </Paper>

      {/* Enhanced Table Container */}
      <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <TableContainer>
          <Table size="medium" sx={{ minWidth: 800 }} aria-label="subtasks table">
            {/* Enhanced Table Header */}
            {subtasks.length > 0 && (
              <TableHead>
                <TableRow
                  sx={{
                    backgroundColor: 'primary.50',
                    '& .MuiTableCell-head': {
                      backgroundColor: 'primary.50',
                      borderBottom: '2px solid',
                      borderBottomColor: 'primary.main',
                    },
                  }}
                >
                  <TableCell
                    sx={{
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      color: 'primary.main',
                      py: 1,
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Assignment sx={{ fontSize: 20 }} />
                      <span>Task Name</span>
                    </Stack>
                  </TableCell>
                  <TableCell
                    sx={{
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      color: 'primary.main',
                      py: 1,
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Flag sx={{ fontSize: 20 }} />
                      <span>Status</span>
                    </Stack>
                  </TableCell>
                  <TableCell
                    sx={{
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      color: 'primary.main',
                      py: 1,
                      textAlign: 'center',
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={1} justifyContent="center">
                      <Person sx={{ fontSize: 20 }} />
                      <span>Assignee</span>
                    </Stack>
                  </TableCell>
                  <TableCell
                    sx={{
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      color: 'primary.main',
                      py: 1,
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Flag sx={{ fontSize: 20 }} />
                      <span>Priority</span>
                    </Stack>
                  </TableCell>
                  <TableCell
                    sx={{
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      color: 'primary.main',
                      py: 1,
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Schedule sx={{ fontSize: 20 }} />
                      <span>Due Date</span>
                    </Stack>
                  </TableCell>
                  {/* <TableCell sx={{ fontWeight: 700, fontSize: "0.95rem", color: "primary.main", py: 1, width: 60 }}>
                    Actions
                  </TableCell> */}
                </TableRow>
              </TableHead>
            )}

            <TableBody>
              {/* Enhanced Subtask Rows */}
              {subtasks.map((row, index) => {
                const assignees = Array.isArray(row.assignee) ? row.assignee : [];
                const isCompleted = completedStatuses.includes(row.status);
                // const isOverdue = row.due_date && new Date(row.due_date) < new Date() && !isCompleted;

                return (
                  <Fade in={true} key={row.task_uuid}>
                    <TableRow
                      hover
                      tabIndex={-1}
                      sx={{
                        cursor: 'pointer',
                        borderBottom: '1px solid',
                        borderBottomColor: 'divider',
                        backgroundColor: isCompleted ? 'success.50' : 'background.paper',
                        '&:hover': {
                          backgroundColor: isCompleted ? 'success.100' : 'action.hover',
                          transform: 'translateY(-1px)',
                          boxShadow: 2,
                        },
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {/* Task Name with Completion Status */}
                      <TableCell sx={{ py: 1, px: 2 }}>
                        <Stack direction="row" alignItems="center" spacing={1.5}>
                          {/* <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleComplete(index);
                              }}
                              sx={{ 
                                color: isCompleted ? "success.main" : "grey.400",
                                "&:hover": {
                                  backgroundColor: isCompleted ? "success.100" : "grey.100",
                                  }
                                  }}
                                  >
                                  {isCompleted ? <CheckCircleIcon /> : <RadioButtonUncheckedIcon />}
                                  </IconButton> */}

                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography
                              variant="body2"
                              fontWeight={isCompleted ? 400 : 600}
                              onClick={() => setSelectedTaskOne(row)}
                              sx={{
                                textDecoration: isCompleted ? 'line-through' : 'none',
                                color: isCompleted ? 'text.secondary' : 'text.primary',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {row.title}
                            </Typography>
                            {/* {isOverdue && (
                              <Chip
                                label="Overdue"
                                size="small"
                                color="error"
                                variant="outlined"
                                sx={{ mt: 0.5, fontSize: "0.7rem" }}
                              />
                            )} */}
                          </Box>
                        </Stack>
                      </TableCell>

                      {/* Status */}
                      <TableCell sx={{ py: 1, px: 1.5 }}>
                        <TaskStatusPopover
                          status={row.status}
                          size="medium"
                          options={TASK_STATUS_OPTIONS}
                          onChange={(newStatus) => {
                            handleRowUpdate(index, 'status', newStatus);
                          }}
                        />
                      </TableCell>

                      {/* Assignee */}
                      <TableCell sx={{ py: 1, px: 1, textAlign: 'center' }}>
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        >
                          <UserAutoSearchMultiSelectPopover
                            value={(Array.isArray(row?.assignee) ? row.assignee : []).map((asgn: IAssignee) => ({
                              user_uuid: asgn.assignee_uuid,
                              user_name: asgn.assignee_name,
                              user_email: asgn.assignee_email,
                            }))}
                            onSelect={(users) => {
                              const updatedAssignees = users?.map((user) => ({
                                assignee_uuid: user.user_uuid,
                                assignee_name: user.user_name,
                                assignee_email: user.user_email,
                              }));
                              handleRowUpdate(index, 'assignee', updatedAssignees);
                            }}
                            showClearIcon={false}
                            error={errors.assignee as any}
                            sx={{
                              '& .MuiAvatar-root': { width: 28, height: 28 },
                              '& .MuiChip-root': { margin: '2px' },
                              '& .MuiBox-root': { justifyContent: 'center' },
                            }}
                            maxAvatars={4}
                          />
                        </Box>
                      </TableCell>

                      {/* Priority */}
                      <TableCell sx={{ py: 1, px: 1.5 }}>
                        <PriorityPopover
                          value={row.priority}
                          position="start"
                          onChange={(newValue) => {
                            handleRowUpdate(index, 'priority', newValue);
                          }}
                        />
                      </TableCell>

                      {/* Due Date */}
                      <TableCell sx={{ py: 1, px: 1.5 }}>
                        <CustomDatePickerPopover
                          value={row.due_date}
                          onChange={(val) => handleRowUpdate(index, 'due_date', val)}
                          showClearIcon={false}
                        />
                      </TableCell>

                      {/* Actions */}
                      {/* <TableCell sx={{ py: 1, px: 1.5 }}>
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            // Add menu logic here
                          }}
                          sx={{ 
                            opacity: 0.7, 
                            "&:hover": { 
                              opacity: 1,
                              backgroundColor: "action.hover"
                            } 
                          }}
                        >
                          <MoreVertIcon />
                        </IconButton>
                      </TableCell> */}
                    </TableRow>
                  </Fade>
                );
              })}

              {/* Enhanced Add Subtask Form */}
              {inputMode && (
                <Fade in={true}>
                  <TableRow>
                    <TableCell colSpan={5} sx={{ py: 1, px: 2, backgroundColor: 'primary.50' }}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1.5,
                          border: '2px dashed',
                          borderColor: 'primary.main',
                          backgroundColor: 'primary.50',
                          borderRadius: 2,
                        }}
                      >
                        <Stack direction="row" alignItems="center" spacing={2}>
                          <Add color="primary" />
                          <TextField
                            name="title"
                            variant="outlined"
                            placeholder="Enter subtask title..."
                            value={values.title}
                            onChange={handleChange}
                            error={!!errors.title}
                            helperText={errors.title}
                            size="small"
                            sx={{ flex: 1 }}
                            autoFocus
                          />

                          <UserAutoSearchMultiSelectPopover
                            value={values.assignee?.map((a) => ({
                              user_uuid: a.assignee_uuid,
                              user_name: a.assignee_name,
                              user_email: a.assignee_email,
                            }))}
                            onSelect={(users) =>
                              setFieldValue(
                                'assignee',
                                users?.map((u) => ({
                                  assignee_uuid: u.user_uuid,
                                  assignee_name: u.user_name,
                                  assignee_email: u.user_email,
                                })) || []
                              )
                            }
                            iconMode={true}
                          />

                          <PriorityPopover
                            iconMode={true}
                            position="start"
                            value={values.priority}
                            onChange={(newValue) => {
                              setFieldValue('priority', newValue);
                            }}
                          />

                          <CustomDatePickerPopover
                            value={values.due_date}
                            onChange={(val) => setFieldValue('due_date', val)}
                          />

                          <Button
                            onClick={cancelAdd}
                            size="small"
                            variant="outlined"
                            sx={{ textTransform: 'none' }}
                          >
                            Cancel
                          </Button>

                          <Button
                            onClick={() => handleSubmit()}
                            size="small"
                            variant="contained"
                            disabled={!values.title || saveLoading}
                            sx={{ textTransform: 'none' }}
                          >
                            {saveLoading ? 'Saving...' : 'Save'}
                          </Button>
                        </Stack>
                      </Paper>
                    </TableCell>
                  </TableRow>
                </Fade>
              )}

              {/* Enhanced Add Subtask Button - Only show in table when there are existing subtasks */}
              {!inputMode && totalCount > 0 && (
                <TableRow>
                  <TableCell colSpan={5} sx={{ py: 1, px: 2 }}>
                    <Button
                      startIcon={<Add />}
                      fullWidth
                      onClick={beginAdd}
                      // variant="outlined"
                      sx={{
                        textTransform: 'none',
                        py: 1,
                        borderStyle: 'dashed',
                        color: 'text.secondary',
                        '&:hover': {
                          borderColor: 'primary.main',
                          color: 'primary.main',
                          backgroundColor: 'primary.50',
                        },
                      }}
                    >
                      Add New Subtask
                    </Button>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {selectedTaskOne && (
        <ManageTaskDialog
          task={selectedTaskOne}
          onAdd={handleAddTaskOne}
          onClose={() => setSelectedTaskOne(null)}
          setLoading={setSaveLoading}
          type="Subtask"
        />
      )}
    </Box>
  );
};

export default SubtasksModule;

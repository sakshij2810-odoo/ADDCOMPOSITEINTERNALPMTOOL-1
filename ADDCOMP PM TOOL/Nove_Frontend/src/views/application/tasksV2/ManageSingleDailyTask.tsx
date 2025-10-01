import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { useAppDispatch, useAppSelector } from 'src/redux';
import type { IStoreState } from 'src/redux';
import {
  createDailyTask,
  updateDailyTask,
  fetchDailyTaskById,
  clearSelectedDailyTask,
  DailyTaskStatus,
  TaskPriority,
  TaskType,
} from 'src/redux/child-reducers/tasks';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import { useRouter, useParams } from 'src/routes/hooks';
import moment from 'moment';

interface IManageSingleDailyTaskProps {
  open?: boolean;
  onClose?: () => void;
  fullView?: boolean;
  dailyTaskId?: string;
}

interface IDailyTaskForm {
  taskId: string;
  date: string;
  status: DailyTaskStatus;
  notes: string;
  timeSpentMinutes: number | null;
}

export const ManageSingleDailyTask: React.FC<IManageSingleDailyTaskProps> = ({
  open,
  onClose,
  fullView = false,
  dailyTaskId,
}) => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const params = useParams();
  const taskId = dailyTaskId || params?.taskId;

  const { selectedDailyTask } = useAppSelector(
    (state: IStoreState) => state.tasks.dailyTasks
  );

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IDailyTaskForm>({
    defaultValues: {
      taskId: '',
      date: moment().format('YYYY-MM-DD'),
      status: DailyTaskStatus.PENDING,
      notes: '',
      timeSpentMinutes: null,
    },
  });

  React.useEffect(() => {
    if (taskId) {
      dispatch(fetchDailyTaskById(taskId));
    }

    return () => {
      dispatch(clearSelectedDailyTask());
    };
  }, [taskId, dispatch]);

  React.useEffect(() => {
    if (selectedDailyTask.data) {
      reset({
        taskId: selectedDailyTask.data.taskId,
        date: moment(selectedDailyTask.data.date).format('YYYY-MM-DD'),
        status: selectedDailyTask.data.status,
        notes: selectedDailyTask.data.notes || '',
        timeSpentMinutes: selectedDailyTask.data.timeSpentMinutes,
      });
    }
  }, [selectedDailyTask.data, reset]);

  const onSubmit = (data: IDailyTaskForm) => {
    if (taskId) {
      dispatch(
        updateDailyTask(taskId, data, () => {
          if (onClose) {
            onClose();
          } else if (fullView) {
            router.push(main_app_routes.app.tasks.root);
          }
        })
      );
    } else {
      dispatch(
        createDailyTask(data, () => {
          if (onClose) {
            onClose();
          } else if (fullView) {
            router.push(main_app_routes.app.tasks.root);
          }
        })
      );
    }
  };

  const handleCancel = () => {
    if (onClose) {
      onClose();
    } else if (fullView) {
      router.back();
    }
  };

  const FormContent = () => (
    <Box component="form" onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Controller
            name="taskId"
            control={control}
            rules={{ required: 'Task is required' }}
            render={({ field }) => (
              <TextField
                {...field}
                label="Task ID"
                fullWidth
                error={!!errors.taskId}
                helperText={errors.taskId?.message}
                placeholder="Enter task ID"
              />
            )}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <Controller
            name="date"
            control={control}
            rules={{ required: 'Date is required' }}
            render={({ field }) => (
              <TextField
                {...field}
                label="Date"
                type="date"
                fullWidth
                error={!!errors.date}
                helperText={errors.date?.message}
                InputLabelProps={{
                  shrink: true,
                }}
              />
            )}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                select
                label="Status"
                fullWidth
              >
                <MenuItem value={DailyTaskStatus.PENDING}>Pending</MenuItem>
                <MenuItem value={DailyTaskStatus.IN_PROGRESS}>In Progress</MenuItem>
                <MenuItem value={DailyTaskStatus.COMPLETED}>Completed</MenuItem>
                <MenuItem value={DailyTaskStatus.CANCELLED}>Cancelled</MenuItem>
              </TextField>
            )}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <Controller
            name="timeSpentMinutes"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Time Spent (minutes)"
                type="number"
                fullWidth
                placeholder="Enter time in minutes"
              />
            )}
          />
        </Grid>

        <Grid item xs={12}>
          <Controller
            name="notes"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Notes"
                fullWidth
                multiline
                rows={4}
                placeholder="Add notes about this task..."
              />
            )}
          />
        </Grid>

        <Grid item xs={12}>
          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button variant="outlined" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              {taskId ? 'Update Task' : 'Create Task'}
            </Button>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );

  if (fullView) {
    return (
      <DashboardContent maxWidth="lg">
        <CustomBreadcrumbs
          heading={taskId ? 'Edit Daily Task' : 'Create Daily Task'}
          links={[
            { name: 'Dashboard', href: main_app_routes.app.root },
            { name: 'Tasks', href: main_app_routes.app.tasks.root },
            { name: taskId ? 'Edit Task' : 'Create Task' },
          ]}
          sx={{ mb: { xs: 3, md: 5 } }}
        />

        <Card>
          <CardHeader title={taskId ? 'Edit Daily Task' : 'Create Daily Task'} />
          <CardContent>
            <FormContent />
          </CardContent>
        </Card>
      </DashboardContent>
    );
  }

  return (
    <Dialog open={open || false} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{taskId ? 'Edit Daily Task' : 'Create Daily Task'}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 2 }}>
          <FormContent />
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default ManageSingleDailyTask;

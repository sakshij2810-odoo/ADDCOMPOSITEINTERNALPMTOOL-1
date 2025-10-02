import { useState } from 'react';
import { Box, Button, Card, Stack, TextField, MenuItem } from '@mui/material';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import { upsertTask, ITaskListItem, initialTaskListItem } from 'src/redux/child-reducers/tasks';

const PRIORITY_OPTIONS = [
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

const STATUS_OPTIONS = [
  { value: 'TODO', label: 'To Do' },
  { value: 'PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'HOLD', label: 'On Hold' },
];

export default function ScheduleTaskView() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const [task, setTask] = useState<ITaskListItem>(initialTaskListItem);
  const [loading, setLoading] = useState(false);

  const handleChange = (field: keyof ITaskListItem) => (e: any) => {
    setTask({ ...task, [field]: e.target.value });
  };

  const handleSubmit = () => {
    setLoading(true);
    dispatch(upsertTask(task, (success) => {
      setLoading(false);
      if (success) {
        navigate(main_app_routes.app.tasks.root);
      }
    }) as any);
  };

  const handleCancel = () => {
    navigate(main_app_routes.app.tasks.root);
  };

  return (
    <DashboardContent maxWidth="xl">
      <CustomBreadcrumbs
        heading="Schedule Task"
        links={[
          { name: 'Dashboard', href: main_app_routes.root },
          { name: 'Tasks', href: main_app_routes.app.tasks.root },
          { name: 'Schedule Task' },
        ]}
        sx={{ mb: 3 }}
      />

      <Card sx={{ p: 3 }}>
        <Stack spacing={3}>
          <TextField
            fullWidth
            label="Task Title"
            value={task.title}
            onChange={handleChange('title')}
            required
          />

          <TextField
            fullWidth
            label="Description"
            value={task.description || ''}
            onChange={handleChange('description')}
            multiline
            rows={4}
          />

          <Stack direction="row" spacing={2}>
            <TextField
              fullWidth
              select
              label="Priority"
              value={task.priority}
              onChange={handleChange('priority')}
            >
              {PRIORITY_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              fullWidth
              select
              label="Status"
              value={task.status}
              onChange={handleChange('status')}
            >
              {STATUS_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          <Stack direction="row" spacing={2}>
            <TextField
              fullWidth
              type="date"
              label="Due Date"
              value={task.due_date || ''}
              onChange={handleChange('due_date')}
              InputLabelProps={{ shrink: true }}
            />

            <TextField
              fullWidth
              type="date"
              label="Schedule Date"
              value={task.schedule_date || ''}
              onChange={handleChange('schedule_date')}
              InputLabelProps={{ shrink: true }}
            />
          </Stack>

          <TextField
            fullWidth
            label="Estimated Time (hours)"
            value={task.estimated_time}
            onChange={handleChange('estimated_time')}
          />

          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button
              variant="outlined"
              startIcon={<CancelIcon />}
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              startIcon={<SaveIcon />}
              onClick={handleSubmit}
              disabled={loading || !task.title}
            >
              {loading ? 'Saving...' : 'Save Task'}
            </Button>
          </Stack>
        </Stack>
      </Card>
    </DashboardContent>
  );
}

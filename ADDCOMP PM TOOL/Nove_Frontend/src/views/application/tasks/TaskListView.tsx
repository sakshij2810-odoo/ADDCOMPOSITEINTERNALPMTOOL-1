import { useState, useEffect } from 'react';
import { Box, Button, Card, IconButton, Stack, Typography } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
import { fetchTaskList, FetchTaskListParams, LoadState } from 'src/redux/child-reducers/tasks';

export default function TaskListView() {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);

  const taskListState = useSelector((state: any) => state.taskList);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = () => {
    const params: FetchTaskListParams = {
      pageNo: 1,
      itemPerPage: 20,
    };
    dispatch(fetchTaskList(params) as any);
  };

  const handleRefresh = () => {
    loadTasks();
  };

  const handleAddTask = () => {
    // Navigate to create task page
  };

  if (taskListState?.loading === LoadState.InProgress) {
    return <PageLoader />;
  }

  return (
    <DashboardContent maxWidth="xl">
      <CustomBreadcrumbs
        heading="Task List"
        links={[
          { name: 'Dashboard', href: main_app_routes.root },
          { name: 'Tasks', href: main_app_routes.app.tasks.root },
          { name: 'Task List' },
        ]}
        action={
          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAddTask}
            >
              Add Task
            </Button>
            <IconButton onClick={handleRefresh} color="primary">
              <RefreshIcon />
            </IconButton>
          </Stack>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            All Tasks
          </Typography>
          
          {taskListState?.list?.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="body1" color="text.secondary">
                No tasks found. Create your first task to get started.
              </Typography>
            </Box>
          ) : (
            <Box>
              <Typography variant="body2" color="text.secondary">
                {taskListState?.totalRecords || 0} tasks found
              </Typography>
              {/* Add your task table/list component here */}
            </Box>
          )}
        </Box>
      </Card>
    </DashboardContent>
  );
}

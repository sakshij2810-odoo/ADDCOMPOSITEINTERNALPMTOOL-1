import { useState, useEffect } from 'react';
import { Box, Card, Stack, Typography, Button } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import AddIcon from '@mui/icons-material/Add';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
import { fetchTaskList, FetchTaskListParams, LoadState } from 'src/redux/child-reducers/tasks';

export default function TaskBoardView() {
  const dispatch = useDispatch();
  
  const taskListState = useSelector((state: any) => state.taskList);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = () => {
    const params: FetchTaskListParams = {
      pageNo: 1,
      itemPerPage: 100,
    };
    dispatch(fetchTaskList(params) as any);
  };

  const todoTasks = taskListState?.list?.filter((task: any) => task.status === 'TODO') || [];
  const inProgressTasks = taskListState?.list?.filter((task: any) => task.status === 'PROGRESS') || [];
  const completedTasks = taskListState?.list?.filter((task: any) => task.status === 'COMPLETED') || [];

  if (taskListState?.loading === LoadState.InProgress) {
    return <PageLoader />;
  }

  return (
    <DashboardContent maxWidth="xl">
      <CustomBreadcrumbs
        heading="Task Board"
        links={[
          { name: 'Dashboard', href: main_app_routes.root },
          { name: 'Tasks', href: main_app_routes.app.tasks.root },
          { name: 'Task Board' },
        ]}
        action={
          <Button variant="contained" startIcon={<AddIcon />}>
            Add Task
          </Button>
        }
        sx={{ mb: 3 }}
      />

      <Stack direction="row" spacing={2} sx={{ height: 'calc(100vh - 250px)' }}>
        <Card sx={{ flex: 1, p: 2 }}>
          <Typography variant="h6" gutterBottom>
            To Do ({todoTasks.length})
          </Typography>
          <Box sx={{ overflowY: 'auto', maxHeight: 'calc(100% - 50px)' }}>
            {todoTasks.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                No tasks
              </Typography>
            )}
          </Box>
        </Card>

        <Card sx={{ flex: 1, p: 2 }}>
          <Typography variant="h6" gutterBottom>
            In Progress ({inProgressTasks.length})
          </Typography>
          <Box sx={{ overflowY: 'auto', maxHeight: 'calc(100% - 50px)' }}>
            {inProgressTasks.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                No tasks
              </Typography>
            )}
          </Box>
        </Card>

        <Card sx={{ flex: 1, p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Completed ({completedTasks.length})
          </Typography>
          <Box sx={{ overflowY: 'auto', maxHeight: 'calc(100% - 50px)' }}>
            {completedTasks.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                No tasks
              </Typography>
            )}
          </Box>
        </Card>
      </Stack>
    </DashboardContent>
  );
}

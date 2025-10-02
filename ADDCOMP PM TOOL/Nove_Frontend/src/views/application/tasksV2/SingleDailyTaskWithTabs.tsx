import React from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Divider,
  Grid,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { useParams, useRouter } from 'src/routes/hooks';
import { useAppDispatch, useAppSelector } from 'src/redux';
import type { IStoreState } from 'src/redux';
import {
  fetchDailyTaskById,
  clearSelectedDailyTask,
  DailyTaskStatus,
} from 'src/redux/child-reducers/tasks';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import { ILoadState } from 'src/redux/store.enums';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
import moment from 'moment';

import { TaskDetailsTab } from './tabs/TaskDetailsTab';
import { TaskNotesTab } from './tabs/TaskNotesTab';
import { TaskHistoryTab } from './tabs/TaskHistoryTab';

const SingleDailyTaskWithTabs = () => {
  const params = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { taskId } = params;

  const [currentTab, setCurrentTab] = React.useState('details');

  const { selectedDailyTask } = useAppSelector(
    (state: IStoreState) => state.tasks.dailyTasks
  );

  React.useEffect(() => {
    if (taskId) {
      dispatch(fetchDailyTaskById(taskId as string));
    }

    return () => {
      dispatch(clearSelectedDailyTask());
    };
  }, [taskId, dispatch]);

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

  const tabs = [
    { value: 'details', label: 'Details' },
    { value: 'notes', label: 'Notes' },
    { value: 'history', label: 'History' },
  ];

  return (
    <DashboardContent maxWidth="xl">
      <CustomBreadcrumbs
        heading="Task Details"
        links={[
          { name: 'Dashboard', href: main_app_routes.app.root },
          { name: 'Tasks', href: main_app_routes.app.tasks.root },
          { name: selectedDailyTask.data?.task?.title || 'Task Details' },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <PageLoader
        loading={selectedDailyTask.loading === ILoadState.loading}
        error={selectedDailyTask.error ? { message: selectedDailyTask.error } : null}
      >
        {selectedDailyTask.data && (
          <>
            <Card sx={{ mb: 3 }}>
              <CardHeader
                title={selectedDailyTask.data.task?.title || 'Untitled Task'}
                subheader={
                  <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
                    <Chip
                      label={selectedDailyTask.data.status}
                      size="small"
                      color={getStatusColor(selectedDailyTask.data.status)}
                    />
                    {selectedDailyTask.data.task?.priority && (
                      <Chip
                        label={selectedDailyTask.data.task.priority}
                        size="small"
                        color="warning"
                        variant="outlined"
                      />
                    )}
                    {selectedDailyTask.data.task?.taskType && (
                      <Chip
                        label={selectedDailyTask.data.task.taskType}
                        size="small"
                        variant="outlined"
                      />
                    )}
                  </Stack>
                }
              />
              <Divider />
              <CardContent>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Date
                    </Typography>
                    <Typography variant="body1">
                      {moment(selectedDailyTask.data.date).format('MMMM DD, YYYY')}
                    </Typography>
                  </Grid>

                  {selectedDailyTask.data.task?.project && (
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2" color="text.secondary">
                        Project
                      </Typography>
                      <Typography variant="body1">
                        {selectedDailyTask.data.task.project.name}
                      </Typography>
                    </Grid>
                  )}

                  {selectedDailyTask.data.startedAt && (
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2" color="text.secondary">
                        Started At
                      </Typography>
                      <Typography variant="body1">
                        {moment(selectedDailyTask.data.startedAt).format('h:mm A')}
                      </Typography>
                    </Grid>
                  )}

                  {selectedDailyTask.data.completedAt && (
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2" color="text.secondary">
                        Completed At
                      </Typography>
                      <Typography variant="body1">
                        {moment(selectedDailyTask.data.completedAt).format('h:mm A')}
                      </Typography>
                    </Grid>
                  )}

                  {selectedDailyTask.data.timeSpentMinutes && (
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2" color="text.secondary">
                        Time Spent
                      </Typography>
                      <Typography variant="body1">
                        {selectedDailyTask.data.timeSpentMinutes} minutes
                      </Typography>
                    </Grid>
                  )}
                </Grid>
              </CardContent>
            </Card>

            <Card>
              <Tabs
                value={currentTab}
                onChange={(event, newValue) => setCurrentTab(newValue)}
                sx={{ px: 3, pt: 2 }}
              >
                {tabs.map((tab) => (
                  <Tab key={tab.value} label={tab.label} value={tab.value} />
                ))}
              </Tabs>
              <Divider />
              <Box sx={{ p: 3 }}>
                {currentTab === 'details' && (
                  <TaskDetailsTab task={selectedDailyTask.data} />
                )}
                {currentTab === 'notes' && (
                  <TaskNotesTab task={selectedDailyTask.data} />
                )}
                {currentTab === 'history' && (
                  <TaskHistoryTab task={selectedDailyTask.data} />
                )}
              </Box>
            </Card>
          </>
        )}
      </PageLoader>
    </DashboardContent>
  );
};

export default SingleDailyTaskWithTabs;

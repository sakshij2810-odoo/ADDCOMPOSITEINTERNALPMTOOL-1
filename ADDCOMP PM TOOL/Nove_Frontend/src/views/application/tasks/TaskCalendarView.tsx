import { useState, useEffect } from 'react';
import { Box, Card, Stack, Typography, Button } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import TodayIcon from '@mui/icons-material/Today';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
import { fetchTaskList, FetchTaskListParams, LoadState } from 'src/redux/child-reducers/tasks';

export default function TaskCalendarView() {
  const dispatch = useDispatch();
  const [currentDate, setCurrentDate] = useState(new Date());

  const taskListState = useSelector((state: any) => state.taskList);

  useEffect(() => {
    loadTasks();
  }, [currentDate]);

  const loadTasks = () => {
    const params: FetchTaskListParams = {
      pageNo: 1,
      itemPerPage: 100,
      from_date: new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString(),
      to_date: new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString(),
    };
    dispatch(fetchTaskList(params) as any);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  if (taskListState?.loading === LoadState.InProgress) {
    return <PageLoader />;
  }

  return (
    <DashboardContent maxWidth="xl">
      <CustomBreadcrumbs
        heading="Task Calendar"
        links={[
          { name: 'Dashboard', href: main_app_routes.root },
          { name: 'Tasks', href: main_app_routes.app.tasks.root },
          { name: 'Calendar' },
        ]}
        action={
          <Button variant="outlined" startIcon={<TodayIcon />} onClick={handleToday}>
            Today
          </Button>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <Box sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h6">
              {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gap: 1,
                minHeight: '500px',
              }}
            >
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <Box
                  key={day}
                  sx={{
                    p: 1,
                    textAlign: 'center',
                    fontWeight: 'bold',
                    borderBottom: 1,
                    borderColor: 'divider',
                  }}
                >
                  {day}
                </Box>
              ))}

              {/* Calendar grid will be rendered here */}
              <Box
                sx={{
                  gridColumn: '1 / -1',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  minHeight: '400px',
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  Calendar view will display your scheduled tasks here
                </Typography>
              </Box>
            </Box>
          </Stack>
        </Box>
      </Card>
    </DashboardContent>
  );
}

import { useEffect, useState } from 'react';
import Grid from '@mui/material/Unstable_Grid2';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { DashboardContent } from 'src/layouts/dashboard';
import { useAuthContext } from 'src/auth/hooks';
import {
  TodayProgressCard,
  TodayAllTasks,
  TaskDistributionChart,
  WeeklyHoursChart,
  UpcomingDeadlinesCard,
  OverdueDeadlinesCard,
  QuickActions,
  TodayActivityTimeline,
} from '../today-dashboard';
import { fetchTodaySummary, TodaySummaryData } from '../services/today-dashboard.service';
import { AppWelcome } from '../app-welcome';
import { SeoIllustration } from 'src/assets/illustrations';

export function OverviewAppView() {
  const {
    user: { first_name, last_name },
  } = useAuthContext();

  const [data, setData] = useState<TodaySummaryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const result = await fetchTodaySummary();
        setData(result);
      } catch (error) {
        console.error('❌ [DASHBOARD] Error fetching today summary:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const userName = `${first_name || ''} ${last_name || ''}`.trim() || 'User';

  const defaultStats = {
    total: 0,
    completed: 0,
    pending: 0,
    overdue: 0,
    percentComplete: 0,
  };

  return (
    <DashboardContent maxWidth="xl">
      <Grid container spacing={3}>
        {/* Row 1: Welcome Card - Full Width */}
        <Grid xs={12}>
          <AppWelcome
            title={`Welcome back 👋 \n ${userName}`}
            img={<SeoIllustration hideBackground />}
            userName={userName}
            currentDate={data?.currentDate || new Date().toISOString().split('T')[0]}
            streak={data?.streak || 0}
            showStreak
          />
        </Grid>

        {/* Left Column (9 cols) */}
        <Grid xs={12} md={9}>
          <Stack spacing={3}>
            {/* Row 2/1: TodayAllTasks with filter */}
            <TodayAllTasks tasks={data?.todaysTasks || []} loading={loading} />

            {/* Row 2/2: Progress + QuickActions (left) | TaskDistribution (right) */}
            <Grid container spacing={3}>
              <Grid xs={12} md={8}>
                <Stack spacing={3}>
                  <TodayProgressCard stats={data?.stats || defaultStats} loading={loading} />
                  <QuickActions timeLoggedToday={data?.timeLoggedToday || 0} />
                </Stack>
              </Grid>
              <Grid xs={12} md={4}>
                <TaskDistributionChart data={data?.statusDistribution || []} loading={loading} />
              </Grid>
            </Grid>

            {/* Row 2/3: 3 small cards */}
            <Grid container spacing={3}>
              <Grid xs={12} sm={6} md={4}>
                <WeeklyHoursChart data={data?.weeklyHours || []} loading={loading} />
              </Grid>
              <Grid xs={12} sm={6} md={4}>
                <UpcomingDeadlinesCard deadlines={data?.upcomingDeadlines || []} loading={loading} />
              </Grid>
              <Grid xs={12} sm={12} md={4}>
                <OverdueDeadlinesCard tasks={data?.todaysTasks?.filter(t => t.due_date && new Date(t.due_date) < new Date() && !t.status_is_closed) || []} loading={loading} />
              </Grid>
            </Grid>
          </Stack>
        </Grid>

        {/* Right Column (3 cols) - Activity Timeline */}
        <Grid xs={12} md={3}>
          <TodayActivityTimeline activities={data?.todaysActivities || []} loading={loading} />
        </Grid>
      </Grid>
    </DashboardContent>
  );
}

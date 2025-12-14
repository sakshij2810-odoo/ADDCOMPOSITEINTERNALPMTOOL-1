import { useEffect, useState } from 'react';
import Grid from '@mui/material/Unstable_Grid2';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { DashboardContent } from 'src/layouts/dashboard';
import { useAuthContext } from 'src/auth/hooks';
import {
  TodayProgressCard,
  TopPriorityTasks,
  TodayAllTasks,
  TaskDistributionChart,
  WeeklyHoursChart,
  UpcomingDeadlinesCard,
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

        {/* Row 2: Progress + QuickActions (5 cols) | Priority Tasks (7 cols) */}
        <Grid xs={12} md={5}>
          <Stack spacing={3} sx={{ height: '100%' }}>
            <TodayProgressCard stats={data?.stats || defaultStats} loading={loading} />
            <QuickActions timeLoggedToday={data?.timeLoggedToday || 0} />
          </Stack>
        </Grid>
        <Grid xs={12} md={7}>
          <TopPriorityTasks tasks={data?.topPriorityTasks || []} loading={loading} />
        </Grid>

        {/* Row 3: All Tasks (full width of left section) */}
        <Grid xs={12} md={9}>
          <TodayAllTasks tasks={data?.todaysTasks || []} loading={loading} />
        </Grid>
        <Grid xs={12} md={3} sx={{ display: { xs: 'none', md: 'block' } }}>
          {/* Placeholder for alignment */}
        </Grid>

        {/* Row 4: 3 small cards + Activity Timeline */}
        <Grid xs={12} sm={6} md={3}>
          <WeeklyHoursChart data={data?.weeklyHours || []} loading={loading} />
        </Grid>
        <Grid xs={12} sm={6} md={3}>
          <TaskDistributionChart data={data?.statusDistribution || []} loading={loading} />
        </Grid>
        <Grid xs={12} sm={6} md={3}>
          <UpcomingDeadlinesCard deadlines={data?.upcomingDeadlines || []} loading={loading} />
        </Grid>
        <Grid xs={12} sm={6} md={3}>
          <TodayActivityTimeline activities={data?.todaysActivities || []} loading={loading} />
        </Grid>
      </Grid>
    </DashboardContent>
  );
}

import { useEffect, useState } from 'react';
import Grid from '@mui/material/Unstable_Grid2';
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
  WeeklySchedule,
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
        <Grid xs={12} md={12}>
          <AppWelcome
            title={`Welcome back 👋 \n ${userName}`}
            img={<SeoIllustration hideBackground />}
            userName={userName}
            currentDate={data?.currentDate || new Date().toISOString().split('T')[0]}
            streak={data?.streak || 0}
            showStreak
          />
        </Grid>

        <Grid xs={12} md={12}>
          <Grid xs={12} md={12}>
            <Grid container spacing={3}>
              <Grid xs={12} md={12}>
                <TodayProgressCard stats={data?.stats || defaultStats} loading={loading} />
              </Grid>

              <Grid xs={12} md={12}>
                <TopPriorityTasks tasks={data?.topPriorityTasks || []} loading={loading} />
              </Grid>
            </Grid>
          </Grid>

          <Grid xs={12} md={4}>
            <Grid container spacing={3}>
              {/* <Grid xs={12}>
              <WeeklySchedule
                deadlines={data?.upcomingDeadlines || []}
                todaysTasks={data?.todaysTasks || []}
                currentDate={data?.currentDate || new Date().toISOString().split('T')[0]}
                loading={loading}
              />
            </Grid> */}

              {/* <Grid xs={12}>
              <TodayActivityTimeline activities={data?.todaysActivities || []} loading={loading} />
            </Grid> */}
            </Grid>
          </Grid>
        </Grid>

        <Grid xs={12} md={12}>
          <Grid xs={9} md={9}>
            <Grid xs={12} md={12}>
              <TodayAllTasks tasks={data?.todaysTasks || []} loading={loading} />
            </Grid>

            <Grid xs={12} md={4}>
              <TaskDistributionChart data={data?.statusDistribution || []} loading={loading} />
            </Grid>

            <Grid xs={12} md={4}>
              <WeeklyHoursChart data={data?.weeklyHours || []} loading={loading} />
            </Grid>

            <Grid xs={12} md={4}>
              <UpcomingDeadlinesCard deadlines={data?.upcomingDeadlines || []} loading={loading} />
            </Grid>
          </Grid>

          <Grid xs={3} md={3}>
            <Grid xs={12} md={12}>
              <TodayActivityTimeline activities={data?.todaysActivities || []} loading={loading} />
            </Grid>
          </Grid>
        </Grid>

        {/* <Grid xs={12} md={4}>
            < timeLoggedToday={data?.timeLoggedToday || 0} />
          </Grid> */}
      </Grid>
    </DashboardContent>
  );
}

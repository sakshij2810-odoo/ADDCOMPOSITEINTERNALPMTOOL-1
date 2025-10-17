import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Unstable_Grid2';
import { DashboardContent } from 'src/layouts/dashboard';
import { SeoIllustration } from 'src/assets/illustrations';
import { svgColorClasses } from 'src/components/svg-color';
import { useAuthContext } from 'src/auth/hooks';
import { AppWidget } from '../app-widget';
import { AppWelcome } from '../app-welcome';
import { AppWidgetSummary } from '../app-widget-summary';
import { AppCurrentDownload } from '../app-current-download';
import { AppAreaInstalled } from '../app-area-installed';
import { AppTopInstalledCountries } from '../app-top-installed-countries';
import { AppTopAuthors } from '../app-top-authors';
import { LatestLeadsDashboard } from '../LatestLeads.dashboard';
import { useEffect, useState } from 'react';
import {
  fetchDashboardStats,
  fetchTaskDistribution,
  fetchProjectDistribution,
  fetchUserDistribution,
  fetchUserRolesCount,
  fetchDepartmentsCount,
  fetchBranchesCount,
  DashboardStats,
  TaskStats,
  ProjectStats,
  UserDistribution,
} from '../services/dashboard-data.service';
import moment from 'moment';

export function OverviewAppView() {
  const {
    user: { first_name, last_name },
  } = useAuthContext();

  console.log('✅ [OverviewAppView] render successfully:');

  const theme = useTheme();
  
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [taskStats, setTaskStats] = useState<TaskStats | null>(null);
  const [projectStats, setProjectStats] = useState<ProjectStats | null>(null);
  const [userDist, setUserDist] = useState<UserDistribution | null>(null);
  const [rolesCount, setRolesCount] = useState<number>(0);
  const [departmentsCount, setDepartmentsCount] = useState<number>(0);
  const [branchesCount, setBranchesCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);
        const [stats, tasks, projects, users, roles, departments, branches] = await Promise.all([
          fetchDashboardStats(),
          fetchTaskDistribution(),
          fetchProjectDistribution(),
          fetchUserDistribution(),
          fetchUserRolesCount(),
          fetchDepartmentsCount(),
          fetchBranchesCount(),
        ]);
        
        setDashboardStats(stats);
        setTaskStats(tasks);
        setProjectStats(projects);
        setUserDist(users);
        setRolesCount(roles);
        setDepartmentsCount(departments);
        setBranchesCount(branches);
      } catch (error) {
        console.error('❌ [DASHBOARD] Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, []);

  const getDefaultChartSeries = () => [15, 18, 12, 51, 68, 11, 39, 37];

  return (
    <DashboardContent maxWidth="xl">
      <Grid container spacing={3}>
        <Grid xs={12} md={12}>
          <AppWelcome
            title={`Welcome back 👋 \n ${`${first_name} ${last_name || ''}`.trim()}`}
            img={<SeoIllustration hideBackground />}
          />
        </Grid>

        {/* Tasks Widget */}
        <Grid xs={12} md={4}>
          <AppWidgetSummary
            title="Total Tasks"
            percent={dashboardStats?.tasks.growth || 0}
            total={dashboardStats?.tasks.total || 0}
            chart={{
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: getDefaultChartSeries(),
            }}
          />
        </Grid>

        {/* Projects Widget */}
        <Grid xs={12} md={4}>
          <AppWidgetSummary
            title="Total Projects"
            percent={dashboardStats?.projects.growth || 0}
            total={dashboardStats?.projects.total || 0}
            chart={{
              colors: [theme.vars.palette.info.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: getDefaultChartSeries(),
            }}
          />
        </Grid>

        {/* Users Widget */}
        <Grid xs={12} md={4}>
          <AppWidgetSummary
            title="Total Active Users"
            percent={dashboardStats?.users.growth || 0}
            total={dashboardStats?.users.active || 0}
            chart={{
              colors: [theme.vars.palette.error.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: getDefaultChartSeries(),
            }}
          />
        </Grid>

        {/* Organization Metrics */}
        <Grid xs={12} md={4}>
          <AppWidgetSummary
            title="Total User Roles"
            percent={0}
            total={rolesCount}
            chart={{
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: getDefaultChartSeries(),
            }}
          />
        </Grid>

        <Grid xs={12} md={4}>
          <AppWidgetSummary
            title="Total Departments"
            percent={0}
            total={departmentsCount}
            chart={{
              colors: [theme.vars.palette.success.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: getDefaultChartSeries(),
            }}
          />
        </Grid>

        <Grid xs={12} md={4}>
          <AppWidgetSummary
            title="Total Branches"
            percent={0}
            total={branchesCount}
            chart={{
              colors: [theme.vars.palette.warning.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: getDefaultChartSeries(),
            }}
          />
        </Grid>

        {/* Task Distribution by Status */}
        <Grid xs={12} md={6} lg={4}>
          <AppCurrentDownload
            title="Task Distribution"
            subheader="Tasks by status"
            chart={{
              series: (taskStats?.tasksByStatus && taskStats.tasksByStatus.length > 0)
                ? taskStats.tasksByStatus.map((item) => ({
                    label: item.status,
                    value: item.count,
                  }))
                : [
                    { label: 'No Data', value: 1 },
                  ],
            }}
          />
        </Grid>

        {/* Project Monthly Chart */}
        <Grid xs={12} md={6} lg={8}>
          <AppAreaInstalled
            title="Projects Over Time"
            subheader={`${dashboardStats?.projects.total || 0} total projects`}
            chart={{
              categories: (projectStats?.projectsByMonth && projectStats.projectsByMonth.length > 0)
                ? projectStats.projectsByMonth.map((item) => item.month)
                : ['Jan 2025', 'Feb 2025', 'Mar 2025', 'Apr 2025', 'May 2025', 'Jun 2025', 'Jul 2025', 'Aug 2025', 'Sep 2025', 'Oct 2025', 'Nov 2025', 'Dec 2025'],
              series: [
                {
                  name: moment().format('YYYY'),
                  data: (projectStats?.projectsByMonth && projectStats.projectsByMonth.length > 0)
                    ? [
                        {
                          name: 'Projects',
                          data: projectStats.projectsByMonth.map((item) => item.count),
                        },
                      ]
                    : [
                        {
                          name: 'Projects',
                          data: [6, 18, 14, 9, 20, 6, 22, 19, 8, 22, 8, 17],
                        },
                      ],
                },
              ],
            }}
          />
        </Grid>

        {/* Latest Leads */}
        <Grid xs={12} lg={12}>
          <LatestLeadsDashboard />
        </Grid>

        {/* Branch Distribution */}
        <Grid xs={12} md={6} lg={4}>
          <AppTopInstalledCountries
            title="Branches"
            list={(dashboardStats?.branches.list || []).map((branch, index) => ({
              id: branch.branch_uuid,
              name: branch.branch_name,
              android: branch.user_count || 0,
              windows: branch.project_count || 0,
              apple: branch.task_count || 0,
              flag: branch.country 
                ? `/assets/icons/flags/ic-flag-${branch.country.toLowerCase()}.svg`
                : '/assets/icons/flags/ic-flag-default.svg',
            }))}
          />
        </Grid>

        {/* User Distribution by Role */}
        <Grid xs={12} md={6} lg={4}>
          <AppTopAuthors
            title="Users by Role"
            list={(userDist?.byRole || []).slice(0, 4).map((item, index) => ({
              id: `role-${index}`,
              name: item.role.replace('_', ' '),
              avatar: `/assets/images/avatar/avatar-${index + 1}.webp`,
              favourite: item.count,
            }))}
          />
        </Grid>

        {/* Summary Widgets */}
        <Grid xs={12} md={6} lg={4}>
          <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
            <AppWidget
              title="Active Projects"
              total={dashboardStats?.projects.active || 0}
              icon="solar:folder-with-files-bold"
              chart={{ series: dashboardStats?.projects.total > 0 
                ? Math.round((dashboardStats.projects.active / dashboardStats.projects.total) * 100)
                : 0 
              }}
            />

            <AppWidget
              title="Total Branches"
              total={dashboardStats?.branches.total || 0}
              icon="solar:buildings-2-bold"
              chart={{
                series: 100,
                colors: [theme.vars.palette.info.light, theme.vars.palette.info.main],
              }}
              sx={{ bgcolor: 'info.dark', [`& .${svgColorClasses.root}`]: { color: 'info.light' } }}
            />
          </Box>
        </Grid>
      </Grid>
    </DashboardContent>
  );
}

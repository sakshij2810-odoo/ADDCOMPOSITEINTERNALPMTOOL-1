import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Unstable_Grid2';
import { DashboardContent } from 'src/layouts/dashboard';
import { SeoIllustration } from 'src/assets/illustrations';
import { svgColorClasses } from 'src/components/svg-color';
import { useAuthContext } from 'src/auth/hooks';
import { AppWidget } from 'src/sections/overview/app/app-widget';
import { AppWelcome } from 'src/sections/overview/app/app-welcome';
import { AppWidgetSummary } from 'src/sections/overview/app/app-widget-summary';
import { AppCurrentDownload } from 'src/sections/overview/app/app-current-download';
import { AppAreaInstalled } from 'src/sections/overview/app/app-area-installed';
import { AppTopInstalledCountries } from 'src/sections/overview/app/app-top-installed-countries';
import { AppTopAuthors } from 'src/sections/overview/app/app-top-authors';
import { AppDepartmentsList } from 'src/sections/overview/app/app-departments-list';
import AppUsersList from 'src/sections/overview/app/app-users-list';
import { CurrentProjectsDashboard } from 'src/sections/overview/app/CurrentProjects.dashboard';
import { useEffect, useState } from 'react';
import {
  fetchDashboardStats,
  fetchWorkPackageDistribution,
  fetchProjectDistribution,
  fetchUserDistribution,
  fetchUserRolesCount,
  fetchDepartmentsCount,
  fetchBranchesCount,
  fetchDepartmentsList,
  fetchActiveUsersList,
  DashboardStats,
  WorkPackageStats,
  ProjectStats,
  UserDistribution,
  Department,
  DashboardUser,
} from 'src/sections/overview/app/services/dashboard-data.service';
import moment from 'moment';

export function OverviewAppView() {
  const {
    user: { first_name, last_name },
  } = useAuthContext();

  console.log('✅ [OverviewAppView] render successfully:');

  const theme = useTheme();

  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [workPackageStats, setWorkPackageStats] = useState<WorkPackageStats | null>(null);
  const [projectStats, setProjectStats] = useState<ProjectStats | null>(null);
  const [userDist, setUserDist] = useState<UserDistribution | null>(null);
  const [rolesCount, setRolesCount] = useState<number>(0);
  const [departmentsCount, setDepartmentsCount] = useState<number>(0);
  const [branchesCount, setBranchesCount] = useState<number>(0);
  const [departmentsList, setDepartmentsList] = useState<Department[]>([]);
  const [usersList, setUsersList] = useState<DashboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);
        const [
          stats,
          workPackages,
          projects,
          users,
          roles,
          departments,
          branches,
          departmentList,
          activeUsers,
        ] = await Promise.all([
          fetchDashboardStats(),
          fetchWorkPackageDistribution(),
          fetchProjectDistribution(),
          fetchUserDistribution(),
          fetchUserRolesCount(),
          fetchDepartmentsCount(),
          fetchBranchesCount(),
          fetchDepartmentsList(),
          fetchActiveUsersList(),
        ]);

        setDashboardStats(stats);
        setWorkPackageStats(workPackages);
        setProjectStats(projects);
        setUserDist(users);
        setRolesCount(roles);
        setDepartmentsCount(departments);
        setBranchesCount(branches);
        setDepartmentsList(departmentList);
        setUsersList(activeUsers);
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

        <Grid xs={12} md={4}>
          <AppWidgetSummary
            title="Total Work Packages"
            percent={dashboardStats?.workPackages.growth || 0}
            total={dashboardStats?.workPackages.total || 0}
            chart={{
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: getDefaultChartSeries(),
            }}
          />
        </Grid>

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

        <Grid xs={12} md={6} lg={4}>
          <AppCurrentDownload
            title="Work Package Distribution"
            subheader="Work packages by status"
            chart={{
              series:
                workPackageStats?.workPackagesByStatus &&
                workPackageStats.workPackagesByStatus.length > 0
                  ? workPackageStats.workPackagesByStatus.map((item: { status: string; count: number }) => ({
                      label: item.status,
                      value: item.count,
                    }))
                  : [{ label: 'No Data', value: 1 }],
            }}
          />
        </Grid>

        <Grid xs={12} md={6} lg={8}>
          <AppAreaInstalled
            title="Projects Over Time"
            subheader={`${dashboardStats?.projects.total || 0} total projects`}
            chart={{
              categories:
                projectStats?.projectsByMonth && projectStats.projectsByMonth.length > 0
                  ? projectStats.projectsByMonth.map((item: { month: string; count: number }) => item.month)
                  : [
                      'Jan 2025',
                      'Feb 2025',
                      'Mar 2025',
                      'Apr 2025',
                      'May 2025',
                      'Jun 2025',
                      'Jul 2025',
                      'Aug 2025',
                      'Sep 2025',
                      'Oct 2025',
                      'Nov 2025',
                      'Dec 2025',
                    ],
              series: [
                {
                  name: moment().format('YYYY'),
                  data:
                    projectStats?.projectsByMonth && projectStats.projectsByMonth.length > 0
                      ? [
                          {
                            name: 'Projects',
                            data: projectStats.projectsByMonth.map((item: { month: string; count: number }) => item.count),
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

        <Grid xs={12} lg={12}>
          <CurrentProjectsDashboard />
        </Grid>

        <Grid xs={12} md={6} lg={4}>
          <AppDepartmentsList
            title="Departments"
            subheader={`${departmentsList.length} departments`}
            list={departmentsList}
          />
        </Grid>

        <Grid xs={12} md={6} lg={4}>
          <AppUsersList
            title="Active Users"
            subheader={`${usersList.length} active users`}
            list={usersList}
          />
        </Grid>

        <Grid xs={12} md={6} lg={4}>
          <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
            <AppWidget
              title="Open Work Packages"
              total={dashboardStats?.workPackages?.open || 0}
              icon="solar:file-text-bold"
              chart={{
                series:
                  (dashboardStats?.workPackages?.total ?? 0) > 0
                    ? Math.round(
                        ((dashboardStats?.workPackages?.open ?? 0) /
                          (dashboardStats?.workPackages?.total ?? 1)) *
                          100
                      )
                    : 0,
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

export default OverviewAppView;

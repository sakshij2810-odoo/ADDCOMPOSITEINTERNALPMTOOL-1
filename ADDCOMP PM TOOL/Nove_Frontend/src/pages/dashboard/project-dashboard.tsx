import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Unstable_Grid2';
import LinearProgress from '@mui/material/LinearProgress';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import { DashboardContent } from 'src/layouts/dashboard';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import moment from 'moment';
import { openProjectService, Project } from 'src/services/openProjectService';
import { AppWidgetSummary } from 'src/sections/overview/app/app-widget-summary';
import { AppCurrentDownload } from 'src/sections/overview/app/app-current-download';
import { AppAreaInstalled } from 'src/sections/overview/app/app-area-installed';
import { AppWidget } from 'src/sections/overview/app/app-widget';
import AppUsersList from 'src/sections/overview/app/app-users-list';
import { svgColorClasses } from 'src/components/svg-color';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { paths } from 'src/routes/paths';
import { fDate } from 'src/utils/format-time';
import {
  fetchDashboardStats,
  fetchActiveUsersList,
  fetchBranchesCount,
  DashboardStats,
  DashboardUser,
} from 'src/sections/overview/app/services/dashboard-data.service';

interface StatusCount {
  status: string;
  count: number;
}

export function ProjectDashboard() {
  const theme = useTheme();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [statusCounts, setStatusCounts] = useState<StatusCount[]>([]);
  const [totalProjects, setTotalProjects] = useState(0);
  const [activeProjects, setActiveProjects] = useState(0);
  const [archivedProjects, setArchivedProjects] = useState(0);
  const [onHoldProjects, setOnHoldProjects] = useState(0);
  const [projectsByMonth, setProjectsByMonth] = useState<Array<{ month: string; count: number }>>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [activeUsers, setActiveUsers] = useState<DashboardUser[]>([]);
  const [branchesCount, setBranchesCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const [projectsResponse, statusResponse, stats, users, branches] = await Promise.all([
          openProjectService.getProjects({ limit: 10, sort_by: 'create_ts:desc' }),
          openProjectService.getStatusCounts(),
          fetchDashboardStats(),
          fetchActiveUsersList(),
          fetchBranchesCount(),
        ]);

        if (projectsResponse.success) {
          setProjects(projectsResponse.data);
          setTotalProjects(projectsResponse.pagination?.total || projectsResponse.data.length);

          const monthlyGroups: Record<string, number> = {};
          projectsResponse.data.forEach((project) => {
            if (project.create_ts) {
              const month = moment(project.create_ts).format('MMM YYYY');
              monthlyGroups[month] = (monthlyGroups[month] || 0) + 1;
            }
          });
          const monthlyData = Object.entries(monthlyGroups)
            .map(([month, count]) => ({ month, count }))
            .sort((a, b) => moment(a.month, 'MMM YYYY').valueOf() - moment(b.month, 'MMM YYYY').valueOf())
            .slice(-12);
          setProjectsByMonth(monthlyData);
        }

        if (statusResponse.success) {
          setStatusCounts(statusResponse.data);
          const active = statusResponse.data.find((s) => s.status === 'active')?.count || 0;
          const archived = statusResponse.data.find((s) => s.status === 'archived')?.count || 0;
          const onHold = statusResponse.data.find((s) => s.status === 'on_hold')?.count || 0;
          setActiveProjects(active);
          setArchivedProjects(archived);
          setOnHoldProjects(onHold);
        }

        setDashboardStats(stats);
        setActiveUsers(users.slice(0, 8));
        setBranchesCount(branches);
      } catch (error) {
        console.error('[ProjectDashboard] Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'success';
      case 'archived':
        return 'default';
      case 'on_hold':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'Active';
      case 'archived':
        return 'Archived';
      case 'on_hold':
        return 'On Hold';
      default:
        return status || 'Unknown';
    }
  };

  const chartData = statusCounts.length > 0
    ? statusCounts.map((item) => ({
        label: getStatusLabel(item.status),
        value: item.count,
      }))
    : [{ label: 'No Data', value: 1 }];

  if (loading) {
    return (
      <DashboardContent maxWidth="xl">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
          <CircularProgress />
        </Box>
      </DashboardContent>
    );
  }

  return (
    <DashboardContent maxWidth="xl">
      <CustomBreadcrumbs
        heading="Projects Dashboard"
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'Projects' },
        ]}
        sx={{ mb: 3 }}
      />

      <Grid container spacing={3}>
        <Grid xs={12} sm={6} md={3}>
          <AppWidgetSummary
            title="Total Projects"
            percent={0}
            total={totalProjects}
            chart={{
              colors: [theme.vars.palette.primary.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: [10, 15, 20, 25, 30, 35, 40, totalProjects],
            }}
          />
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <AppWidgetSummary
            title="Active Projects"
            percent={totalProjects > 0 ? Math.round((activeProjects / totalProjects) * 100) : 0}
            total={activeProjects}
            chart={{
              colors: [theme.vars.palette.success.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: [5, 10, 15, 18, 20, 22, 25, activeProjects],
            }}
          />
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <AppWidgetSummary
            title="On Hold Projects"
            percent={totalProjects > 0 ? Math.round((onHoldProjects / totalProjects) * 100) : 0}
            total={onHoldProjects}
            chart={{
              colors: [theme.vars.palette.warning.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: [2, 3, 4, 3, 5, 4, 3, onHoldProjects],
            }}
          />
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <AppWidgetSummary
            title="Archived Projects"
            percent={totalProjects > 0 ? Math.round((archivedProjects / totalProjects) * 100) : 0}
            total={archivedProjects}
            chart={{
              colors: [theme.vars.palette.grey[500]],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: [1, 2, 3, 4, 5, 6, 7, archivedProjects],
            }}
          />
        </Grid>

        <Grid xs={12} md={4}>
          <AppCurrentDownload
            title="Projects by Status"
            subheader={`${totalProjects} total projects`}
            chart={{
              series: chartData,
            }}
          />
        </Grid>

        <Grid xs={12} md={8}>
          <AppAreaInstalled
            title="Projects Over Time"
            subheader={`${totalProjects} total projects`}
            chart={{
              categories: projectsByMonth.length > 0
                ? projectsByMonth.map((item) => item.month)
                : ['Jan 2025', 'Feb 2025', 'Mar 2025', 'Apr 2025', 'May 2025', 'Jun 2025'],
              series: [
                {
                  name: moment().format('YYYY'),
                  data: [
                    {
                      name: 'Projects',
                      data: projectsByMonth.length > 0
                        ? projectsByMonth.map((item) => item.count)
                        : [0, 0, 0, 0, 0, 0],
                    },
                  ],
                },
              ],
            }}
          />
        </Grid>

        <Grid xs={12} md={8}>
          <Card>
            <CardHeader
              title="Recent Projects"
              subheader={`Last ${projects.length} projects`}
            />
            <TableContainer sx={{ px: 2, pb: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Progress</TableCell>
                    <TableCell>Work Packages</TableCell>
                    <TableCell>Created</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {projects.map((project) => (
                    <TableRow
                      key={project.project_uuid}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/projects/${project.project_uuid}/overview`)}
                    >
                      <TableCell>
                        <Typography variant="subtitle2" noWrap sx={{ maxWidth: 200 }}>
                          {project.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 200, display: 'block' }}>
                          {project.identifier}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={getStatusLabel(project.status || '')}
                          color={getStatusColor(project.status || '')}
                          size="small"
                        />
                      </TableCell>
                      <TableCell sx={{ minWidth: 120 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LinearProgress
                            variant="determinate"
                            value={project.progress || 0}
                            sx={{ width: 60, height: 6, borderRadius: 1 }}
                          />
                          <Typography variant="caption">
                            {project.progress || 0}%
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {project.work_packages_count || 0}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {project.create_ts ? fDate(project.create_ts) : '-'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                  {projects.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                          No projects found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>

        <Grid xs={12} md={4}>
          <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
            <AppWidget
              title="Active Projects"
              total={activeProjects}
              icon="solar:folder-with-files-bold"
              chart={{
                series: totalProjects > 0
                  ? Math.round((activeProjects / totalProjects) * 100)
                  : 0,
              }}
            />

            <AppWidget
              title="Total Branches"
              total={branchesCount}
              icon="solar:buildings-2-bold"
              chart={{
                series: 100,
                colors: [theme.vars.palette.info.light, theme.vars.palette.info.main],
              }}
              sx={{ bgcolor: 'info.dark', [`& .${svgColorClasses.root}`]: { color: 'info.light' } }}
            />
          </Box>
        </Grid>

        <Grid xs={12} md={4}>
          <AppUsersList
            title="Active Users"
            subheader={`${activeUsers.length} active users`}
            list={activeUsers}
          />
        </Grid>
      </Grid>
    </DashboardContent>
  );
}

export default ProjectDashboard;

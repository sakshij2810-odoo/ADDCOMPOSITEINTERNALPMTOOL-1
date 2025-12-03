import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Unstable_Grid2';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import CircularProgress from '@mui/material/CircularProgress';
import { DashboardContent } from 'src/layouts/dashboard';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import moment from 'moment';
import { openProjectService, WorkPackage } from 'src/services/openProjectService';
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
  fetchActiveUsersList,
  fetchBranchesCount,
  DashboardUser,
} from 'src/sections/overview/app/services/dashboard-data.service';

const stringToColor = (string: string) => {
  let hash = 0;
  for (let i = 0; i < string.length; i++) {
    hash = string.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = '#';
  for (let i = 0; i < 3; i++) {
    const value = (hash >> (i * 8)) & 0xff;
    color += `00${value.toString(16)}`.slice(-2);
  }
  return color;
};

interface StatusStats {
  status_name: string;
  status_color: string;
  count: number;
}

interface PriorityStats {
  priority_name: string;
  priority_color: string;
  count: number;
}

export function WorkpackageDashboard() {
  const theme = useTheme();
  const navigate = useNavigate();

  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [statusStats, setStatusStats] = useState<StatusStats[]>([]);
  const [priorityStats, setPriorityStats] = useState<PriorityStats[]>([]);
  const [totalWorkPackages, setTotalWorkPackages] = useState(0);
  const [openWorkPackages, setOpenWorkPackages] = useState(0);
  const [overdueWorkPackages, setOverdueWorkPackages] = useState(0);
  const [closedWorkPackages, setClosedWorkPackages] = useState(0);
  const [wpByMonth, setWpByMonth] = useState<Array<{ month: string; count: number }>>([]);
  const [activeUsers, setActiveUsers] = useState<DashboardUser[]>([]);
  const [branchesCount, setBranchesCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const [allWpResponse, users, branches] = await Promise.all([
          openProjectService.getAllWorkPackages({ limit: 100, sort_by: 'create_ts', sort_order: 'desc' }),
          fetchActiveUsersList(),
          fetchBranchesCount(),
        ]);

        if (allWpResponse.success) {
          setWorkPackages(allWpResponse.data.slice(0, 10));
          setTotalWorkPackages(allWpResponse.pagination?.total || allWpResponse.data.length);

          const statusMap = new Map<string, StatusStats>();
          const priorityMap = new Map<string, PriorityStats>();
          let openCount = 0;
          let overdueCount = 0;
          let closedCount = 0;

          allWpResponse.data.forEach((wp) => {
            const statusKey = wp.status_name || 'Unknown';
            if (!statusMap.has(statusKey)) {
              statusMap.set(statusKey, {
                status_name: statusKey,
                status_color: wp.status_color || '#808080',
                count: 0,
              });
            }
            statusMap.get(statusKey)!.count++;

            const priorityKey = wp.priority_name || 'Unknown';
            if (!priorityMap.has(priorityKey)) {
              priorityMap.set(priorityKey, {
                priority_name: priorityKey,
                priority_color: wp.priority_color || '#808080',
                count: 0,
              });
            }
            priorityMap.get(priorityKey)!.count++;

            if (wp.status_is_closed) {
              closedCount++;
            } else {
              openCount++;
              if (wp.due_date && new Date(wp.due_date) < new Date()) {
                overdueCount++;
              }
            }
          });

          setStatusStats(Array.from(statusMap.values()));
          setPriorityStats(Array.from(priorityMap.values()));
          setOpenWorkPackages(openCount);
          setOverdueWorkPackages(overdueCount);
          setClosedWorkPackages(closedCount);

          const monthlyGroups: Record<string, number> = {};
          allWpResponse.data.forEach((wp) => {
            if (wp.create_ts) {
              const month = moment(wp.create_ts).format('MMM YYYY');
              monthlyGroups[month] = (monthlyGroups[month] || 0) + 1;
            }
          });
          const monthlyData = Object.entries(monthlyGroups)
            .map(([month, count]) => ({ month, count }))
            .sort((a, b) => moment(a.month, 'MMM YYYY').valueOf() - moment(b.month, 'MMM YYYY').valueOf())
            .slice(-12);
          setWpByMonth(monthlyData);
        }

        setActiveUsers(users.slice(0, 8));
        setBranchesCount(branches);
      } catch (error) {
        console.error('[WorkpackageDashboard] Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const statusChartData = statusStats.length > 0
    ? statusStats.map((item) => ({
        label: item.status_name,
        value: item.count,
      }))
    : [{ label: 'No Data', value: 1 }];

  const priorityChartData = priorityStats.length > 0
    ? priorityStats.map((item) => ({
        label: item.priority_name,
        value: item.count,
      }))
    : [{ label: 'No Data', value: 1 }];

  const getInitials = (name: string) => {
    if (!name) return '?';
    const parts = name.split(' ');
    return parts.length > 1
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.substring(0, 2).toUpperCase();
  };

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
        heading="Work Packages Dashboard"
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'Work Packages' },
        ]}
        sx={{ mb: 3 }}
      />

      <Grid container spacing={3}>
        <Grid xs={12} sm={6} md={3}>
          <AppWidgetSummary
            title="Total Work Packages"
            percent={0}
            total={totalWorkPackages}
            chart={{
              colors: [theme.vars.palette.primary.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: [20, 30, 40, 50, 60, 70, 80, totalWorkPackages],
            }}
          />
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <AppWidgetSummary
            title="Open Work Packages"
            percent={totalWorkPackages > 0 ? Math.round((openWorkPackages / totalWorkPackages) * 100) : 0}
            total={openWorkPackages}
            chart={{
              colors: [theme.vars.palette.info.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: [10, 15, 20, 25, 30, 35, 40, openWorkPackages],
            }}
          />
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <AppWidgetSummary
            title="Overdue Work Packages"
            percent={totalWorkPackages > 0 ? Math.round((overdueWorkPackages / totalWorkPackages) * 100) : 0}
            total={overdueWorkPackages}
            chart={{
              colors: [theme.vars.palette.error.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: [2, 3, 4, 5, 4, 3, 2, overdueWorkPackages],
            }}
          />
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <AppWidgetSummary
            title="Closed Work Packages"
            percent={totalWorkPackages > 0 ? Math.round((closedWorkPackages / totalWorkPackages) * 100) : 0}
            total={closedWorkPackages}
            chart={{
              colors: [theme.vars.palette.success.main],
              categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
              series: [5, 10, 15, 20, 25, 30, 35, closedWorkPackages],
            }}
          />
        </Grid>

        <Grid xs={12} md={4}>
          <AppCurrentDownload
            title="Work Packages by Status"
            subheader={`${totalWorkPackages} total work packages`}
            chart={{
              series: statusChartData,
            }}
          />
        </Grid>

        <Grid xs={12} md={8}>
          <AppAreaInstalled
            title="Work Packages Over Time"
            subheader={`${totalWorkPackages} total work packages`}
            chart={{
              categories: wpByMonth.length > 0
                ? wpByMonth.map((item) => item.month)
                : ['Jan 2025', 'Feb 2025', 'Mar 2025', 'Apr 2025', 'May 2025', 'Jun 2025'],
              series: [
                {
                  name: moment().format('YYYY'),
                  data: [
                    {
                      name: 'Work Packages',
                      data: wpByMonth.length > 0
                        ? wpByMonth.map((item) => item.count)
                        : [0, 0, 0, 0, 0, 0],
                    },
                  ],
                },
              ],
            }}
          />
        </Grid>

        <Grid xs={12} md={4}>
          <AppCurrentDownload
            title="Work Packages by Priority"
            subheader="Distribution by priority level"
            chart={{
              series: priorityChartData,
            }}
          />
        </Grid>

        <Grid xs={12} md={8}>
          <Card>
            <CardHeader
              title="Recent Work Packages"
              subheader={`Last ${workPackages.length} work packages`}
            />
            <TableContainer sx={{ px: 2, pb: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>ID</TableCell>
                    <TableCell>Subject</TableCell>
                    <TableCell>Project</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Assignee</TableCell>
                    <TableCell>Due Date</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {workPackages.map((wp) => (
                    <TableRow
                      key={wp.wp_uuid}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/workpackages/${wp.wp_uuid}`)}
                    >
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          #{wp.id}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="subtitle2" noWrap sx={{ maxWidth: 180 }}>
                          {wp.subject}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" noWrap sx={{ maxWidth: 100 }}>
                          {wp.project_name || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={wp.status_name || 'Unknown'}
                          size="small"
                          sx={{
                            backgroundColor: wp.status_color || '#808080',
                            color: '#fff',
                            fontSize: '0.7rem',
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={wp.priority_name || 'Normal'}
                          size="small"
                          sx={{
                            backgroundColor: wp.priority_color || '#808080',
                            color: '#fff',
                            fontSize: '0.7rem',
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        {wp.assigned_to_name ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar
                              src={wp.assigned_to_photo || undefined}
                              sx={{
                                width: 24,
                                height: 24,
                                fontSize: '0.7rem',
                                bgcolor: stringToColor(wp.assigned_to_name),
                              }}
                            >
                              {getInitials(wp.assigned_to_name)}
                            </Avatar>
                            <Typography variant="body2" noWrap sx={{ maxWidth: 80 }}>
                              {wp.assigned_to_name}
                            </Typography>
                          </Box>
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            -
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="caption"
                          color={
                            wp.due_date && new Date(wp.due_date) < new Date()
                              ? 'error.main'
                              : 'text.secondary'
                          }
                        >
                          {wp.due_date ? fDate(wp.due_date) : '-'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                  {workPackages.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                          No work packages found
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
              title="Open Work Packages"
              total={openWorkPackages}
              icon="solar:file-text-bold"
              chart={{
                series: totalWorkPackages > 0
                  ? Math.round((openWorkPackages / totalWorkPackages) * 100)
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

export default WorkpackageDashboard;

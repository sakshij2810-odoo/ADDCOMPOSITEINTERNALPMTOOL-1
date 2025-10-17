import { Helmet } from 'react-helmet-async';
import { useState } from 'react';
import {
  Container,
  Grid,
  Card,
  CardHeader,
  CardContent,
  Typography,
  Box,
  Button,
  Tab,
  Tabs,
  Alert,
  LinearProgress,
  Chip,
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Assessment,
  Timeline,
  AccountBalance,
  Speed,
  Download,
  DateRange,
} from '@mui/icons-material';
import { CONFIG } from 'src/config-global';
import { useAppConfiguration } from 'src/providers';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

export default function AnalyticsDashboard() {
  const { companyName } = useAppConfiguration();
  const [tabValue, setTabValue] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  return (
    <>
      <Helmet>
        <title>Analytics & Reports - {companyName || CONFIG.appName}</title>
      </Helmet>

      <Container maxWidth="xl">
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h4">Analytics & Reports</Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button variant="outlined" startIcon={<DateRange />}>
                Select Period
              </Button>
              <Button variant="contained" startIcon={<Download />}>
                Export Report
              </Button>
            </Box>
          </Box>

          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        Project Profitability
                      </Typography>
                      <Typography variant="h4">-</Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                        <TrendingUp fontSize="small" color="success" />
                        <Typography variant="caption" color="success.main">
                          +12.5% vs last month
                        </Typography>
                      </Box>
                    </Box>
                    <AccountBalance sx={{ fontSize: 48, color: 'success.main', opacity: 0.3 }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        On-Time Delivery
                      </Typography>
                      <Typography variant="h4">-</Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                        <TrendingDown fontSize="small" color="error" />
                        <Typography variant="caption" color="error.main">
                          -3.2% vs last month
                        </Typography>
                      </Box>
                    </Box>
                    <Speed sx={{ fontSize: 48, color: 'warning.main', opacity: 0.3 }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        Team Productivity
                      </Typography>
                      <Typography variant="h4">-</Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                        <TrendingUp fontSize="small" color="success" />
                        <Typography variant="caption" color="success.main">
                          +8.1% vs last month
                        </Typography>
                      </Box>
                    </Box>
                    <TrendingUp sx={{ fontSize: 48, color: 'info.main', opacity: 0.3 }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        Budget Variance
                      </Typography>
                      <Typography variant="h4">-</Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                        <TrendingUp fontSize="small" color="success" />
                        <Typography variant="caption" color="success.main">
                          Within budget
                        </Typography>
                      </Box>
                    </Box>
                    <Timeline sx={{ fontSize: 48, color: 'primary.main', opacity: 0.3 }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
            <Tabs value={tabValue} onChange={handleTabChange}>
              <Tab label="Project Performance" />
              <Tab label="Team Analytics" />
              <Tab label="Financial Reports" />
              <Tab label="Time Tracking" />
            </Tabs>
          </Box>

          <TabPanel value={tabValue} index={0}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <Card>
                  <CardHeader title="Project Completion Timeline" />
                  <CardContent>
                    <Alert severity="info">
                      Timeline analysis chart showing:
                      <ul>
                        <li>Planned vs. actual delivery dates</li>
                        <li>Project delay patterns and trends</li>
                        <li>Critical path analysis</li>
                        <li>Milestone achievement rates</li>
                      </ul>
                    </Alert>
                    <Box sx={{ mt: 3 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Sample Projects
                      </Typography>
                      {['Project Alpha', 'Project Beta', 'Project Gamma'].map((project, index) => (
                        <Box key={project} sx={{ mb: 2 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                            <Typography variant="body2">{project}</Typography>
                            <Chip
                              label={index === 0 ? 'On Track' : index === 1 ? 'Delayed' : 'Completed'}
                              size="small"
                              color={index === 0 ? 'success' : index === 1 ? 'warning' : 'default'}
                            />
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={(index + 1) * 30}
                            color={index === 0 ? 'success' : index === 1 ? 'warning' : 'primary'}
                            sx={{ height: 8, borderRadius: 4 }}
                          />
                        </Box>
                      ))}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={4}>
                <Card>
                  <CardHeader title="Performance Indicators" />
                  <CardContent>
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Average Delay
                      </Typography>
                      <Typography variant="h5" color="warning.main">
                        3.2 days
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={65}
                        color="warning"
                        sx={{ mt: 1, height: 6, borderRadius: 3 }}
                      />
                    </Box>

                    <Box sx={{ mb: 3 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Completion Rate
                      </Typography>
                      <Typography variant="h5" color="success.main">
                        87%
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={87}
                        color="success"
                        sx={{ mt: 1, height: 6, borderRadius: 3 }}
                      />
                    </Box>

                    <Box>
                      <Typography variant="subtitle2" gutterBottom>
                        Budget Adherence
                      </Typography>
                      <Typography variant="h5" color="primary.main">
                        92%
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={92}
                        color="primary"
                        sx={{ mt: 1, height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <Card>
              <CardHeader title="Team Performance Metrics" />
              <CardContent>
                <Alert severity="info">
                  Team analytics dashboard featuring:
                  <ul>
                    <li>Individual productivity scores based on task completion</li>
                    <li>Percentage-based time tracking analysis</li>
                    <li>Team member utilization rates</li>
                    <li>Skill-based performance metrics</li>
                    <li>Reallocation request patterns</li>
                  </ul>
                </Alert>
              </CardContent>
            </Card>
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card>
                  <CardHeader title="Project Profitability Analysis" />
                  <CardContent>
                    <Alert severity="success">
                      Financial tracking includes:
                      <ul>
                        <li>Budget vs. actual cost comparison</li>
                        <li>Revenue per project calculation</li>
                        <li>Profit margin analysis</li>
                        <li>Resource cost allocation</li>
                      </ul>
                    </Alert>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card>
                  <CardHeader title="Cost Distribution" />
                  <CardContent>
                    <Alert severity="info">
                      Cost breakdown by:
                      <ul>
                        <li>Personnel costs (time tracking based)</li>
                        <li>Material and external costs</li>
                        <li>Overhead allocation</li>
                        <li>Client billing reconciliation</li>
                      </ul>
                    </Alert>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>

          <TabPanel value={tabValue} index={3}>
            <Card>
              <CardHeader title="Time Tracking Analytics" />
              <CardContent>
                <Alert severity="info">
                  Percentage-based time tracking analysis:
                  <ul>
                    <li>Daily time allocation across projects</li>
                    <li>Task completion time vs. estimates</li>
                    <li>Team member time utilization patterns</li>
                    <li>Billable vs. non-billable hours</li>
                    <li>Project profitability based on time spent</li>
                  </ul>
                </Alert>
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    This Week's Time Distribution
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                    <Chip label="Billable: 75%" color="success" />
                    <Chip label="Internal: 15%" color="info" />
                    <Chip label="Meetings: 10%" color="warning" />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </TabPanel>
        </Box>
      </Container>
    </>
  );
}

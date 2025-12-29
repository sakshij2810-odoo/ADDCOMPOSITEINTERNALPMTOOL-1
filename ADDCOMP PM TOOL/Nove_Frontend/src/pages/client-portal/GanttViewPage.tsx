import { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Container,
  Typography,
  AppBar,
  Toolbar,
  Button,
  IconButton,
  CircularProgress,
  Alert,
  Paper,
  Stack,
  LinearProgress,
  Tooltip,
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '@iconify/react';
import clientPortalService from 'src/services/clientPortalService';

interface GanttItem {
  id: string;
  type: string;
  name: string;
  start: string | null;
  end: string | null;
  progress: number | null;
  assignee?: string | null;
  parent?: string;
  children?: GanttItem[];
}

interface ShareConfig {
  display_name: string | null;
  show_progress: boolean;
  show_dates: boolean;
  show_milestones: boolean;
  show_task_names: boolean;
  show_assignees: boolean;
  show_subtasks: boolean;
}

export default function ClientPortalGanttViewPage() {
  const navigate = useNavigate();
  const { shareUuid } = useParams<{ shareUuid: string }>();
  const [ganttData, setGanttData] = useState<GanttItem[]>([]);
  const [shareConfig, setShareConfig] = useState<ShareConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const clientInfo = clientPortalService.getClientInfo();

  useEffect(() => {
    if (!clientPortalService.isAuthenticated()) {
      navigate('/client-portal/login');
      return;
    }

    if (shareUuid) {
      fetchGanttData();
    }
  }, [navigate, shareUuid]);

  const fetchGanttData = async () => {
    try {
      const result = await clientPortalService.getGanttData(shareUuid!);
      if (result.success) {
        setGanttData(result.data.gantt_data);
        setShareConfig(result.data.share_config);
      } else {
        setError(result.error?.message || 'Failed to load Gantt data');
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        clientPortalService.logout();
        navigate('/client-portal/login');
      } else if (err.response?.status === 404) {
        setError('This shared resource is no longer available or has expired.');
      } else {
        setError('Failed to load Gantt data');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate('/client-portal/dashboard');
  };

  const handleLogout = () => {
    clientPortalService.logout();
    navigate('/portal');
  };

  const { minDate, maxDate, dateRange } = useMemo(() => {
    const flattenItems = (items: GanttItem[]): GanttItem[] => {
      let flat: GanttItem[] = [];
      for (const item of items) {
        flat.push(item);
        if (item.children) {
          flat = flat.concat(flattenItems(item.children));
        }
      }
      return flat;
    };

    const allItems = flattenItems(ganttData);
    const dates = allItems
      .flatMap((item) => [item.start, item.end])
      .filter((d): d is string => !!d)
      .map((d) => new Date(d).getTime());

    if (dates.length === 0) {
      const now = new Date();
      return {
        minDate: now,
        maxDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        dateRange: 30,
      };
    }

    const min = new Date(Math.min(...dates));
    const max = new Date(Math.max(...dates));
    const range = Math.max(1, Math.ceil((max.getTime() - min.getTime()) / (24 * 60 * 60 * 1000)));

    return { minDate: min, maxDate: max, dateRange: range };
  }, [ganttData]);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString();
  };

  const getBarPosition = (start: string | null, end: string | null) => {
    if (!start || !end) return { left: 0, width: 0 };

    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();
    const minTime = minDate.getTime();
    const totalTime = dateRange * 24 * 60 * 60 * 1000;

    const left = ((startTime - minTime) / totalTime) * 100;
    const width = ((endTime - startTime) / totalTime) * 100;

    return { left: Math.max(0, left), width: Math.max(2, width) };
  };

  const getItemColor = (type: string) => {
    switch (type) {
      case 'project':
        return '#3366FF';
      case 'work_package_group':
        return '#00B8D9';
      case 'task':
        return '#36B37E';
      default:
        return '#6554C0';
    }
  };

  const renderGanttRow = (item: GanttItem, level: number = 0) => {
    const { left, width } = getBarPosition(item.start, item.end);
    const color = getItemColor(item.type);

    return (
      <Box key={item.id}>
        <Box
          sx={{
            display: 'flex',
            borderBottom: '1px solid #eee',
            minHeight: 48,
            '&:hover': { bgcolor: 'rgba(0,0,0,0.02)' },
          }}
        >
          <Box
            sx={{
              width: 300,
              minWidth: 300,
              p: 1.5,
              pl: 2 + level * 2,
              display: 'flex',
              alignItems: 'center',
              borderRight: '1px solid #eee',
            }}
          >
            <Icon
              icon={
                item.type === 'project'
                  ? 'eva:folder-outline'
                  : item.type === 'work_package_group'
                    ? 'eva:layers-outline'
                    : 'eva:file-text-outline'
              }
              width={18}
              style={{ marginRight: 8, color }}
            />
            <Typography
              variant="body2"
              sx={{
                fontWeight: item.type === 'project' ? 600 : 400,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {item.name}
            </Typography>
          </Box>

          {shareConfig?.show_dates && (
            <>
              <Box
                sx={{
                  width: 100,
                  minWidth: 100,
                  p: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRight: '1px solid #eee',
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  {formatDate(item.start)}
                </Typography>
              </Box>
              <Box
                sx={{
                  width: 100,
                  minWidth: 100,
                  p: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRight: '1px solid #eee',
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  {formatDate(item.end)}
                </Typography>
              </Box>
            </>
          )}

          {shareConfig?.show_progress && (
            <Box
              sx={{
                width: 80,
                minWidth: 80,
                p: 1.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRight: '1px solid #eee',
              }}
            >
              <Typography variant="caption" fontWeight={500}>
                {item.progress !== null ? `${item.progress}%` : '-'}
              </Typography>
            </Box>
          )}

          <Box
            sx={{
              flexGrow: 1,
              position: 'relative',
              p: 1,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {item.start && item.end && (
              <Tooltip
                title={`${item.name}: ${formatDate(item.start)} - ${formatDate(item.end)}${item.progress !== null ? ` (${item.progress}%)` : ''}`}
              >
                <Box
                  sx={{
                    position: 'absolute',
                    left: `${left}%`,
                    width: `${width}%`,
                    height: 24,
                    bgcolor: color,
                    borderRadius: 1,
                    opacity: 0.9,
                    transition: 'all 0.2s',
                    '&:hover': {
                      opacity: 1,
                      transform: 'scaleY(1.1)',
                    },
                  }}
                >
                  {shareConfig?.show_progress && item.progress !== null && item.progress > 0 && (
                    <Box
                      sx={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${item.progress}%`,
                        bgcolor: 'rgba(255,255,255,0.3)',
                        borderRadius: 1,
                      }}
                    />
                  )}
                </Box>
              </Tooltip>
            )}
          </Box>
        </Box>

        {item.children?.map((child) => renderGanttRow(child, level + 1))}
      </Box>
    );
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      <AppBar position="static" sx={{ bgcolor: '#1a2332' }}>
        <Toolbar>
          <IconButton color="inherit" onClick={handleBack} sx={{ mr: 2 }}>
            <Icon icon="eva:arrow-back-outline" />
          </IconButton>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 1,
              background: 'linear-gradient(135deg, #3366FF 0%, #1939B7 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mr: 2,
            }}
          >
            <Icon icon="eva:bar-chart-outline" width={20} color="white" />
          </Box>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>
            {shareConfig?.display_name || 'Project Timeline'}
          </Typography>
          <Typography variant="body2" sx={{ mr: 2, color: 'rgba(255,255,255,0.7)' }}>
            {clientInfo?.company_name || clientInfo?.email}
          </Typography>
          <Button
            color="inherit"
            onClick={handleLogout}
            startIcon={<Icon icon="eva:log-out-outline" />}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} action={
            <Button color="inherit" size="small" onClick={handleBack}>
              Go Back
            </Button>
          }>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : ganttData.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Icon
              icon="eva:calendar-outline"
              width={64}
              style={{ color: '#ccc', marginBottom: 16 }}
            />
            <Typography variant="h6" color="text.secondary">
              No timeline data available
            </Typography>
          </Paper>
        ) : (
          <Paper sx={{ overflow: 'hidden' }}>
            <Box sx={{ overflowX: 'auto' }}>
              <Box sx={{ minWidth: 800 }}>
                <Box
                  sx={{
                    display: 'flex',
                    bgcolor: '#f9fafb',
                    borderBottom: '2px solid #eee',
                    fontWeight: 600,
                  }}
                >
                  <Box
                    sx={{
                      width: 300,
                      minWidth: 300,
                      p: 1.5,
                      borderRight: '1px solid #eee',
                    }}
                  >
                    <Typography variant="subtitle2">Task Name</Typography>
                  </Box>
                  {shareConfig?.show_dates && (
                    <>
                      <Box
                        sx={{
                          width: 100,
                          minWidth: 100,
                          p: 1.5,
                          textAlign: 'center',
                          borderRight: '1px solid #eee',
                        }}
                      >
                        <Typography variant="subtitle2">Start</Typography>
                      </Box>
                      <Box
                        sx={{
                          width: 100,
                          minWidth: 100,
                          p: 1.5,
                          textAlign: 'center',
                          borderRight: '1px solid #eee',
                        }}
                      >
                        <Typography variant="subtitle2">End</Typography>
                      </Box>
                    </>
                  )}
                  {shareConfig?.show_progress && (
                    <Box
                      sx={{
                        width: 80,
                        minWidth: 80,
                        p: 1.5,
                        textAlign: 'center',
                        borderRight: '1px solid #eee',
                      }}
                    >
                      <Typography variant="subtitle2">Progress</Typography>
                    </Box>
                  )}
                  <Box sx={{ flexGrow: 1, p: 1.5 }}>
                    <Typography variant="subtitle2">Timeline</Typography>
                  </Box>
                </Box>

                {ganttData.map((item) => renderGanttRow(item))}
              </Box>
            </Box>
          </Paper>
        )}
      </Container>
    </Box>
  );
}

import { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Paper,
  Button,
  Tooltip,
  useTheme,
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { ClientPortalLayout } from 'src/layouts/client-portal/layout';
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
  const theme = useTheme();
  const navigate = useNavigate();
  const { shareUuid } = useParams<{ shareUuid: string }>();
  const [ganttData, setGanttData] = useState<GanttItem[]>([]);
  const [shareConfig, setShareConfig] = useState<ShareConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
        return theme.palette.primary.main;
      case 'work_package_group':
        return theme.palette.info.main;
      case 'task':
        return theme.palette.success.main;
      default:
        return theme.palette.secondary.main;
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
            borderBottom: 1,
            borderColor: 'divider',
            minHeight: 48,
            '&:hover': { bgcolor: 'action.hover' },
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
              borderRight: 1,
              borderColor: 'divider',
            }}
          >
            <Icon
              icon={
                item.type === 'project'
                  ? 'solar:folder-bold-duotone'
                  : item.type === 'work_package_group'
                    ? 'solar:layers-bold-duotone'
                    : 'solar:document-bold-duotone'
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
              {shareConfig?.show_task_names || item.type === 'project' || item.type === 'work_package_group' 
                ? item.name 
                : 'Task Item'}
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
                  borderRight: 1,
                  borderColor: 'divider',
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
                  borderRight: 1,
                  borderColor: 'divider',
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
                borderRight: 1,
                borderColor: 'divider',
              }}
            >
              <Typography variant="caption" fontWeight={500}>
                {item.progress !== null ? `${item.progress}%` : '-'}
              </Typography>
            </Box>
          )}

          {shareConfig?.show_assignees && (
            <Box
              sx={{
                width: 120,
                minWidth: 120,
                p: 1.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRight: 1,
                borderColor: 'divider',
              }}
            >
              <Typography variant="caption" color="text.secondary" noWrap>
                {item.assignee || '-'}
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
                title={(() => {
                  const showName = shareConfig?.show_task_names || item.type === 'project' || item.type === 'work_package_group';
                  const parts = [];
                  if (showName) parts.push(item.name);
                  else parts.push('Timeline Item');
                  if (shareConfig?.show_dates) parts.push(`${formatDate(item.start)} - ${formatDate(item.end)}`);
                  if (shareConfig?.show_progress && item.progress !== null) parts.push(`${item.progress}%`);
                  return parts.join(' | ');
                })()}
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

        {shareConfig?.show_subtasks && item.children?.map((child) => renderGanttRow(child, level + 1))}
      </Box>
    );
  };

  if (loading) {
    return (
      <ClientPortalLayout>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </ClientPortalLayout>
    );
  }

  return (
    <ClientPortalLayout>
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <Button
            variant="outlined"
            startIcon={<Icon icon="eva:arrow-back-outline" />}
            onClick={handleBack}
          >
            Back
          </Button>
          <Typography variant="h4">
            {shareConfig?.display_name || 'Project Timeline'}
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} action={
            <Button color="inherit" size="small" onClick={handleBack}>
              Go Back
            </Button>
          }>
            {error}
          </Alert>
        )}

        {ganttData.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Icon
              icon="solar:calendar-bold-duotone"
              width={64}
              style={{ opacity: 0.3 }}
            />
            <Typography variant="h6" color="text.secondary" sx={{ mt: 2 }}>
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
                    bgcolor: 'background.neutral',
                    borderBottom: 2,
                    borderColor: 'divider',
                    fontWeight: 600,
                  }}
                >
                  <Box
                    sx={{
                      width: 300,
                      minWidth: 300,
                      p: 1.5,
                      borderRight: 1,
                      borderColor: 'divider',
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
                          borderRight: 1,
                          borderColor: 'divider',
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
                          borderRight: 1,
                          borderColor: 'divider',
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
                        borderRight: 1,
                        borderColor: 'divider',
                      }}
                    >
                      <Typography variant="subtitle2">Progress</Typography>
                    </Box>
                  )}
                  {shareConfig?.show_assignees && (
                    <Box
                      sx={{
                        width: 120,
                        minWidth: 120,
                        p: 1.5,
                        textAlign: 'center',
                        borderRight: 1,
                        borderColor: 'divider',
                      }}
                    >
                      <Typography variant="subtitle2">Assignee</Typography>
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
      </Box>
    </ClientPortalLayout>
  );
}

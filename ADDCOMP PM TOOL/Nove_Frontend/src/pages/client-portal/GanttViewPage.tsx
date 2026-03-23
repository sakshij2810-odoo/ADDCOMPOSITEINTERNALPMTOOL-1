import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Button,
  Avatar,
  Tooltip,
  Collapse,
  IconButton,
  ToggleButton,
  ToggleButtonGroup,
  Chip,
  useTheme,
  Paper,
} from '@mui/material';
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Today as TodayIcon,
  ChevronRight as ChevronRightSmallIcon,
  Refresh as RefreshIcon,
  Folder as FolderIcon,
  FolderOpen as FolderOpenIcon,
} from '@mui/icons-material';
import { Icon } from '@iconify/react';
import { useNavigate, useParams } from 'react-router-dom';
import { ClientPortalLayout } from 'src/layouts/client-portal/layout';
import clientPortalService from 'src/services/clientPortalService';
import { stringToColor, getColorFamily } from 'src/utils/projectColors';

const getContrastTextColor = (bgColor: string, isDarkMode: boolean): string => {
  if (!bgColor) return isDarkMode ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.87)';
  
  let r = 0, g = 0, b = 0, a = 1;
  
  if (bgColor.startsWith('rgba')) {
    const match = bgColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+),?\s*([\d.]+)?\)/);
    if (match) {
      r = parseInt(match[1], 10);
      g = parseInt(match[2], 10);
      b = parseInt(match[3], 10);
      a = match[4] ? parseFloat(match[4]) : 1;
    }
  } else if (bgColor.startsWith('#')) {
    const hex = bgColor.replace('#', '');
    if (hex.length === 6) {
      r = parseInt(hex.substring(0, 2), 16);
      g = parseInt(hex.substring(2, 4), 16);
      b = parseInt(hex.substring(4, 6), 16);
    }
  }
  
  if (a < 0.4) {
    return isDarkMode ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.87)';
  }
  
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  
  if (a < 0.6) {
    return isDarkMode ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.87)';
  }
  
  return luminance > 0.5 ? 'rgba(0,0,0,0.87)' : 'rgba(255,255,255,0.95)';
};

const UNIFIED_BAR_HEIGHT = 24;

const ROW_HEIGHTS = {
  project: 72,
  workPackage: 52,
  task: 36,
};

const parseLocalDate = (dateStr: string | Date): Date => {
  if (dateStr instanceof Date) return new Date(dateStr);
  
  let date: Date;
  
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    const dateOnly = dateStr.split('T')[0];
    const [year, month, day] = dateOnly.split('-').map(Number);
    date = new Date(year, month - 1, day, 12, 0, 0, 0);
  } else if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(dateStr)) {
    const parts = dateStr.split('/');
    const month = parseInt(parts[0], 10);
    const day = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    date = new Date(year, month - 1, day, 12, 0, 0, 0);
  } else {
    date = new Date(dateStr);
  }
  
  if (isNaN(date.getTime())) {
    return new Date();
  }
  
  return date;
};

type TimePeriod = 'today' | 'week' | 'month' | 'quarter' | 'year';

interface DateRange {
  start: Date;
  end: Date;
  label: string;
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

interface GanttItem {
  id: string;
  type: 'project' | 'work_package_group' | 'task' | 'sub_task' | 'milestone';
  name: string;
  start: string | null;
  end: string | null;
  progress: number | null;
  assignee?: string | null;
  color?: string | null;
  parent?: string;
  work_package_group_id?: number | null;
  children?: GanttItem[];
}

interface ProjectData {
  project: GanttItem;
  workPackageGroups: GanttItem[];
  tasks: GanttItem[];
}

export default function ClientPortalGanttViewPage() {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const navigate = useNavigate();
  const { shareUuid } = useParams<{ shareUuid: string }>();
  
  const [ganttData, setGanttData] = useState<GanttItem[]>([]);
  const [shareConfig, setShareConfig] = useState<ShareConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());

  const leftPanelScrollRef = useRef<HTMLDivElement>(null);
  const rightPanelScrollRef = useRef<HTMLDivElement>(null);
  const isScrollingSyncedRef = useRef(false);
  
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('month');
  const [baseDate, setBaseDate] = useState<Date>(() => new Date());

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
        if (result.data.gantt_data.length > 0) {
          setExpandedProjects(new Set([result.data.gantt_data[0].id]));
        }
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

  const projectsData = useMemo<ProjectData[]>(() => {
    return ganttData
      .filter(item => item.type === 'project')
      .map(project => {
        const allChildren = project.children || [];
        const workPackageGroups = allChildren.filter(c => c.type === 'work_package_group');
        const tasks = allChildren.filter(c => c.type === 'task' || c.type === 'sub_task');
        
        workPackageGroups.forEach(group => {
          if (group.children) {
            tasks.push(...group.children);
            group.children.forEach(task => {
              if (task.children && shareConfig?.show_subtasks) {
                tasks.push(...task.children);
              }
            });
          }
        });

        return {
          project,
          workPackageGroups,
          tasks: allChildren.flatMap(c => {
            if (c.type === 'work_package_group') {
              return c.children || [];
            }
            return [c];
          }),
        };
      });
  }, [ganttData, shareConfig]);

  const calculateDateRange = (period: TimePeriod, baseDate?: Date): DateRange => {
    const today = baseDate ? new Date(baseDate) : new Date();
    today.setHours(0, 0, 0, 0);
    let start = new Date(today);
    let end = new Date(today);
    let label = 'Today';

    switch (period) {
      case 'today': {
        start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);
        end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
        label = `Today (${today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
        break;
      }
      case 'week': {
        const day = today.getDay();
        const diff = today.getDate() - day + (day === 0 ? -6 : 1);
        start = new Date(today.getFullYear(), today.getMonth(), diff, 0, 0, 0, 0);
        end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
        label = `This Week (${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}-${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
        break;
      }
      case 'month': {
        start = new Date(today.getFullYear(), today.getMonth(), 1, 0, 0, 0, 0);
        const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        end = new Date(today.getFullYear(), today.getMonth(), lastDayOfMonth, 23, 59, 59, 999);
        label = `${start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
        break;
      }
      case 'quarter': {
        const quarter = Math.floor(today.getMonth() / 3);
        start = new Date(today.getFullYear(), quarter * 3, 1, 0, 0, 0, 0);
        const lastMonthOfQuarter = (quarter + 1) * 3 - 1;
        const lastDayOfQuarter = new Date(today.getFullYear(), lastMonthOfQuarter + 1, 0).getDate();
        end = new Date(today.getFullYear(), lastMonthOfQuarter, lastDayOfQuarter, 23, 59, 59, 999);
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const startMonth = monthNames[start.getMonth()];
        const endMonth = monthNames[end.getMonth()];
        label = `Q${quarter + 1} ${today.getFullYear()} (${startMonth}-${endMonth})`;
        break;
      }
      case 'year': {
        start = new Date(today.getFullYear(), 0, 1, 0, 0, 0, 0);
        end = new Date(today.getFullYear(), 11, 31, 23, 59, 59, 999);
        label = `${today.getFullYear()}`;
        break;
      }
    }

    return { start: new Date(start), end: new Date(end), label };
  };

  const dateRange = useMemo(() => {
    return calculateDateRange(timePeriod, baseDate);
  }, [timePeriod, baseDate]);

  const dateHeaders = useMemo(() => {
    const headers: Date[] = [];
    const current = new Date(dateRange.start);

    if (timePeriod === 'today') {
      for (let i = 0; i < 24; i++) {
        headers.push(new Date(current));
        current.setHours(current.getHours() + 1);
      }
    } else if (timePeriod === 'week') {
      for (let i = 0; i < 7; i++) {
        headers.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }
    } else if (timePeriod === 'month') {
      while (current.getMonth() === dateRange.start.getMonth()) {
        headers.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }
    } else if (timePeriod === 'quarter') {
      while (current <= dateRange.end) {
        headers.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }
    } else if (timePeriod === 'year') {
      for (let i = 0; i < 12; i++) {
        headers.push(new Date(current));
        current.setMonth(current.getMonth() + 1);
      }
    }

    return headers;
  }, [dateRange, timePeriod]);

  const getColumnWidth = (): number => {
    if (timePeriod === 'week') return 100;
    if (timePeriod === 'year') return 100;
    if (timePeriod === 'today') return 50;
    if (timePeriod === 'quarter') return 35;
    if (timePeriod === 'month') return 50;
    return 100;
  };

  const getBarPosition = (item: GanttItem) => {
    if (!item.start || !item.end) return null;

    const wpStart = parseLocalDate(item.start);
    const wpEnd = parseLocalDate(item.end);
    
    if (isNaN(wpStart.getTime()) || isNaN(wpEnd.getTime())) return null;
    if (wpEnd < dateRange.start || wpStart > dateRange.end) return null;

    const wpStartAdjusted = new Date(wpStart);
    wpStartAdjusted.setHours(0, 0, 0, 0);
    const clampedStart = wpStartAdjusted < dateRange.start ? dateRange.start : wpStartAdjusted;
    
    const wpEndAdjusted = new Date(wpEnd);
    wpEndAdjusted.setHours(23, 59, 59, 999);
    const clampedEnd = wpEndAdjusted > dateRange.end ? dateRange.end : wpEndAdjusted;

    const columnWidth = getColumnWidth();
    let startOffset = 0;
    let duration = 0;

    if (timePeriod === 'today') {
      const unitMs = 60 * 60 * 1000;
      startOffset = Math.max(0, (clampedStart.getTime() - dateRange.start.getTime()) / unitMs);
      duration = Math.max(0.1, (clampedEnd.getTime() - clampedStart.getTime()) / unitMs);
    } else if (timePeriod === 'week' || timePeriod === 'month' || timePeriod === 'quarter') {
      const unitMs = 24 * 60 * 60 * 1000;
      startOffset = Math.max(0, (clampedStart.getTime() - dateRange.start.getTime()) / unitMs);
      duration = Math.max(0.1, (clampedEnd.getTime() - clampedStart.getTime()) / unitMs);
    } else if (timePeriod === 'year') {
      const startMonthIndex = clampedStart.getMonth();
      const startYear = clampedStart.getFullYear();
      const rangeStartYear = dateRange.start.getFullYear();
      const rangeStartMonth = dateRange.start.getMonth();
      
      const monthsFromStart = (startYear - rangeStartYear) * 12 + (startMonthIndex - rangeStartMonth);
      const daysInMonth = new Date(clampedStart.getFullYear(), clampedStart.getMonth() + 1, 0).getDate();
      const dayFraction = (clampedStart.getDate() - 1) / daysInMonth;
      
      startOffset = Math.max(0, monthsFromStart + dayFraction);
      
      const endMonthIndex = clampedEnd.getMonth();
      const endYear = clampedEnd.getFullYear();
      const monthsToEnd = (endYear - rangeStartYear) * 12 + (endMonthIndex - rangeStartMonth);
      const daysInEndMonth = new Date(clampedEnd.getFullYear(), clampedEnd.getMonth() + 1, 0).getDate();
      const endDayFraction = clampedEnd.getDate() / daysInEndMonth;
      const endOffset = monthsToEnd + endDayFraction;
      
      duration = Math.max(0.2, endOffset - startOffset);
    }

    return {
      left: `${startOffset * columnWidth}px`,
      width: `${Math.max(20, duration * columnWidth)}px`,
    };
  };

  const formatHeaderDate = (date: Date): string => {
    if (timePeriod === 'today') {
      return `${date.getHours()}:00`;
    } else if (timePeriod === 'week') {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else if (timePeriod === 'month') {
      return date.getDate().toString();
    } else if (timePeriod === 'quarter') {
      return `${date.toLocaleDateString('en-US', { month: 'short' })} ${date.getDate()}`;
    } else if (timePeriod === 'year') {
      return date.toLocaleString('en-US', { month: 'short' });
    }
    return '';
  };

  const getPeriodHeaderLabel = (): string => {
    const start = dateRange.start;
    if (timePeriod === 'month') {
      return start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    } else if (timePeriod === 'year') {
      return `${start.getFullYear()}`;
    }
    return dateRange.label;
  };

  const handlePrev = () => {
    const newDate = new Date(baseDate);
    if (timePeriod === 'today') {
      newDate.setDate(newDate.getDate() - 1);
    } else if (timePeriod === 'week') {
      newDate.setDate(newDate.getDate() - 7);
    } else if (timePeriod === 'month') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else if (timePeriod === 'quarter') {
      newDate.setMonth(newDate.getMonth() - 3);
    } else if (timePeriod === 'year') {
      newDate.setFullYear(newDate.getFullYear() - 1);
    }
    setBaseDate(newDate);
  };

  const handleNext = () => {
    const newDate = new Date(baseDate);
    if (timePeriod === 'today') {
      newDate.setDate(newDate.getDate() + 1);
    } else if (timePeriod === 'week') {
      newDate.setDate(newDate.getDate() + 7);
    } else if (timePeriod === 'month') {
      newDate.setMonth(newDate.getMonth() + 1);
    } else if (timePeriod === 'quarter') {
      newDate.setMonth(newDate.getMonth() + 3);
    } else if (timePeriod === 'year') {
      newDate.setFullYear(newDate.getFullYear() + 1);
    }
    setBaseDate(newDate);
  };

  const handleToday = () => {
    setBaseDate(new Date());
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

  const toggleTask = (taskId: string) => {
    setExpandedTasks(prev => {
      const next = new Set(prev);
      if (next.has(taskId)) {
        next.delete(taskId);
      } else {
        next.add(taskId);
      }
      return next;
    });
  };

  const handleLeftPanelScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    if (isScrollingSyncedRef.current) return;
    isScrollingSyncedRef.current = true;
    if (rightPanelScrollRef.current) {
      rightPanelScrollRef.current.scrollTop = e.currentTarget.scrollTop;
    }
    requestAnimationFrame(() => {
      isScrollingSyncedRef.current = false;
    });
  }, []);

  const handleRightPanelScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    if (isScrollingSyncedRef.current) return;
    isScrollingSyncedRef.current = true;
    if (leftPanelScrollRef.current) {
      leftPanelScrollRef.current.scrollTop = e.currentTarget.scrollTop;
    }
    requestAnimationFrame(() => {
      isScrollingSyncedRef.current = false;
    });
  }, []);

  const getTasksForGroup = (project: GanttItem, groupId: string | null): GanttItem[] => {
    const allChildren = project.children || [];
    if (groupId === null) {
      return allChildren.filter(c => c.type === 'task' && !c.parent);
    }
    const group = allChildren.find(c => c.id === groupId && c.type === 'work_package_group');
    return group?.children || [];
  };

  const getItemName = (item: GanttItem): string => {
    if (item.type === 'project' || item.type === 'work_package_group') {
      return item.name;
    }
    return shareConfig?.show_task_names ? item.name : 'Task';
  };

  const getItemAssignee = (item: GanttItem): string => {
    if (!shareConfig?.show_assignees) return '';
    return item.assignee || 'Unassigned';
  };

  const columnWidth = getColumnWidth();
  const timelineWidth = dateHeaders.length * columnWidth;
  const leftPanelWidth = 300;

  const isToday = (date: Date): boolean => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isWeekend = (date: Date): boolean => {
    const day = date.getDay();
    return day === 0 || day === 6;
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
          <>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 2,
                flexWrap: 'wrap',
                gap: 2,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <IconButton onClick={handlePrev} size="small">
                  <ChevronLeftIcon />
                </IconButton>
                <Typography variant="h6" sx={{ minWidth: 200, textAlign: 'center' }}>
                  {getPeriodHeaderLabel()}
                </Typography>
                <IconButton onClick={handleNext} size="small">
                  <ChevronRightIcon />
                </IconButton>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<TodayIcon />}
                  onClick={handleToday}
                >
                  Today
                </Button>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <ToggleButtonGroup
                  value={timePeriod}
                  exclusive
                  onChange={(_, value) => value && setTimePeriod(value)}
                  size="small"
                >
                  <ToggleButton value="today">Today</ToggleButton>
                  <ToggleButton value="week">Week</ToggleButton>
                  <ToggleButton value="month">Month</ToggleButton>
                  <ToggleButton value="quarter">Quarter</ToggleButton>
                  <ToggleButton value="year">Year</ToggleButton>
                </ToggleButtonGroup>

                <IconButton onClick={fetchGanttData} size="small">
                  <RefreshIcon />
                </IconButton>
              </Box>
            </Box>

            <Box
              sx={{
                display: 'flex',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  width: leftPanelWidth,
                  flexShrink: 0,
                  borderRight: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                }}
              >
                <Box
                  sx={{
                    height: 48,
                    display: 'flex',
                    alignItems: 'center',
                    px: 2,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'action.hover',
                  }}
                >
                  <Typography variant="subtitle2" fontWeight={600}>
                    Project / Work Package / Task
                  </Typography>
                </Box>

                <Box
                  ref={leftPanelScrollRef}
                  onScroll={handleLeftPanelScroll}
                  sx={{
                    maxHeight: 'calc(100vh - 350px)',
                    overflowY: 'auto',
                    overflowX: 'hidden',
                  }}
                >
                  {ganttData.filter(item => item.type === 'project').map((project) => {
                    const projectColor = project.color || stringToColor(project.name);
                    const colorFamily = getColorFamily(projectColor);
                    const isProjectExpanded = expandedProjects.has(project.id);
                    const workPackageGroups = (project.children || []).filter(c => c.type === 'work_package_group');
                    const directTasks = (project.children || []).filter(c => c.type === 'task' || (c.type === 'milestone' && shareConfig?.show_milestones));
                    const taskCount = workPackageGroups.length > 0 ? workPackageGroups.reduce((sum, g) => sum + (g.children?.length || 0), 0) : directTasks.length;
                    const groupCount = workPackageGroups.length;

                    return (
                      <Box key={project.id}>
                        <Box
                          onClick={() => toggleProject(project.id)}
                          sx={{
                            height: ROW_HEIGHTS.project,
                            display: 'flex',
                            alignItems: 'center',
                            px: 2,
                            cursor: 'pointer',
                            borderBottom: '1px solid',
                            borderColor: 'divider',
                            bgcolor: isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)',
                            '&:hover': { bgcolor: 'action.hover' },
                          }}
                        >
                          <IconButton 
                            size="small" 
                            sx={{ 
                              mr: 0.5,
                              transform: isProjectExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                              transition: 'transform 0.15s ease',
                            }}
                          >
                            <ChevronRightSmallIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                          <Box
                            sx={{
                              width: 28,
                              height: 28,
                              borderRadius: '6px',
                              bgcolor: colorFamily.project,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              mr: 1.5,
                            }}
                          >
                            {isProjectExpanded ? (
                              <FolderOpenIcon sx={{ fontSize: 16, color: colorFamily.projectText }} />
                            ) : (
                              <FolderIcon sx={{ fontSize: 16, color: colorFamily.projectText }} />
                            )}
                          </Box>
                          <Box sx={{ flex: 1, minWidth: 0, mr: 1 }}>
                            <Typography variant="body2" fontWeight={600} noWrap sx={{ fontSize: '0.85rem', lineHeight: 1.3 }}>
                              {project.name}
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5, flexWrap: 'wrap' }}>
                              {groupCount > 0 && (
                                <Chip
                                  label={`${groupCount} ${groupCount === 1 ? 'group' : 'groups'}`}
                                  size="small"
                                  sx={{ 
                                    height: 18, 
                                    fontSize: '0.65rem',
                                    fontWeight: 600,
                                    bgcolor: colorFamily.workPackage,
                                    color: colorFamily.workPackageText,
                                    borderRadius: '9px',
                                    '& .MuiChip-label': { px: 1 },
                                  }}
                                />
                              )}
                              {taskCount > 0 && (
                                <Chip
                                  label={`${taskCount} ${taskCount === 1 ? 'task' : 'tasks'}`}
                                  size="small"
                                  sx={{ 
                                    height: 18, 
                                    fontSize: '0.65rem',
                                    fontWeight: 600,
                                    bgcolor: colorFamily.task,
                                    color: colorFamily.taskText,
                                    borderRadius: '9px',
                                    '& .MuiChip-label': { px: 1 },
                                  }}
                                />
                              )}
                            </Box>
                            {shareConfig?.show_dates && (
                              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem', mt: 0.25, display: 'block' }}>
                                {project.start && project.end 
                                  ? `${new Date(project.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${new Date(project.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                                  : project.start
                                    ? `From ${new Date(project.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                                    : 'No dates set'}
                              </Typography>
                            )}
                          </Box>
                        </Box>

                        <Collapse in={isProjectExpanded}>
                          {workPackageGroups.map((group) => {
                            const isGroupExpanded = expandedGroups.has(group.id);
                            const groupTasks = group.children || [];

                            return (
                              <Box key={group.id}>
                                <Box
                                  onClick={() => toggleGroup(group.id)}
                                  sx={{
                                    height: ROW_HEIGHTS.workPackage,
                                    display: 'flex',
                                    alignItems: 'center',
                                    pl: 5,
                                    pr: 1,
                                    cursor: 'pointer',
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                    bgcolor: 'rgba(0,0,0,0.02)',
                                    '&:hover': { bgcolor: 'action.hover' },
                                  }}
                                >
                                  <IconButton 
                                    size="small" 
                                    sx={{ 
                                      mr: 0.5,
                                      transform: isGroupExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                                      transition: 'transform 0.15s ease',
                                    }}
                                  >
                                    <ChevronRightSmallIcon sx={{ fontSize: 14 }} />
                                  </IconButton>
                                  <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography variant="body2" fontWeight={600} noWrap sx={{ fontSize: '0.8rem', lineHeight: 1.3 }}>
                                      {group.name}
                                    </Typography>
                                    {shareConfig?.show_dates && (group.start || group.end) && (
                                      <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', display: 'block' }}>
                                        {group.start && group.end
                                          ? `${new Date(group.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${new Date(group.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                                          : group.start
                                            ? `From ${new Date(group.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                                            : `Until ${new Date(group.end!).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
                                      </Typography>
                                    )}
                                  </Box>
                                </Box>

                                <Collapse in={isGroupExpanded}>
                                  {groupTasks
                                    .filter(t => t.type !== 'milestone' || shareConfig?.show_milestones)
                                    .map((task) => {
                                    const taskName = getItemName(task);
                                    const assigneeName = getItemAssignee(task) || 'Unassigned';
                                    const assigneeInitial = assigneeName.charAt(0).toUpperCase();
                                    const isTaskExpanded = expandedTasks.has(task.id);
                                    const isMilestone = task.type === 'milestone';
                                    const subTasks = shareConfig?.show_subtasks ? (task.children || []).filter(st => st.type !== 'milestone' || shareConfig?.show_milestones) : [];

                                    return (
                                      <Box key={task.id}>
                                        <Box
                                          sx={{
                                            height: ROW_HEIGHTS.task,
                                            display: 'flex',
                                            alignItems: 'center',
                                            pl: 7,
                                            pr: 1,
                                            cursor: 'pointer',
                                            borderBottom: '1px solid',
                                            borderColor: 'divider',
                                            bgcolor: 'rgba(0,0,0,0.03)',
                                            '&:hover': { bgcolor: 'action.hover' },
                                          }}
                                        >
                                          {subTasks.length > 0 && !isMilestone && (
                                            <IconButton 
                                              size="small" 
                                              onClick={(e) => { e.stopPropagation(); toggleTask(task.id); }}
                                              sx={{ 
                                                mr: 0.5, 
                                                p: 0.25,
                                                transform: isTaskExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                                                transition: 'transform 0.15s ease',
                                              }}
                                            >
                                              <ChevronRightSmallIcon sx={{ fontSize: 12 }} />
                                            </IconButton>
                                          )}
                                          {isMilestone && (
                                            <Tooltip title="Milestone">
                                              <Box sx={{ display: 'flex', alignItems: 'center', mr: 0.75 }}>
                                                <Icon icon="ph:diamond-fill" style={{ fontSize: 14, color: theme.palette.warning.main }} />
                                              </Box>
                                            </Tooltip>
                                          )}
                                          {shareConfig?.show_assignees && !isMilestone && (
                                            <Tooltip title={assigneeName}>
                                              <Avatar
                                                sx={{
                                                  width: 22,
                                                  height: 22,
                                                  fontSize: '0.7rem',
                                                  mr: 1,
                                                  bgcolor: stringToColor(assigneeName),
                                                }}
                                              >
                                                {assigneeInitial}
                                              </Avatar>
                                            </Tooltip>
                                          )}
                                          <Typography variant="body2" noWrap sx={{ fontSize: '0.75rem', flex: 1, fontWeight: isMilestone ? 600 : 400 }}>
                                            {taskName}
                                          </Typography>
                                        </Box>

                                        {shareConfig?.show_subtasks && !isMilestone && (
                                          <Collapse in={isTaskExpanded}>
                                            {subTasks.map((subTask) => {
                                              const subTaskName = getItemName(subTask);
                                              const subAssigneeName = getItemAssignee(subTask) || 'Unassigned';
                                              const subAssigneeInitial = subAssigneeName.charAt(0).toUpperCase();

                                              return (
                                                <Box
                                                  key={subTask.id}
                                                  sx={{
                                                    height: ROW_HEIGHTS.task - 4,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    pl: 9,
                                                    pr: 1,
                                                    borderBottom: '1px solid',
                                                    borderColor: 'divider',
                                                    bgcolor: 'rgba(0,0,0,0.04)',
                                                    '&:hover': { bgcolor: 'action.hover' },
                                                  }}
                                                >
                                                  {shareConfig?.show_assignees && (
                                                    <Tooltip title={subAssigneeName}>
                                                      <Avatar
                                                        sx={{
                                                          width: 18,
                                                          height: 18,
                                                          fontSize: '0.6rem',
                                                          mr: 1,
                                                          bgcolor: stringToColor(subAssigneeName),
                                                        }}
                                                      >
                                                        {subAssigneeInitial}
                                                      </Avatar>
                                                    </Tooltip>
                                                  )}
                                                  <Typography 
                                                    variant="body2" 
                                                    noWrap 
                                                    sx={{ fontSize: '0.7rem', flex: 1, color: 'text.secondary' }}
                                                  >
                                                    {subTaskName}
                                                  </Typography>
                                                </Box>
                                              );
                                            })}
                                          </Collapse>
                                        )}
                                      </Box>
                                    );
                                  })}
                                </Collapse>
                              </Box>
                            );
                          })}

                          {(() => {
                            const ungroupedTasks = (project.children || []).filter(c => (c.type === 'task' || c.type === 'milestone') && !workPackageGroups.some(g => g.children?.some(gc => gc.id === c.id)));
                            if (ungroupedTasks.length === 0) return null;

                            const isUngroupedExpanded = expandedGroups.has(`ungrouped-${project.id}`);

                            return (
                              <Box>
                                <Box
                                  onClick={() => toggleGroup(`ungrouped-${project.id}`)}
                                  sx={{
                                    height: ROW_HEIGHTS.workPackage,
                                    display: 'flex',
                                    alignItems: 'center',
                                    pl: 5,
                                    pr: 1,
                                    cursor: 'pointer',
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                    bgcolor: 'rgba(0,0,0,0.02)',
                                    '&:hover': { bgcolor: 'action.hover' },
                                  }}
                                >
                                  <IconButton 
                                    size="small" 
                                    sx={{ 
                                      mr: 1,
                                      transform: isUngroupedExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                                      transition: 'transform 0.15s ease',
                                    }}
                                  >
                                    <ChevronRightSmallIcon sx={{ fontSize: 14 }} />
                                  </IconButton>
                                  <Typography variant="body2" color="text.secondary" noWrap sx={{ flex: 1, fontSize: '0.8rem' }}>
                                    Ungrouped Tasks
                                  </Typography>
                                </Box>

                                <Collapse in={isUngroupedExpanded}>
                                  {ungroupedTasks
                                    .filter(t => t.type !== 'milestone' || shareConfig?.show_milestones)
                                    .map((task) => {
                                    const taskName = getItemName(task);
                                    const assigneeName = getItemAssignee(task) || 'Unassigned';
                                    const assigneeInitial = assigneeName.charAt(0).toUpperCase();
                                    const isTaskExpanded = expandedTasks.has(task.id);
                                    const isMilestone = task.type === 'milestone';
                                    const subTasks = shareConfig?.show_subtasks ? (task.children || []).filter(st => st.type !== 'milestone' || shareConfig?.show_milestones) : [];

                                    return (
                                      <Box key={task.id}>
                                        <Box
                                          sx={{
                                            height: ROW_HEIGHTS.task,
                                            display: 'flex',
                                            alignItems: 'center',
                                            pl: 7,
                                            pr: 1,
                                            cursor: 'pointer',
                                            borderBottom: '1px solid',
                                            borderColor: 'divider',
                                            bgcolor: 'rgba(0,0,0,0.03)',
                                            '&:hover': { bgcolor: 'action.hover' },
                                          }}
                                        >
                                          {subTasks.length > 0 && !isMilestone && (
                                            <IconButton 
                                              size="small" 
                                              onClick={(e) => { e.stopPropagation(); toggleTask(task.id); }}
                                              sx={{ 
                                                mr: 0.5, 
                                                p: 0.25,
                                                transform: isTaskExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                                                transition: 'transform 0.15s ease',
                                              }}
                                            >
                                              <ChevronRightSmallIcon sx={{ fontSize: 12 }} />
                                            </IconButton>
                                          )}
                                          {isMilestone && (
                                            <Tooltip title="Milestone">
                                              <Box sx={{ display: 'flex', alignItems: 'center', mr: 0.75 }}>
                                                <Icon icon="ph:diamond-fill" style={{ fontSize: 14, color: theme.palette.warning.main }} />
                                              </Box>
                                            </Tooltip>
                                          )}
                                          {shareConfig?.show_assignees && !isMilestone && (
                                            <Tooltip title={assigneeName}>
                                              <Avatar
                                                sx={{
                                                  width: 22,
                                                  height: 22,
                                                  fontSize: '0.7rem',
                                                  mr: 1,
                                                  bgcolor: stringToColor(assigneeName),
                                                }}
                                              >
                                                {assigneeInitial}
                                              </Avatar>
                                            </Tooltip>
                                          )}
                                          <Typography variant="body2" noWrap sx={{ fontSize: '0.75rem', flex: 1, fontWeight: isMilestone ? 600 : 400 }}>
                                            {taskName}
                                          </Typography>
                                        </Box>

                                        {shareConfig?.show_subtasks && !isMilestone && (
                                          <Collapse in={isTaskExpanded}>
                                            {subTasks.map((subTask) => {
                                              const subTaskName = getItemName(subTask);
                                              const subAssigneeName = getItemAssignee(subTask) || 'Unassigned';
                                              const subAssigneeInitial = subAssigneeName.charAt(0).toUpperCase();

                                              return (
                                                <Box
                                                  key={subTask.id}
                                                  sx={{
                                                    height: ROW_HEIGHTS.task - 4,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    pl: 9,
                                                    pr: 1,
                                                    borderBottom: '1px solid',
                                                    borderColor: 'divider',
                                                    bgcolor: 'rgba(0,0,0,0.04)',
                                                    '&:hover': { bgcolor: 'action.hover' },
                                                  }}
                                                >
                                                  {shareConfig?.show_assignees && (
                                                    <Tooltip title={subAssigneeName}>
                                                      <Avatar
                                                        sx={{
                                                          width: 18,
                                                          height: 18,
                                                          fontSize: '0.6rem',
                                                          mr: 1,
                                                          bgcolor: stringToColor(subAssigneeName),
                                                        }}
                                                      >
                                                        {subAssigneeInitial}
                                                      </Avatar>
                                                    </Tooltip>
                                                  )}
                                                  <Typography 
                                                    variant="body2" 
                                                    noWrap 
                                                    sx={{ fontSize: '0.7rem', flex: 1, color: 'text.secondary' }}
                                                  >
                                                    {subTaskName}
                                                  </Typography>
                                                </Box>
                                              );
                                            })}
                                          </Collapse>
                                        )}
                                      </Box>
                                    );
                                  })}
                                </Collapse>
                              </Box>
                            );
                          })()}
                        </Collapse>
                      </Box>
                    );
                  })}
                </Box>
              </Box>

              <Box sx={{ flex: 1, overflowX: 'auto' }}>
                <Box sx={{ minWidth: timelineWidth }}>
                  <Box
                    sx={{
                      display: 'flex',
                      height: 48,
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                      bgcolor: 'action.hover',
                    }}
                  >
                    {dateHeaders.map((date, idx) => (
                      <Box
                        key={idx}
                        sx={{
                          width: columnWidth,
                          minWidth: columnWidth,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRight: '1px solid',
                          borderColor: 'divider',
                          bgcolor: isToday(date) ? 'primary.main' : isWeekend(date) ? 'action.selected' : 'transparent',
                          color: isToday(date) ? 'primary.contrastText' : 'text.primary',
                        }}
                      >
                        <Typography variant="caption" fontWeight={isToday(date) ? 600 : 400}>
                          {formatHeaderDate(date)}
                        </Typography>
                      </Box>
                    ))}
                  </Box>

                  <Box 
                    ref={rightPanelScrollRef}
                    onScroll={handleRightPanelScroll}
                    sx={{ 
                      maxHeight: 'calc(100vh - 350px)', 
                      overflowY: 'auto',
                      overflowX: 'hidden',
                    }}
                  >
                    {ganttData.filter(item => item.type === 'project').map((project) => {
                      const projectColor = project.color || stringToColor(project.name);
                      const colorFamily = getColorFamily(projectColor);
                      const isProjectExpanded = expandedProjects.has(project.id);
                      const workPackageGroups = (project.children || []).filter(c => c.type === 'work_package_group');
                      const barPosition = getBarPosition(project);

                      return (
                        <Box key={project.id}>
                          <Box
                            sx={{
                              height: ROW_HEIGHTS.project,
                              position: 'relative',
                              borderBottom: '1px solid',
                              borderColor: 'divider',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            {dateHeaders.map((_, idx) => (
                              <Box
                                key={idx}
                                sx={{
                                  width: columnWidth,
                                  height: '100%',
                                  borderRight: '1px solid',
                                  borderColor: 'divider',
                                  bgcolor: isWeekend(dateHeaders[idx]) ? 'action.selected' : 'transparent',
                                }}
                              />
                            ))}
                            {barPosition && (
                              <Tooltip title={`${project.name}${shareConfig?.show_progress && project.progress != null ? ` - ${project.progress}%` : ''}`}>
                                <Box
                                  sx={{
                                    position: 'absolute',
                                    left: barPosition.left,
                                    width: barPosition.width,
                                    height: UNIFIED_BAR_HEIGHT + 4,
                                    borderRadius: '6px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    bgcolor: colorFamily.project,
                                    border: `2px solid ${colorFamily.projectText}40`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    px: 1.5,
                                    overflow: 'hidden',
                                    zIndex: 2,
                                    '&:hover': {
                                      transform: 'translateY(-50%) translateY(-1px)',
                                      boxShadow: '0 2px 4px rgba(0,0,0,0.12)',
                                    },
                                  }}
                                >
                                  {shareConfig?.show_progress && project.progress != null && project.progress > 0 && (
                                    <Box
                                      sx={{
                                        position: 'absolute',
                                        left: 0,
                                        top: 0,
                                        bottom: 0,
                                        width: `${project.progress}%`,
                                        bgcolor: 'rgba(255,255,255,0.25)',
                                        borderRadius: '4px 0 0 4px',
                                      }}
                                    />
                                  )}
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      color: colorFamily.projectText,
                                      fontWeight: 600,
                                      fontSize: '0.8rem',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      position: 'relative',
                                      zIndex: 1,
                                    }}
                                  >
                                    {project.name}
                                  </Typography>
                                </Box>
                              </Tooltip>
                            )}
                          </Box>

                          <Collapse in={isProjectExpanded}>
                            {workPackageGroups.map((group) => {
                              const isGroupExpanded = expandedGroups.has(group.id);
                              const groupTasks = group.children || [];
                              const groupBarPosition = getBarPosition(group);

                              return (
                                <Box key={group.id}>
                                  <Box
                                    sx={{
                                      height: ROW_HEIGHTS.workPackage,
                                      position: 'relative',
                                      borderBottom: '1px solid',
                                      borderColor: 'divider',
                                      display: 'flex',
                                      alignItems: 'center',
                                    }}
                                  >
                                    {dateHeaders.map((_, idx) => (
                                      <Box
                                        key={idx}
                                        sx={{
                                          width: columnWidth,
                                          height: '100%',
                                          borderRight: '1px solid',
                                          borderColor: 'divider',
                                          bgcolor: isWeekend(dateHeaders[idx]) ? 'action.selected' : 'transparent',
                                        }}
                                      />
                                    ))}
                                    {groupBarPosition && (
                                      <Tooltip title={`${group.name}${shareConfig?.show_progress && group.progress != null ? ` - ${group.progress}%` : ''}`}>
                                        <Box
                                          sx={{
                                            position: 'absolute',
                                            left: groupBarPosition.left,
                                            width: groupBarPosition.width,
                                            height: UNIFIED_BAR_HEIGHT,
                                            borderRadius: '4px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            bgcolor: colorFamily.workPackage,
                                            display: 'flex',
                                            alignItems: 'center',
                                            px: 1,
                                            overflow: 'hidden',
                                            zIndex: 2,
                                          }}
                                        >
                                          <Typography
                                            variant="caption"
                                            sx={{
                                              color: colorFamily.workPackageText,
                                              fontWeight: 500,
                                              fontSize: '0.75rem',
                                              whiteSpace: 'nowrap',
                                              overflow: 'hidden',
                                              textOverflow: 'ellipsis',
                                            }}
                                          >
                                            {group.name}
                                          </Typography>
                                        </Box>
                                      </Tooltip>
                                    )}
                                  </Box>

                                  <Collapse in={isGroupExpanded}>
                                    {groupTasks
                                      .filter(t => t.type !== 'milestone' || shareConfig?.show_milestones)
                                      .map((task) => {
                                      const taskBarPosition = getBarPosition(task);
                                      const taskName = getItemName(task);
                                      const isTaskExpanded = expandedTasks.has(task.id);
                                      const isMilestone = task.type === 'milestone';
                                      const subTasks = shareConfig?.show_subtasks ? (task.children || []).filter(st => st.type !== 'milestone' || shareConfig?.show_milestones) : [];

                                      return (
                                        <Box key={task.id}>
                                          <Box
                                            sx={{
                                              height: ROW_HEIGHTS.task,
                                              position: 'relative',
                                              borderBottom: '1px solid',
                                              borderColor: 'divider',
                                              display: 'flex',
                                              alignItems: 'center',
                                            }}
                                          >
                                            {dateHeaders.map((_, idx) => (
                                              <Box
                                                key={idx}
                                                sx={{
                                                  width: columnWidth,
                                                  height: '100%',
                                                  borderRight: '1px solid',
                                                  borderColor: 'divider',
                                                  bgcolor: isWeekend(dateHeaders[idx]) ? 'action.selected' : 'transparent',
                                                }}
                                              />
                                            ))}
                                            {taskBarPosition && !isMilestone && (
                                              <Tooltip title={`${taskName}${shareConfig?.show_progress && task.progress != null ? ` - ${task.progress}%` : ''}`}>
                                                <Box
                                                  sx={{
                                                    position: 'absolute',
                                                    left: taskBarPosition.left,
                                                    width: taskBarPosition.width,
                                                    height: UNIFIED_BAR_HEIGHT - 4,
                                                    borderRadius: '4px',
                                                    top: '50%',
                                                    transform: 'translateY(-50%)',
                                                    bgcolor: colorFamily.task,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    px: 1.5,
                                                    overflow: 'hidden',
                                                    zIndex: 2,
                                                  }}
                                                >
                                                  {shareConfig?.show_progress && task.progress != null && task.progress > 0 && (
                                                    <Box
                                                      sx={{
                                                        position: 'absolute',
                                                        left: 0,
                                                        top: 0,
                                                        bottom: 0,
                                                        width: `${task.progress}%`,
                                                        bgcolor: 'rgba(255,255,255,0.3)',
                                                        borderRadius: '4px 0 0 4px',
                                                      }}
                                                    />
                                                  )}
                                                  <Typography
                                                    variant="caption"
                                                    sx={{
                                                      color: colorFamily.taskText,
                                                      fontWeight: 500,
                                                      fontSize: '0.75rem',
                                                      whiteSpace: 'nowrap',
                                                      overflow: 'hidden',
                                                      textOverflow: 'ellipsis',
                                                      flex: 1,
                                                      position: 'relative',
                                                      zIndex: 1,
                                                    }}
                                                  >
                                                    {taskName}
                                                  </Typography>
                                                </Box>
                                              </Tooltip>
                                            )}
                                            {taskBarPosition && isMilestone && (
                                              <Tooltip title={`Milestone: ${taskName}`}>
                                                <Box
                                                  sx={{
                                                    position: 'absolute',
                                                    left: taskBarPosition.left,
                                                    top: '50%',
                                                    transform: 'translateY(-50%) rotate(45deg)',
                                                    width: 14,
                                                    height: 14,
                                                    bgcolor: theme.palette.warning.main,
                                                    border: `2px solid ${theme.palette.warning.dark}`,
                                                    zIndex: 2,
                                                  }}
                                                />
                                              </Tooltip>
                                            )}
                                          </Box>

                                          {shareConfig?.show_subtasks && (
                                            <Collapse in={isTaskExpanded}>
                                              {subTasks.map((subTask) => {
                                                const subTaskBarPosition = getBarPosition(subTask);
                                                const subTaskName = getItemName(subTask);

                                                return (
                                                  <Box
                                                    key={subTask.id}
                                                    sx={{
                                                      height: ROW_HEIGHTS.task - 4,
                                                      position: 'relative',
                                                      borderBottom: '1px solid',
                                                      borderColor: 'divider',
                                                      display: 'flex',
                                                      alignItems: 'center',
                                                    }}
                                                  >
                                                    {dateHeaders.map((_, idx) => (
                                                      <Box
                                                        key={idx}
                                                        sx={{
                                                          width: columnWidth,
                                                          height: '100%',
                                                          borderRight: '1px solid',
                                                          borderColor: 'divider',
                                                          bgcolor: isWeekend(dateHeaders[idx]) ? 'action.selected' : 'transparent',
                                                        }}
                                                      />
                                                    ))}
                                                    {subTaskBarPosition && (
                                                      <Tooltip title={`${subTaskName}${shareConfig?.show_progress && subTask.progress != null ? ` - ${subTask.progress}%` : ''}`}>
                                                        <Box
                                                          sx={{
                                                            position: 'absolute',
                                                            left: subTaskBarPosition.left,
                                                            width: subTaskBarPosition.width,
                                                            height: UNIFIED_BAR_HEIGHT - 8,
                                                            borderRadius: '3px',
                                                            top: '50%',
                                                            transform: 'translateY(-50%)',
                                                            bgcolor: `${colorFamily.task}99`,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            px: 1,
                                                            overflow: 'hidden',
                                                            zIndex: 2,
                                                          }}
                                                        >
                                                          <Typography
                                                            variant="caption"
                                                            sx={{
                                                              color: colorFamily.taskText,
                                                              fontWeight: 400,
                                                              fontSize: '0.7rem',
                                                              whiteSpace: 'nowrap',
                                                              overflow: 'hidden',
                                                              textOverflow: 'ellipsis',
                                                            }}
                                                          >
                                                            {subTaskName}
                                                          </Typography>
                                                        </Box>
                                                      </Tooltip>
                                                    )}
                                                  </Box>
                                                );
                                              })}
                                            </Collapse>
                                          )}
                                        </Box>
                                      );
                                    })}
                                  </Collapse>
                                </Box>
                              );
                            })}

                            {(() => {
                              const ungroupedTasks = (project.children || []).filter(c => (c.type === 'task' || c.type === 'milestone') && !workPackageGroups.some(g => g.children?.some(gc => gc.id === c.id)));
                              if (ungroupedTasks.length === 0) return null;

                              const isUngroupedExpanded = expandedGroups.has(`ungrouped-${project.id}`);

                              return (
                                <Box>
                                  <Box
                                    sx={{
                                      height: ROW_HEIGHTS.workPackage,
                                      position: 'relative',
                                      borderBottom: '1px solid',
                                      borderColor: 'divider',
                                      display: 'flex',
                                      alignItems: 'center',
                                    }}
                                  >
                                    {dateHeaders.map((_, idx) => (
                                      <Box
                                        key={idx}
                                        sx={{
                                          width: columnWidth,
                                          height: '100%',
                                          borderRight: '1px solid',
                                          borderColor: 'divider',
                                          bgcolor: isWeekend(dateHeaders[idx]) ? 'action.selected' : 'transparent',
                                        }}
                                      />
                                    ))}
                                  </Box>

                                  <Collapse in={isUngroupedExpanded}>
                                    {ungroupedTasks
                                      .filter(t => t.type !== 'milestone' || shareConfig?.show_milestones)
                                      .map((task) => {
                                      const taskBarPosition = getBarPosition(task);
                                      const taskName = getItemName(task);
                                      const isTaskExpanded = expandedTasks.has(task.id);
                                      const isMilestone = task.type === 'milestone';
                                      const subTasks = shareConfig?.show_subtasks ? (task.children || []).filter(st => st.type !== 'milestone' || shareConfig?.show_milestones) : [];

                                      return (
                                        <Box key={task.id}>
                                          <Box
                                            sx={{
                                              height: ROW_HEIGHTS.task,
                                              position: 'relative',
                                              borderBottom: '1px solid',
                                              borderColor: 'divider',
                                              display: 'flex',
                                              alignItems: 'center',
                                            }}
                                          >
                                            {dateHeaders.map((_, idx) => (
                                              <Box
                                                key={idx}
                                                sx={{
                                                  width: columnWidth,
                                                  height: '100%',
                                                  borderRight: '1px solid',
                                                  borderColor: 'divider',
                                                  bgcolor: isWeekend(dateHeaders[idx]) ? 'action.selected' : 'transparent',
                                                }}
                                              />
                                            ))}
                                            {taskBarPosition && !isMilestone && (
                                              <Tooltip title={`${taskName}${shareConfig?.show_progress && task.progress != null ? ` - ${task.progress}%` : ''}`}>
                                                <Box
                                                  sx={{
                                                    position: 'absolute',
                                                    left: taskBarPosition.left,
                                                    width: taskBarPosition.width,
                                                    height: UNIFIED_BAR_HEIGHT - 4,
                                                    borderRadius: '4px',
                                                    top: '50%',
                                                    transform: 'translateY(-50%)',
                                                    bgcolor: colorFamily.task,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    px: 1.5,
                                                    overflow: 'hidden',
                                                    zIndex: 2,
                                                  }}
                                                >
                                                  <Typography
                                                    variant="caption"
                                                    sx={{
                                                      color: colorFamily.taskText,
                                                      fontWeight: 500,
                                                      fontSize: '0.75rem',
                                                      whiteSpace: 'nowrap',
                                                      overflow: 'hidden',
                                                      textOverflow: 'ellipsis',
                                                      flex: 1,
                                                    }}
                                                  >
                                                    {taskName}
                                                  </Typography>
                                                </Box>
                                              </Tooltip>
                                            )}
                                            {taskBarPosition && isMilestone && (
                                              <Tooltip title={`Milestone: ${taskName}`}>
                                                <Box
                                                  sx={{
                                                    position: 'absolute',
                                                    left: taskBarPosition.left,
                                                    top: '50%',
                                                    transform: 'translateY(-50%) rotate(45deg)',
                                                    width: 14,
                                                    height: 14,
                                                    bgcolor: theme.palette.warning.main,
                                                    border: `2px solid ${theme.palette.warning.dark}`,
                                                    zIndex: 2,
                                                  }}
                                                />
                                              </Tooltip>
                                            )}
                                          </Box>

                                          {shareConfig?.show_subtasks && !isMilestone && (
                                            <Collapse in={isTaskExpanded}>
                                              {subTasks.map((subTask) => {
                                                const subTaskBarPosition = getBarPosition(subTask);
                                                const subTaskName = getItemName(subTask);

                                                return (
                                                  <Box
                                                    key={subTask.id}
                                                    sx={{
                                                      height: ROW_HEIGHTS.task - 4,
                                                      position: 'relative',
                                                      borderBottom: '1px solid',
                                                      borderColor: 'divider',
                                                      display: 'flex',
                                                      alignItems: 'center',
                                                    }}
                                                  >
                                                    {dateHeaders.map((_, idx) => (
                                                      <Box
                                                        key={idx}
                                                        sx={{
                                                          width: columnWidth,
                                                          height: '100%',
                                                          borderRight: '1px solid',
                                                          borderColor: 'divider',
                                                          bgcolor: isWeekend(dateHeaders[idx]) ? 'action.selected' : 'transparent',
                                                        }}
                                                      />
                                                    ))}
                                                    {subTaskBarPosition && (
                                                      <Tooltip title={subTaskName}>
                                                        <Box
                                                          sx={{
                                                            position: 'absolute',
                                                            left: subTaskBarPosition.left,
                                                            width: subTaskBarPosition.width,
                                                            height: UNIFIED_BAR_HEIGHT - 8,
                                                            borderRadius: '3px',
                                                            top: '50%',
                                                            transform: 'translateY(-50%)',
                                                            bgcolor: `${colorFamily.task}99`,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            px: 1,
                                                            overflow: 'hidden',
                                                            zIndex: 2,
                                                          }}
                                                        >
                                                          <Typography
                                                            variant="caption"
                                                            sx={{
                                                              color: colorFamily.taskText,
                                                              fontWeight: 400,
                                                              fontSize: '0.7rem',
                                                              whiteSpace: 'nowrap',
                                                              overflow: 'hidden',
                                                              textOverflow: 'ellipsis',
                                                            }}
                                                          >
                                                            {subTaskName}
                                                          </Typography>
                                                        </Box>
                                                      </Tooltip>
                                                    )}
                                                  </Box>
                                                );
                                              })}
                                            </Collapse>
                                          )}
                                        </Box>
                                      );
                                    })}
                                  </Collapse>
                                </Box>
                              );
                            })()}
                          </Collapse>
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
              </Box>
            </Box>
          </>
        )}
      </Box>
    </ClientPortalLayout>
  );
}

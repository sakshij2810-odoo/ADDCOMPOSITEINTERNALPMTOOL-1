import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  Box,
  Card,
  Typography,
  Stack,
  CircularProgress,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Avatar,
  Tooltip,
  Divider,
  MenuItem,
  Select,
  FormControl,
} from '@mui/material';
import {
  Timeline as GanttIcon,
  Refresh as RefreshIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material';
import {
  openProjectService,
  WorkPackage,
  Project,
  ProjectMember,
} from 'src/services/openProjectService';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import { getEmployeePhoto } from 'src/utils/get-employee-photo';
import { WorkPackageDialog } from '../dialogs/WorkPackageDialog';
import { Edit as EditIcon } from '@mui/icons-material';
import { Drawer } from '@mui/material';
import { WorkPackageDetailsContent } from '../../components/WorkPackageDetailsContent';
import { WorkPackageDrawer } from '../drawer/WorkPackageDrawer';

interface GanttTabProps {
  project?: Project;
  isGlobalView?: boolean;
}

type TimePeriod = 'today' | 'week' | 'month' | 'quarter' | 'year';

interface DateRange {
  start: Date;
  end: Date;
  label: string;
}

/**
 * Parse date string ONLY using the calendar date, ignoring timezone
 * CRITICAL: Dates are stored as YYYY-MM-DD in database - display them exactly as-is
 */
const parseLocalDate = (dateStr: string | Date): Date => {
  if (dateStr instanceof Date) return new Date(dateStr);
  
  let date: Date;
  
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    // ISO format: 2025-11-27T00:00:00.000Z or 2025-11-27
    // Extract ONLY the date part (YYYY-MM-DD), ignore time and Z
    const dateOnly = dateStr.split('T')[0]; // "2025-11-27"
    const [year, month, day] = dateOnly.split('-').map(Number); // [2025, 11, 27]
    
    // Create as LOCAL date representing the same calendar date
    // This ensures 2025-11-27 always displays as 2025-11-27 in Gantt
    date = new Date(year, month - 1, day, 12, 0, 0, 0); // noon local time avoids DST issues
    
    console.log(`📅 [GANTT] Parsed: ${dateStr} → Local date: ${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  } else if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(dateStr)) {
    // MM/DD/YYYY format
    const parts = dateStr.split('/');
    const month = parseInt(parts[0], 10);
    const day = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    date = new Date(year, month - 1, day, 12, 0, 0, 0); // noon local time
  } else {
    // Fallback to native parsing
    date = new Date(dateStr);
  }
  
  // Ensure valid date
  if (isNaN(date.getTime())) {
    console.warn(`❌ Failed to parse date: ${dateStr}`);
    return new Date();
  }
  
  return date;
};

export const GanttTab: React.FC<GanttTabProps> = ({ project, isGlobalView = false }) => {
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedWP, setSelectedWP] = useState<WorkPackage | null>(null);
  const [selectedWorkPackage, setSelectedWorkPackage] = useState<WorkPackage | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);

  const [timePeriod, setTimePeriod] = useState<TimePeriod>('week');
  const [dateRange, setDateRange] = useState<DateRange>({
    start: new Date(),
    end: new Date(),
    label: 'This Week',
  });
  const [memberHeights, setMemberHeights] = useState<{ [key: string]: number }>({});
  const memberHeightRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  const { state, onPageChange } = useTableV2State({
    filtersInitialState: {},
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 100,
      apiFetchRowCount: 101,
      extraFetchFactor: 1,
    },
  });

  const { pagination } = state;

  // Calculate date range based on time period
  const calculateDateRange = (period: TimePeriod, baseDate?: Date): DateRange => {
    const today = baseDate ? new Date(baseDate) : new Date();
    today.setHours(12, 0, 0, 0); // CRITICAL: Use NOON to match parseLocalDate behavior
    let start = new Date(today);
    let end = new Date(today);
    let label = 'Today';

    switch (period) {
      case 'today': {
        start = new Date(today);
        end = new Date(today);
        end.setDate(end.getDate() + 1);
        label = `Today (${today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
        break;
      }
      case 'week': {
        // Monday to Sunday of current week
        const day = today.getDay();
        const diff = today.getDate() - day + (day === 0 ? -6 : 1);
        start = new Date(today.setDate(diff));
        start.setHours(12, 0, 0, 0); // Ensure noon time
        end = new Date(start);
        end.setDate(end.getDate() + 7);
        label = `This Week (${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}-${new Date(end.getTime() - 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
        break;
      }
      case 'month': {
        start = new Date(today.getFullYear(), today.getMonth(), 1, 12, 0, 0, 0);
        end = new Date(today.getFullYear(), today.getMonth() + 1, 1, 12, 0, 0, 0);
        label = `${start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
        break;
      }
      case 'quarter': {
        const quarter = Math.floor(today.getMonth() / 3);
        start = new Date(today.getFullYear(), quarter * 3, 1, 12, 0, 0, 0);
        end = new Date(today.getFullYear(), (quarter + 1) * 3, 1, 12, 0, 0, 0);
        const monthNames = [
          'Jan',
          'Feb',
          'Mar',
          'Apr',
          'May',
          'Jun',
          'Jul',
          'Aug',
          'Sep',
          'Oct',
          'Nov',
          'Dec',
        ];
        const startMonth = monthNames[start.getMonth()];
        const endMonth = monthNames[new Date(end.getTime() - 86400000).getMonth()];
        label = `Q${quarter + 1} 2025 (${startMonth}-${endMonth})`;
        break;
      }
      case 'year': {
        start = new Date(today.getFullYear(), 0, 1, 12, 0, 0, 0);
        end = new Date(today.getFullYear() + 1, 0, 1, 12, 0, 0, 0);
        label = `${today.getFullYear()}`;
        break;
      }
    }

    return { start: new Date(start), end: new Date(end), label };
  };

  // Update date range when time period changes
  useEffect(() => {
    setDateRange(calculateDateRange(timePeriod));
  }, [timePeriod]);

  // Fetch project members and work packages
  useEffect(() => {
    const fetchGanttData = async () => {
      setLoading(true);
      setError(null);
      try {
        let membersData: ProjectMember[] = [];
        let wpData: WorkPackage[] = [];

        if (!isGlobalView && project?.project_uuid) {
          // Fetch project members for per-project view
          const membersResponse = await openProjectService.getProjectMembers(project.project_uuid);
          if (membersResponse?.success) {
            membersData = membersResponse.data || [];
          }

          // Fetch work packages for this project
          const wpResponse = await openProjectService.getWorkPackages(project.project_uuid, {
            limit: pagination.rowsInPerPage,
            offset: pagination.pageNumber * pagination.rowsInPerPage - pagination.rowsInPerPage,
          });
          if (wpResponse?.success) {
            wpData = wpResponse.data || [];
          }
        } else if (isGlobalView) {
          // For global view, fetch all work packages
          const wpResponse = await openProjectService.getAllWorkPackages({
            limit: pagination.rowsInPerPage,
            offset: pagination.pageNumber * pagination.rowsInPerPage - pagination.rowsInPerPage,
          });
          if (wpResponse?.success) {
            wpData = wpResponse.data || [];
            // Extract unique members from work packages
            const uniqueMembers = new Map<string, ProjectMember>();
            wpData.forEach((wp) => {
              if (wp.assigned_to_uuid) {
                uniqueMembers.set(wp.assigned_to_uuid, {
                  id: 0,
                  project_id: wp.project_id || 0,
                  user_uuid: wp.assigned_to_uuid,
                  full_name: wp.assigned_to_name,
                  photo: wp.assigned_to_photo,
                });
              }
            });
            membersData = Array.from(uniqueMembers.values());
          }
        }

        setMembers(membersData);
        
        // DEBUG: Log all work package dates from API
        console.log('🔍 [GANTT] All work packages from API:');
        wpData.forEach((wp) => {
          console.log(`  - ${wp.subject} (ID: ${wp.id}):`, {
            start_date: wp.start_date,
            due_date: wp.due_date,
            assigned_to: wp.assigned_to_name
          });
        });
        
        setWorkPackages(wpData);
      } catch (err) {
        console.error('❌ [GANTT] Error fetching data:', err);
        setError('Failed to load Gantt chart data');
      } finally {
        setLoading(false);
      }
    };

    if (isGlobalView || project?.project_uuid) {
      fetchGanttData();
    }
  }, [isGlobalView, project?.project_uuid, pagination]);

  // Measure member section heights using ResizeObserver
  useEffect(() => {
    const updateHeights = () => {
      const heights: { [key: string]: number } = {};
      let measured = 0;

      // Measure assigned members
      members.forEach((member) => {
        const ref = memberHeightRefs.current[member.user_uuid];
        if (ref) {
          const height = ref.offsetHeight;
          if (height > 0) {
            heights[member.user_uuid] = height;
            measured++;
          }
        }
      });

      // Measure unassigned section if it exists
      const unassignedRef = memberHeightRefs.current['unassigned'];
      if (unassignedRef) {
        const height = unassignedRef.offsetHeight;
        if (height > 0) {
          heights['unassigned'] = height;
          measured++;
        }
      }

      if (measured > 0) {
        console.log('📏 [GANTT] Measured member heights:', heights);
        setMemberHeights(heights);
      }
    };

    // Create ResizeObserver to watch for size changes
    const resizeObserver = new ResizeObserver(() => {
      updateHeights();
    });

    // Observe all member refs
    members.forEach((member) => {
      const ref = memberHeightRefs.current[member.user_uuid];
      if (ref) {
        resizeObserver.observe(ref);
      }
    });

    // Observe unassigned ref if it exists
    const unassignedRef = memberHeightRefs.current['unassigned'];
    if (unassignedRef) {
      resizeObserver.observe(unassignedRef);
    }

    // Initial measurement with longer delay to ensure layout is complete
    const timer1 = setTimeout(updateHeights, 50);
    const timer2 = setTimeout(updateHeights, 300);
    const timer3 = setTimeout(updateHeights, 600);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      resizeObserver.disconnect();
    };
  }, [members]);

  // Generate date headers based on time period
  const dateHeaders = useMemo(() => {
    const headers: Date[] = [];
    const current = new Date(dateRange.start);

    if (timePeriod === 'today') {
      // Show 24 hourly columns (0-23)
      for (let i = 0; i < 24; i++) {
        headers.push(new Date(current));
        current.setHours(current.getHours() + 1);
      }
    } else if (timePeriod === 'week') {
      // Show 7 days
      for (let i = 0; i < 7; i++) {
        headers.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }
    } else if (timePeriod === 'month') {
      // Show all days in month
      while (current.getMonth() === dateRange.start.getMonth()) {
        headers.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }
    } else if (timePeriod === 'quarter') {
      // Show all days in quarter
      while (current < dateRange.end) {
        headers.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }
    } else if (timePeriod === 'year') {
      // Show all months in year
      for (let i = 0; i < 12; i++) {
        headers.push(new Date(current));
        current.setMonth(current.getMonth() + 1);
      }
    }

    return headers;
  }, [dateRange, timePeriod]);

  // Get tasks assigned to a specific member
  const getTasksForMember = (memberUuid: string): WorkPackage[] => {
    return workPackages.filter((wp) => {
      if (wp.assigned_to_uuid !== memberUuid) return false;
      if (!wp.start_date || !wp.due_date) return false;
      const wpStart = parseLocalDate(wp.start_date);
      const wpEnd = parseLocalDate(wp.due_date);
      // Show task if it overlaps with date range
      return wpStart <= dateRange.end && wpEnd >= dateRange.start;
    });
  };

  // Calculate bar position and width
  const getBarPosition = (wp: WorkPackage) => {
    if (!wp.start_date || !wp.due_date) return null;

    // Parse dates using consistent local date parsing (fixes timezone issues)
    const wpStart = parseLocalDate(wp.start_date);
    const wpEnd = parseLocalDate(wp.due_date);
    
    console.log(`📅 [GANTT] WP ${wp.id}:`, { 
      input_start: wp.start_date, 
      parsed_start: `${wpStart.getFullYear()}-${String(wpStart.getMonth() + 1).padStart(2, '0')}-${String(wpStart.getDate()).padStart(2, '0')}`,
      input_end: wp.due_date, 
      parsed_end: `${wpEnd.getFullYear()}-${String(wpEnd.getMonth() + 1).padStart(2, '0')}-${String(wpEnd.getDate()).padStart(2, '0')}`,
      range_start: `${dateRange.start.getFullYear()}-${String(dateRange.start.getMonth() + 1).padStart(2, '0')}-${String(dateRange.start.getDate()).padStart(2, '0')}`,
      range_end: `${dateRange.end.getFullYear()}-${String(dateRange.end.getMonth() + 1).padStart(2, '0')}-${String(dateRange.end.getDate()).padStart(2, '0')}`
    });
    
    // Ensure dates are valid
    if (isNaN(wpStart.getTime()) || isNaN(wpEnd.getTime())) {
      console.warn(`❌ Invalid dates for WP ${wp.id}:`, { start: wp.start_date, end: wp.due_date });
      return null;
    }

    // Check if work package overlaps with date range (not just within)
    if (wpEnd < dateRange.start || wpStart > dateRange.end) {
      return null;
    }

    let cellWidth = 0;
    let startOffset = 0;
    let duration = 0;

    if (timePeriod === 'today') {
      cellWidth = 20; // 20px per hour
      const unitMs = 60 * 60 * 1000;
      startOffset = Math.max(0, (wpStart.getTime() - dateRange.start.getTime()) / unitMs);
      duration = Math.max(0.1, (wpEnd.getTime() - wpStart.getTime()) / unitMs);
    } else if (timePeriod === 'week') {
      cellWidth = 90; // 90px per day
      const unitMs = 24 * 60 * 60 * 1000;
      startOffset = Math.max(0, (wpStart.getTime() - dateRange.start.getTime()) / unitMs);
      duration = Math.max(0.1, (wpEnd.getTime() - wpStart.getTime()) / unitMs);
    } else if (timePeriod === 'month') {
      cellWidth = 40; // 40px per day
      const unitMs = 24 * 60 * 60 * 1000;
      startOffset = Math.max(0, (wpStart.getTime() - dateRange.start.getTime()) / unitMs);
      duration = Math.max(0.1, (wpEnd.getTime() - wpStart.getTime()) / unitMs);
    } else if (timePeriod === 'quarter') {
      cellWidth = 8; // 8px per day
      const unitMs = 24 * 60 * 60 * 1000;
      startOffset = Math.max(0, (wpStart.getTime() - dateRange.start.getTime()) / unitMs);
      duration = Math.max(0.1, (wpEnd.getTime() - wpStart.getTime()) / unitMs);
      
      // DEBUG LOGGING FOR QUARTER VIEW
      console.log(`📊 [GANTT QUARTER] WP ${wp.id} (${wp.subject}):`, {
        wpStart_str: wp.start_date,
        wpStart_parsed: `${wpStart.getFullYear()}-${String(wpStart.getMonth() + 1).padStart(2, '0')}-${String(wpStart.getDate()).padStart(2, '0')} ${wpStart.getHours()}:00`,
        wpEnd_str: wp.due_date,
        wpEnd_parsed: `${wpEnd.getFullYear()}-${String(wpEnd.getMonth() + 1).padStart(2, '0')}-${String(wpEnd.getDate()).padStart(2, '0')} ${wpEnd.getHours()}:00`,
        rangeStart: `${dateRange.start.getFullYear()}-${String(dateRange.start.getMonth() + 1).padStart(2, '0')}-${String(dateRange.start.getDate()).padStart(2, '0')} ${dateRange.start.getHours()}:00`,
        rangeEnd: `${dateRange.end.getFullYear()}-${String(dateRange.end.getMonth() + 1).padStart(2, '0')}-${String(dateRange.end.getDate()).padStart(2, '0')} ${dateRange.end.getHours()}:00`,
        timeMs: {
          wpStart: wpStart.getTime(),
          wpEnd: wpEnd.getTime(),
          rangeStart: dateRange.start.getTime(),
          timeDiff: wpStart.getTime() - dateRange.start.getTime()
        },
        startOffset: startOffset.toFixed(2),
        duration: duration.toFixed(2),
        leftPx: `${startOffset * cellWidth}px`,
        widthPx: `${Math.max(20, duration * cellWidth)}px`
      });
    } else if (timePeriod === 'year') {
      // Year view: use actual calendar month positions instead of 30-day average
      cellWidth = 60; // 60px per month
      
      // Calculate actual month offset
      const startMonthIndex = wpStart.getMonth(); // 0-11
      const startYear = wpStart.getFullYear();
      const rangeStartYear = dateRange.start.getFullYear();
      const rangeStartMonth = dateRange.start.getMonth(); // Should be 0 for Jan
      
      // IMPORTANT: Count months from the range start month (not year start!)
      const monthsFromStart = (startYear - rangeStartYear) * 12 + (startMonthIndex - rangeStartMonth);
      
      // Add fractional days within the start month
      const daysInMonth = new Date(wpStart.getFullYear(), wpStart.getMonth() + 1, 0).getDate();
      const dayFraction = (wpStart.getDate() - 1) / daysInMonth;
      
      startOffset = Math.max(0, monthsFromStart + dayFraction);
      
      // Duration: calculate end month offset similarly
      const endMonthIndex = wpEnd.getMonth();
      const endYear = wpEnd.getFullYear();
      const monthsToEnd = (endYear - rangeStartYear) * 12 + (endMonthIndex - rangeStartMonth);
      const daysInEndMonth = new Date(wpEnd.getFullYear(), wpEnd.getMonth() + 1, 0).getDate();
      const endDayFraction = wpEnd.getDate() / daysInEndMonth;
      const endOffset = monthsToEnd + endDayFraction;
      
      duration = Math.max(0.2, endOffset - startOffset);
      
      console.log(`📊 [GANTT YEAR VIEW] WP ${wp.id}:`, {
        wpStart: wpStart.toISOString().split('T')[0],
        wpEnd: wpEnd.toISOString().split('T')[0],
        rangeStart: dateRange.start.toISOString().split('T')[0],
        rangeEnd: dateRange.end.toISOString().split('T')[0],
        startYear,
        startMonthIndex,
        rangeStartYear,
        rangeStartMonth,
        monthsFromStart,
        dayFraction,
        startOffset: startOffset.toFixed(2),
        endMonthIndex,
        monthsToEnd,
        endDayFraction,
        endOffset: endOffset.toFixed(2),
        duration: duration.toFixed(2),
        leftPx: `${startOffset * cellWidth}px`,
        widthPx: `${Math.max(20, duration * cellWidth)}px`
      });
    }

    return {
      left: `${startOffset * cellWidth}px`,
      width: `${Math.max(20, duration * cellWidth)}px`,
    };
  };

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'Immediate':
        return '#FF5252';
      case 'High':
        return '#FF9800';
      case 'Low':
        return '#4CAF50';
      default:
        return '#2196F3';
    }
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
    if (timePeriod === 'today') {
      return start.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
    } else if (timePeriod === 'week') {
      // Get week number (W##)
      const date = new Date(start);
      const firstDay = new Date(date.getFullYear(), 0, 1);
      const pastDaysOfYear = (date.getTime() - firstDay.getTime()) / 86400000;
      const weekNum = Math.ceil((pastDaysOfYear + firstDay.getDay() + 1) / 7);
      return `W${weekNum} ${start.getFullYear()}`;
    } else if (timePeriod === 'month') {
      return start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    } else if (timePeriod === 'quarter') {
      return `${start.getFullYear()}`;
    } else if (timePeriod === 'year') {
      return `${start.getFullYear()}`;
    }
    return '';
  };

  // Calculate responsive column width based on time period
  const getColumnWidth = (): number => {
    // Week and Year have fewer columns, so use wider columns to fill screen
    if (timePeriod === 'week') return 140; // 7 columns * 140px = 980px
    if (timePeriod === 'year') return 100; // 12 columns * 100px = 1200px
    // Today and Quarter - make spacious like Month/Year
    if (timePeriod === 'today') return 50; // 24 columns * 50px = 1200px, scrollable but spacious
    if (timePeriod === 'quarter') return 35; // ~90 columns * 35px = 3150px, very spacious for readability
    // Month default
    return 50; // 28-31 columns
  };

  // Calculate minimum width for timeline container
  const getTimelineMinWidth = (): string => {
    if (timePeriod === 'week') return '100%'; // Take full available width
    if (timePeriod === 'year') return '100%'; // Take full available width
    if (timePeriod === 'today') return '500px'; // Scrollable
    if (timePeriod === 'quarter') return 'auto'; // Auto based on columns
    return 'auto';
  };

  const isToday = (date: Date): boolean => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const getInitials = (name: string): string => {
    if (!name) return '?';
    const parts = name.split(' ');
    return parts
      .map((p) => p[0].toUpperCase())
      .join('')
      .slice(0, 2);
  };

  if (!isGlobalView && !project) {
    return null;
  }

  return (
    <Box sx={{ p: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card sx={{ p: 3 }}>
        <Stack spacing={2}>
          {/* Controls */}
          <Stack direction="row" spacing={2} alignItems="center" sx={{ flexWrap: 'wrap' }}>
            {/* Time Period Selector */}
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <Select
                value={timePeriod}
                onChange={(e) => setTimePeriod(e.target.value as TimePeriod)}
                sx={{
                  backgroundColor: 'white',
                  border: '1px solid #ddd',
                  '&:hover': { backgroundColor: '#f9f9f9' },
                }}
              >
                <MenuItem value="today">Today</MenuItem>
                <MenuItem value="week">This Week</MenuItem>
                <MenuItem value="month">This Month</MenuItem>
                <MenuItem value="quarter">This Quarter</MenuItem>
                <MenuItem value="year">This Year</MenuItem>
              </Select>
            </FormControl>

            <Box sx={{ flex: 1 }} />

            {/* Navigation buttons */}
            <Button
              size="small"
              startIcon={<ChevronLeftIcon />}
              onClick={() => {
                const newDate = new Date(dateRange.start);
                if (timePeriod === 'today') newDate.setDate(newDate.getDate() - 1);
                else if (timePeriod === 'week') newDate.setDate(newDate.getDate() - 7);
                else if (timePeriod === 'month') newDate.setMonth(newDate.getMonth() - 1);
                else if (timePeriod === 'quarter') newDate.setMonth(newDate.getMonth() - 3);
                else if (timePeriod === 'year') newDate.setFullYear(newDate.getFullYear() - 1);
                setDateRange(calculateDateRange(timePeriod, newDate));
              }}
            >
              Prev
            </Button>

            <Button size="small" onClick={() => {
              const today = new Date();
              setDateRange(calculateDateRange(timePeriod, today));
            }}>
              Today
            </Button>

            <Button
              size="small"
              endIcon={<ChevronRightIcon />}
              onClick={() => {
                const newDate = new Date(dateRange.start);
                if (timePeriod === 'today') newDate.setDate(newDate.getDate() + 1);
                else if (timePeriod === 'week') newDate.setDate(newDate.getDate() + 7);
                else if (timePeriod === 'month') newDate.setMonth(newDate.getMonth() + 1);
                else if (timePeriod === 'quarter') newDate.setMonth(newDate.getMonth() + 3);
                else if (timePeriod === 'year') newDate.setFullYear(newDate.getFullYear() + 1);
                setDateRange(calculateDateRange(timePeriod, newDate));
              }}
            >
              Next
            </Button>

            <Button size="small" startIcon={<RefreshIcon />} onClick={() => {
              onPageChange(1);
            }}>
              Refresh
            </Button>
          </Stack>

          {/* Gantt Chart */}
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : members.length > 0 &&
            workPackages.filter((wp) => wp.start_date || wp.due_date).length > 0 ? (
            <Box
              sx={{
                display: 'flex',
                gap: 0,
                bgcolor: 'white',
                borderRadius: 1,
                minHeight: 400,
                overflow: 'hidden',
              }}
            >
              {/* Left panel - Member cards (NO scrolling, aligned with right side) */}
              <Box
                sx={{
                  width: 280,
                  flexShrink: 0,
                  pr: 0,
                  borderRight: '2px solid #e0e0e0',
                  overflowY: 'hidden',
                  overflowX: 'hidden',
                  zIndex: 5,
                  bgcolor: 'white',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{ fontWeight: 600, mb: 3, mt: 4, px: 2, color: '#666' }}
                >
                  Team Members
                </Typography>
                <Stack spacing={0} sx={{ flex: 1 }}>
                  {members.map((member) => {
                    const memberTasks = getTasksForMember(member.user_uuid);
                    const taskCount = memberTasks.length;

                    return (
                      <Box
                        key={member.user_uuid}
                        sx={{
                          px: 2,
                          py: 1.5,
                          bgcolor: 'white',
                          borderRadius: 0,
                          border: 'none',
                          borderTop: '1px solid #eee',
                          borderBottom: '1px solid #eee',
                          '&:hover': { bgcolor: '#fafafa' },
                          transition: 'all 0.2s',
                          height: memberHeights[member.user_uuid]
                            ? `${memberHeights[member.user_uuid]}px`
                            : 'auto',
                          minHeight: 120,
                          boxSizing: 'border-box',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'flex-start',
                          mt: 1,
                        }}
                      >
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          {/* Avatar */}
                          <Tooltip title={member.full_name || 'Unknown'}>
                            <Avatar
                              src={getEmployeePhoto(member.photo || member.full_name)}
                              alt={member.full_name}
                              sx={{
                                width: 48,
                                height: 48,
                                flexShrink: 0,
                                bgcolor: 'primary.main',
                                fontSize: '0.9rem',
                                fontWeight: 600,
                              }}
                            >
                              {getInitials(member.full_name || '')}
                            </Avatar>
                          </Tooltip>

                          {/* Member info */}
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {member.full_name || 'Unassigned'}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                color: 'text.secondary',
                                display: 'block',
                              }}
                            >
                              {taskCount} task{taskCount !== 1 ? 's' : ''}
                            </Typography>
                            {member.job_title && (
                              <Typography
                                variant="caption"
                                sx={{
                                  color: 'text.secondary',
                                  display: 'block',
                                  fontSize: '0.7rem',
                                }}
                              >
                                {member.job_title}
                              </Typography>
                            )}
                          </Box>
                        </Stack>
                      </Box>
                    );
                  })}

                  {/* Unassigned tasks */}
                  {workPackages.filter(
                    (wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date)
                  ).length > 0 && (
                    <Box
                      sx={{
                        px: 2,
                        py: 1.5,
                        bgcolor: '#f9f9f9',
                        borderRadius: 0,
                        border: 'none',
                        borderBottom: '1px solid #eee',
                        height: memberHeights['unassigned']
                          ? `${memberHeights['unassigned']}px`
                          : 'auto',
                        minHeight: 120,
                        boxSizing: 'border-box',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-start',
                      }}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar
                          sx={{
                            width: 48,
                            height: 48,
                            flexShrink: 0,
                            bgcolor: '#ccc',
                            fontSize: '0.9rem',
                            fontWeight: 600,
                          }}
                        >
                          ?
                        </Avatar>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            Unassigned
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{
                              color: 'text.secondary',
                              display: 'block',
                            }}
                          >
                            {
                              workPackages.filter(
                                (wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date)
                              ).length
                            }{' '}
                            task
                            {workPackages.filter(
                              (wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date)
                            ).length !== 1
                              ? 's'
                              : ''}
                          </Typography>
                        </Box>
                      </Stack>
                    </Box>
                  )}
                </Stack>
              </Box>

              {/* Right panel - Timeline (scrollable) */}
              <Box
                sx={{
                  flex: 1,
                  position: 'relative',
                  overflowX: 'auto',
                  overflowY: 'hidden',
                }}
              >
                {/* Inner timeline container with responsive width */}
                <Box
                  sx={{
                    minWidth: getTimelineMinWidth(),
                    width: '100%',
                    position: 'relative',
                  }}
                >
                  {/* Period header label */}
                  <Box
                    sx={{
                      display: 'flex',
                      mb: 0,
                      position: 'sticky',
                      top: 0,
                      zIndex: 11,
                      backgroundColor: 'white',
                      borderBottom: '1px solid #ddd',
                    }}
                  >
                    <Box
                      sx={{
                        px: 1,
                        py: 1.5,
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        color: '#333',
                        textAlign: 'center',
                        borderBottom: '2px solid #ff9800',
                      }}
                    >
                      {getPeriodHeaderLabel()}
                    </Box>
                  </Box>

                  {/* Date header */}
                  <Box
                    sx={{
                      display: 'flex',
                      mb: 2,
                      position: 'sticky',
                      top: 42,
                      zIndex: 10,
                      backgroundColor: 'white',
                    }}
                  >
                    {dateHeaders.map((date, idx) => {
                      const cellWidth = getColumnWidth();

                      return (
                        <Box
                          key={idx}
                          sx={{
                            width: `${cellWidth}px`,
                            minWidth: `${cellWidth}px`,
                            px: 0.5,
                            py: 1,
                            borderRight: '1px solid #ddd',
                            textAlign: 'center',
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            bgcolor: isToday(date) ? '#fff3e0' : 'white',
                            borderTop: isToday(date) ? '3px solid #ff9800' : 'none',
                          }}
                        >
                          {formatHeaderDate(date)}
                        </Box>
                      );
                    })}
                  </Box>

                  {/* Grid with members and tasks */}
                  <Stack spacing={1}>
                    {members.map((member) => {
                      const memberTasks = getTasksForMember(member.user_uuid);

                      return (
                        <Box
                          key={member.user_uuid}
                          ref={(ref) => {
                            if (ref) {
                              memberHeightRefs.current[member.user_uuid] = ref;
                            }
                          }}
                          sx={{
                            pb: 1,
                            minHeight: 120,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            borderBottom: '1px solid #eee',
                          }}
                        >
                          {/* Member row header */}
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              height: 40,
                              mb: 1,
                              fontWeight: 500,
                              fontSize: '0.9rem',
                              color: '#666',
                            }}
                          >
                            {member.full_name || 'Unassigned'}
                          </Box>

                          {/* Tasks for this member */}
                          <Stack spacing={0.5}>
                            {memberTasks.length > 0 ? (
                              memberTasks.map((wp) => {
                                const barPos = getBarPosition(wp);
                                const cellWidth = getColumnWidth();

                                return (
                                  <Box
                                    key={wp.wp_uuid}
                                    sx={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      height: 36,
                                      position: 'relative',
                                      borderBottom: '1px solid #f0f0f0',
                                    }}
                                  >
                                    {/* Grid background */}
                                    <Box
                                      sx={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        right: 0,
                                        bottom: 0,
                                        display: 'flex',
                                        zIndex: 0,
                                      }}
                                    >
                                      {dateHeaders.map((date, idx) => (
                                        <Box
                                          key={idx}
                                          sx={{
                                            width: `${cellWidth}px`,
                                            minWidth: `${cellWidth}px`,
                                            borderRight: '1px solid #f0f0f0',
                                            bgcolor: isToday(date)
                                              ? 'rgba(255, 152, 0, 0.05)'
                                              : 'transparent',
                                          }}
                                        />
                                      ))}
                                    </Box>

                                    {/* Task bar */}
                                    {barPos && (
                                      <Tooltip title={`${wp.subject} - ${wp.done_ratio || 0}%`}>
                                        <Box
                                          onClick={() => {
                                            setSelectedWP(wp);
                                            setDetailsDrawerOpen(true);
                                          }}
                                          sx={{
                                            position: 'absolute',
                                            left: barPos.left,
                                            width: barPos.width,
                                            height: 28,
                                            bgcolor: getPriorityColor(wp.priority_name || 'Normal'),
                                            borderRadius: '4px',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            px: 1,
                                            color: 'white',
                                            fontSize: '0.7rem',
                                            fontWeight: 600,
                                            zIndex: 5,
                                            overflow: 'hidden',
                                            transition: 'all 0.2s',
                                            '&:hover': {
                                              boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
                                              transform: 'translateY(-2px)',
                                            },
                                            backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.1) ${wp.done_ratio || 0}%, transparent ${wp.done_ratio || 0}%, transparent 100%)`,
                                          }}
                                        >
                                          <Typography
                                            variant="caption"
                                            sx={{
                                              whiteSpace: 'nowrap',
                                              overflow: 'hidden',
                                              textOverflow: 'ellipsis',
                                              flex: 1,
                                            }}
                                          >
                                            {wp.subject}
                                          </Typography>
                                        </Box>
                                      </Tooltip>
                                    )}
                                  </Box>
                                );
                              })
                            ) : (
                              <Typography
                                variant="caption"
                                sx={{
                                  color: 'text.secondary',
                                  fontStyle: 'italic',
                                  py: 1,
                                }}
                              >
                                No tasks assigned
                              </Typography>
                            )}
                          </Stack>
                        </Box>
                      );
                    })}

                    {/* Unassigned tasks */}
                    {workPackages.filter(
                      (wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date)
                    ).length > 0 && (
                      <Box
                        ref={(ref) => {
                          if (ref) {
                            memberHeightRefs.current['unassigned'] = ref;
                          }
                        }}
                        sx={{
                          pb: 1,
                          minHeight: 120,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          borderBottom: '1px solid #eee',
                        }}
                      >
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            height: 40,
                            mb: 1,
                            fontWeight: 500,
                            fontSize: '0.9rem',
                            color: '#999',
                          }}
                        >
                          Unassigned
                        </Box>

                        <Stack spacing={0.5}>
                          {workPackages
                            .filter((wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date))
                            .map((wp) => {
                              const barPos = getBarPosition(wp);
                              const cellWidth = getColumnWidth();

                              return (
                                <Box
                                  key={wp.wp_uuid}
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    height: 36,
                                    position: 'relative',
                                    borderBottom: '1px solid #f0f0f0',
                                  }}
                                >
                                  {/* Grid background */}
                                  <Box
                                    sx={{
                                      position: 'absolute',
                                      top: 0,
                                      left: 0,
                                      right: 0,
                                      bottom: 0,
                                      display: 'flex',
                                      zIndex: 0,
                                    }}
                                  >
                                    {dateHeaders.map((date, idx) => (
                                      <Box
                                        key={idx}
                                        sx={{
                                          width: `${cellWidth}px`,
                                          minWidth: `${cellWidth}px`,
                                          borderRight: '1px solid #f0f0f0',
                                          bgcolor: isToday(date)
                                            ? 'rgba(255, 152, 0, 0.05)'
                                            : 'transparent',
                                        }}
                                      />
                                    ))}
                                  </Box>

                                  {/* Task bar */}
                                  {barPos && (
                                    <Tooltip title={`${wp.subject} - ${wp.done_ratio || 0}%`}>
                                      <Box
                                        onClick={() => {
                                          setSelectedWP(wp);
                                          setDetailsDrawerOpen(true);
                                        }}
                                        sx={{
                                          position: 'absolute',
                                          left: barPos.left,
                                          width: barPos.width,
                                          height: 28,
                                          bgcolor: getPriorityColor(wp.priority_name || 'Normal'),
                                          borderRadius: '4px',
                                          cursor: 'pointer',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'space-between',
                                          px: 1,
                                          color: 'white',
                                          fontSize: '0.7rem',
                                          fontWeight: 600,
                                          zIndex: 5,
                                          overflow: 'hidden',
                                          transition: 'all 0.2s',
                                          '&:hover': {
                                            boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
                                            transform: 'translateY(-2px)',
                                          },
                                          backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.1) ${wp.done_ratio || 0}%, transparent ${wp.done_ratio || 0}%, transparent 100%)`,
                                        }}
                                      >
                                        <Typography
                                          variant="caption"
                                          sx={{
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            flex: 1,
                                          }}
                                        >
                                          {wp.subject}
                                        </Typography>
                                      </Box>
                                    </Tooltip>
                                  )}
                                </Box>
                              );
                            })}
                        </Stack>
                      </Box>
                    )}
                  </Stack>
                </Box>
              </Box>
            </Box>
          ) : (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="body2" color="text.secondary">
                {members.length === 0
                  ? 'No team members found in this project.'
                  : 'No work packages with dates found. Add start or due dates to tasks to see them on the Gantt chart.'}
              </Typography>
            </Box>
          )}
        </Stack>
      </Card>

      {/* Work Package Edit Dialog */}
      {dialogOpen && selectedWorkPackage && (project || selectedWorkPackage.project_uuid) && (
        <WorkPackageDialog
          open={dialogOpen}
          workPackage={selectedWorkPackage}
          project={project || { project_uuid: selectedWorkPackage.project_uuid } as any}
          onClose={() => {
            setDialogOpen(false);
            fetchGanttData();
          }}
        />
      )}

      {/* Work Package Details Drawer */}
      <WorkPackageDrawer
        open={detailsDrawerOpen}
        onClose={() => setDetailsDrawerOpen(false)}
        workPackage={selectedWP}
        projectId={isGlobalView ? selectedWP?.project_uuid || '' : project?.project_uuid || ''}
        onDelete={() => {
          fetchGanttData();
        }}
        onRefresh={() => {
          fetchGanttData();
        }}
        onEdit={() => {
          if (selectedWP) {
            setSelectedWorkPackage(selectedWP);
            setDialogOpen(true);
          }
        }}
      />
    </Box>
  );
};

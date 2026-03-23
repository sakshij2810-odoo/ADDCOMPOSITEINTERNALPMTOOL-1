import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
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
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  InputAdornment,
  ToggleButton,
  ToggleButtonGroup,
  Grid,
} from '@mui/material';
import { Search as SearchIcon, Close as CloseIcon } from '@mui/icons-material';
import {
  Timeline as GanttIcon,
  Refresh as RefreshIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Today as TodayIcon,
} from '@mui/icons-material';
import {
  openProjectService,
  WorkPackage,
  Project,
  ProjectMember,
  WorkPackageGroup,
} from 'src/services/openProjectService';
import { useTableV2State } from 'src/mui-components/TableV2/hooks/useTableV2State';
import { getEmployeePhoto } from 'src/utils/get-employee-photo';
import { WorkPackageDialog } from '../dialogs/WorkPackageDialog';
import { Edit as EditIcon } from '@mui/icons-material';
import { Drawer } from '@mui/material';
import { WorkPackageDetailsContent } from '../../components/WorkPackageDetailsContent';
import { WorkPackageDrawer } from '../drawer/WorkPackageDrawer';
import { AssignmentConflictModal, ConflictItem, TimeSlotConflictModal, TimeSlotConflict, FreeSlot, WorkingHoursSummary } from 'src/components/availability';
import { Iconify } from 'src/components/iconify';

const stringToColor = (string: string) => {
  let hash = 0;
  for (let i = 0; i < string.length; i += 1) {
    hash = string.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = '#';
  for (let i = 0; i < 3; i += 1) {
    const value = (hash >> (i * 8)) & 0xff;
    color += `00${value.toString(16)}`.slice(-2);
  }
  return color;
};

interface GanttTabProps {
  project?: Project;
  isGlobalView?: boolean;
  searchByProject?: string;
  searchByWorkPackage?: string;
  searchByTask?: string;
  searchBySubTask?: string;
  filterValues?: {
    status?: string[];
    priority?: string[];
    owner?: string[];
    collaborator?: string[];
    dateRange?: { startDate?: string; endDate?: string };
  };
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

export const GanttTab: React.FC<GanttTabProps> = ({ 
  project, 
  isGlobalView = false,
  searchByProject = '',
  searchByWorkPackage = '',
  searchByTask = '',
  searchBySubTask = '',
  filterValues = {},
}) => {
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [workPackageGroups, setWorkPackageGroups] = useState<WorkPackageGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredWorkPackages = useMemo(() => {
    return workPackages.filter(wp => {
      const projectName = wp.project_name || '';
      const wpName = wp.subject || '';
      const priority = wp.priority_name || '';
      const status = wp.status_name || '';
      const assigneeUuid = (wp as any).assignee_uuid || wp.assigned_to_uuid || '';
      const collaborators = (wp as any).collaborator_uuids || [];
      const startDate = wp.start_date;
      const dueDate = wp.due_date;

      if (searchByProject && !projectName.toLowerCase().includes(searchByProject.toLowerCase())) {
        return false;
      }
      const wpType = (wp.type_name || '').toLowerCase();
      if (searchByWorkPackage && wpType !== 'task' && wpType !== 'sub-task' && !wpName.toLowerCase().includes(searchByWorkPackage.toLowerCase())) {
        return false;
      }
      if (searchByTask && wpType === 'task' && !wpName.toLowerCase().includes(searchByTask.toLowerCase())) {
        return false;
      }
      if (searchBySubTask && wpType === 'sub-task' && !wpName.toLowerCase().includes(searchBySubTask.toLowerCase())) {
        return false;
      }
      if (filterValues.status?.length && !filterValues.status.some(s => 
        status.toLowerCase().includes(s.toLowerCase())
      )) {
        return false;
      }
      if (filterValues.priority?.length && !filterValues.priority.some(p => 
        priority.toLowerCase().includes(p.toLowerCase())
      )) {
        return false;
      }
      if (filterValues.owner?.length && !filterValues.owner.includes(assigneeUuid)) {
        return false;
      }
      if (filterValues.collaborator?.length && !filterValues.collaborator.some(c => 
        collaborators.includes(c) || assigneeUuid === c || (wp as any).member_uuids?.includes(c)
      )) {
        return false;
      }
      if (filterValues.dateRange?.startDate && dueDate) {
        const filterStart = new Date(filterValues.dateRange.startDate);
        const wpDue = new Date(dueDate);
        if (wpDue < filterStart) return false;
      }
      if (filterValues.dateRange?.endDate && startDate) {
        const filterEnd = new Date(filterValues.dateRange.endDate);
        const wpStart = new Date(startDate);
        if (wpStart > filterEnd) return false;
      }
      return true;
    });
  }, [workPackages, searchByProject, searchByWorkPackage, searchByTask, searchBySubTask, filterValues]);
  const [selectedWP, setSelectedWP] = useState<WorkPackage | null>(null);
  const [selectedWorkPackage, setSelectedWorkPackage] = useState<WorkPackage | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);

  // Assignment Dialog State
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignTargetMember, setAssignTargetMember] = useState<ProjectMember | null>(null);
  const [unassignedTasks, setUnassignedTasks] = useState<WorkPackage[]>([]);
  const [selectedTasksForAssign, setSelectedTasksForAssign] = useState<string[]>([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [createWpFromAssignDialogOpen, setCreateWpFromAssignDialogOpen] = useState(false);
  
  // Availability Conflict Modal State (day-level: weekends, holidays, leave)
  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [pendingAssignments, setPendingAssignments] = useState<{ wpUuids: string[]; member: ProjectMember } | null>(null);

  // Time Slot Conflict Modal State (hourly overlaps)
  const [timeSlotConflictModalOpen, setTimeSlotConflictModalOpen] = useState(false);
  const [timeSlotConflicts, setTimeSlotConflicts] = useState<TimeSlotConflict[]>([]);
  const [timeSlotFreeSlots, setTimeSlotFreeSlots] = useState<FreeSlot[]>([]);
  const [timeSlotSummary, setTimeSlotSummary] = useState<WorkingHoursSummary | null>(null);
  const [timeSlotIsDayBlocked, setTimeSlotIsDayBlocked] = useState(false);
  const [timeSlotConflictDate, setTimeSlotConflictDate] = useState<string>('');

  // Drag State
  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    wp: WorkPackage | null;
    mode: 'move' | 'resize-start' | 'resize-end' | null;
    startX: number;
    initialLeft: number;
    initialWidth: number;
    currentLeft: number;
    currentWidth: number;
    originalStartDate: Date | null;
    originalDueDate: Date | null;
  }>({
    isDragging: false,
    wp: null,
    mode: null,
    startX: 0,
    initialLeft: 0,
    initialWidth: 0,
    currentLeft: 0,
    currentWidth: 0,
    originalStartDate: null,
    originalDueDate: null,
  });

  // Ref for the timeline container to calculate positions
  const timelineRef = useRef<HTMLDivElement | null>(null);

  const [timePeriod, setTimePeriod] = useState<TimePeriod>('week');
  
  // Track the base date for navigation (Prev/Next buttons)
  // This allows us to calculate dateRange synchronously via useMemo
  const [baseDate, setBaseDate] = useState<Date>(() => new Date());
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
  // CRITICAL: Use MIDNIGHT (00:00:00) for start to include full first day/hour
  // Use END OF DAY (23:59:59.999) for end to include full last day/hour
  const calculateDateRange = (period: TimePeriod, baseDate?: Date): DateRange => {
    const today = baseDate ? new Date(baseDate) : new Date();
    // Reset to midnight for consistent calculations
    today.setHours(0, 0, 0, 0);
    let start = new Date(today);
    let end = new Date(today);
    let label = 'Today';

    switch (period) {
      case 'today': {
        // Start at midnight (00:00:00), end at 23:59:59.999
        start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);
        end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
        label = `Today (${today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
        break;
      }
      case 'week': {
        // Monday to Sunday of current week
        const day = today.getDay();
        const diff = today.getDate() - day + (day === 0 ? -6 : 1);
        start = new Date(today.getFullYear(), today.getMonth(), diff, 0, 0, 0, 0);
        // End is Sunday at 23:59:59.999
        end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
        label = `This Week (${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}-${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
        break;
      }
      case 'month': {
        start = new Date(today.getFullYear(), today.getMonth(), 1, 0, 0, 0, 0);
        // End is last day of month at 23:59:59.999
        const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        end = new Date(today.getFullYear(), today.getMonth(), lastDayOfMonth, 23, 59, 59, 999);
        label = `${start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
        break;
      }
      case 'quarter': {
        const quarter = Math.floor(today.getMonth() / 3);
        start = new Date(today.getFullYear(), quarter * 3, 1, 0, 0, 0, 0);
        // End is last day of quarter at 23:59:59.999
        const lastMonthOfQuarter = (quarter + 1) * 3 - 1;
        const lastDayOfQuarter = new Date(today.getFullYear(), lastMonthOfQuarter + 1, 0).getDate();
        end = new Date(today.getFullYear(), lastMonthOfQuarter, lastDayOfQuarter, 23, 59, 59, 999);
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
        const endMonth = monthNames[end.getMonth()];
        label = `Q${quarter + 1} ${today.getFullYear()} (${startMonth}-${endMonth})`;
        break;
      }
      case 'year': {
        start = new Date(today.getFullYear(), 0, 1, 0, 0, 0, 0);
        // End is December 31 at 23:59:59.999
        end = new Date(today.getFullYear(), 11, 31, 23, 59, 59, 999);
        label = `${today.getFullYear()}`;
        break;
      }
    }

    return { start: new Date(start), end: new Date(end), label };
  };

  // CRITICAL: Calculate dateRange synchronously via useMemo to prevent race conditions
  // Previously used useState + useEffect which caused the component to render with
  // stale dateRange values when timePeriod changed (e.g., showing October instead of January for year view)
  const dateRange = useMemo(() => {
    return calculateDateRange(timePeriod, baseDate);
  }, [timePeriod, baseDate]);

  // Use ref to track selected work package for updates without causing refetch loops
  const selectedWPRef = useRef<WorkPackage | null>(null);
  selectedWPRef.current = selectedWP;

  // Fetch project members and work packages - extracted as useCallback for reuse
  const fetchGanttData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let membersData: ProjectMember[] = [];
      let wpData: WorkPackage[] = [];
      let groupsData: WorkPackageGroup[] = [];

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

        // Fetch work package groups for this project
        const groupsResponse = await openProjectService.getWorkPackageGroups({ project_uuid: project.project_uuid });
        if (groupsResponse?.success) {
          groupsData = groupsResponse.data || [];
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
      setWorkPackages(wpData);
      setWorkPackageGroups(groupsData);
      
      // Update selectedWP with fresh data if drawer is open
      const currentSelectedWP = selectedWPRef.current;
      if (currentSelectedWP) {
        const updatedWP = wpData.find(wp => wp.wp_uuid === currentSelectedWP.wp_uuid);
        if (updatedWP) {
          setSelectedWP(updatedWP);
          setSelectedWorkPackage(updatedWP);
        }
      }
    } catch (err) {
      console.error('❌ [GANTT] Error fetching data:', err);
      setError('Failed to load Gantt chart data');
    } finally {
      setLoading(false);
    }
  }, [isGlobalView, project?.project_uuid, pagination]);

  // Initial fetch and refetch when dependencies change
  useEffect(() => {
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
    
    // DEBUG: Log date range for header generation
    console.log(`📆 [GANTT HEADERS] Generating for ${timePeriod}:`, {
      'dateRange.start': dateRange.start.toISOString(),
      'dateRange.end': dateRange.end.toISOString(),
      'current (initial)': current.toISOString(),
    });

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
      // Show all days in quarter (now dateRange.end is inclusive)
      while (current <= dateRange.end) {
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
    
    // DEBUG: Log header count and first/last
    console.log(`📆 [GANTT HEADERS] Generated ${headers.length} headers:`, {
      first: headers[0]?.toISOString(),
      last: headers[headers.length - 1]?.toISOString(),
    });

    return headers;
  }, [dateRange, timePeriod]);

  // Get the work package group name for a work package
  const getGroupName = (wp: WorkPackage): string | null => {
    if (!wp.work_package_group_id) return null;
    const group = workPackageGroups.find(g => g.id === wp.work_package_group_id);
    return group?.name || null;
  };

  // Get tasks assigned to a specific member
  const getTasksForMember = (memberUuid: string): WorkPackage[] => {
    return filteredWorkPackages.filter((wp) => {
      if (wp.assigned_to_uuid !== memberUuid) return false;
      if (!wp.start_date || !wp.due_date) return false;
      const wpStart = parseLocalDate(wp.start_date);
      const wpEnd = parseLocalDate(wp.due_date);
      // Show task if it overlaps with date range
      return wpStart <= dateRange.end && wpEnd >= dateRange.start;
    });
  };

  // Calculate bar position and width
  // CRITICAL: Must use getColumnWidth() to match the actual rendered column widths
  const getBarPosition = (wp: WorkPackage) => {
    if (!wp.start_date || !wp.due_date) return null;

    // Parse dates using consistent local date parsing (fixes timezone issues)
    const wpStart = parseLocalDate(wp.start_date);
    const wpEnd = parseLocalDate(wp.due_date);
    
    // Ensure dates are valid
    if (isNaN(wpStart.getTime()) || isNaN(wpEnd.getTime())) {
      console.warn(`❌ Invalid dates for WP ${wp.id}:`, { start: wp.start_date, end: wp.due_date });
      return null;
    }

    // Check if work package overlaps with date range (not just within)
    if (wpEnd < dateRange.start || wpStart > dateRange.end) {
      return null;
    }

    // Clamp start and end dates to the visible date range
    // This prevents bars from extending beyond the timeline boundaries
    // NOTE: dateRange.end is now INCLUSIVE (the actual last visible day at 23:59:59.999)
    
    // CRITICAL: wpStart from parseLocalDate is at noon, but start_date means the task
    // begins at the START of that day. Adjust to midnight for correct positioning.
    const wpStartAdjusted = new Date(wpStart);
    wpStartAdjusted.setHours(0, 0, 0, 0);
    const clampedStart = wpStartAdjusted < dateRange.start ? dateRange.start : wpStartAdjusted;
    
    // CRITICAL: wpEnd from parseLocalDate is at noon, but due_date means the task
    // runs THROUGH that entire day. Adjust wpEnd to end of day for correct bar width.
    const wpEndAdjusted = new Date(wpEnd);
    wpEndAdjusted.setHours(23, 59, 59, 999);
    const clampedEnd = wpEndAdjusted > dateRange.end ? dateRange.end : wpEndAdjusted;
    
    // DEBUG: Log calculation details for first few work packages
    if (wp.id <= 3 || wp.subject === 'work1') {
      console.log(`📊 [GANTT DEBUG] WP "${wp.subject}" (${wp.id}):`, {
        timePeriod,
        'dateRange.start': dateRange.start.toISOString(),
        'dateRange.end': dateRange.end.toISOString(),
        'wpStart (raw)': wp.start_date,
        'wpEnd (raw)': wp.due_date,
        'wpStartAdjusted': wpStartAdjusted.toISOString(),
        'wpEndAdjusted': wpEndAdjusted.toISOString(),
        'clampedStart': clampedStart.toISOString(),
        'clampedEnd': clampedEnd.toISOString(),
      });
    }

    // Use the SAME column width as the rendered grid columns
    // This is critical for correct positioning - must match getColumnWidth()
    const columnWidth = getColumnWidth();
    let startOffset = 0;
    let duration = 0;

    if (timePeriod === 'today') {
      // Today view: columns are hours (getColumnWidth() returns 50px per hour)
      const unitMs = 60 * 60 * 1000;
      startOffset = Math.max(0, (clampedStart.getTime() - dateRange.start.getTime()) / unitMs);
      duration = Math.max(0.1, (clampedEnd.getTime() - clampedStart.getTime()) / unitMs);
    } else if (timePeriod === 'week') {
      // Week view: columns are days (getColumnWidth() returns 100px per day)
      const unitMs = 24 * 60 * 60 * 1000;
      startOffset = Math.max(0, (clampedStart.getTime() - dateRange.start.getTime()) / unitMs);
      duration = Math.max(0.1, (clampedEnd.getTime() - clampedStart.getTime()) / unitMs);
    } else if (timePeriod === 'month') {
      // Month view: columns are days (getColumnWidth() returns 50px per day)
      const unitMs = 24 * 60 * 60 * 1000;
      startOffset = Math.max(0, (clampedStart.getTime() - dateRange.start.getTime()) / unitMs);
      duration = Math.max(0.1, (clampedEnd.getTime() - clampedStart.getTime()) / unitMs);
    } else if (timePeriod === 'quarter') {
      // Quarter view: columns are days (getColumnWidth() returns 35px per day)
      const unitMs = 24 * 60 * 60 * 1000;
      startOffset = Math.max(0, (clampedStart.getTime() - dateRange.start.getTime()) / unitMs);
      duration = Math.max(0.1, (clampedEnd.getTime() - clampedStart.getTime()) / unitMs);
    } else if (timePeriod === 'year') {
      // Year view: columns are months (getColumnWidth() returns 100px per month)
      // Use actual calendar month positions instead of 30-day average
      const startMonthIndex = clampedStart.getMonth();
      const startYear = clampedStart.getFullYear();
      const rangeStartYear = dateRange.start.getFullYear();
      const rangeStartMonth = dateRange.start.getMonth();
      
      // Count months from the range start month
      const monthsFromStart = (startYear - rangeStartYear) * 12 + (startMonthIndex - rangeStartMonth);
      
      // Add fractional days within the start month
      const daysInMonth = new Date(clampedStart.getFullYear(), clampedStart.getMonth() + 1, 0).getDate();
      const dayFraction = (clampedStart.getDate() - 1) / daysInMonth;
      
      startOffset = Math.max(0, monthsFromStart + dayFraction);
      
      // Duration: calculate end month offset similarly (using clamped end)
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

  // Calculate responsive column width based on time period (Team Planner uses 100px for days)
  const getColumnWidth = (): number => {
    if (timePeriod === 'week') return 100; // 7 columns * 100px = 700px (matches Team Planner)
    if (timePeriod === 'year') return 100; // 12 columns * 100px = 1200px
    if (timePeriod === 'today') return 50; // 24 columns * 50px = 1200px
    if (timePeriod === 'quarter') return 35; // ~90 columns * 35px = 3150px
    if (timePeriod === 'month') return 50; // 28-31 columns
    return 100; // default
  };

  // INVERSE FUNCTION: Convert pixel offset to date
  // This is the inverse of getBarPosition - converts pixels back to calendar dates
  const pixelToDate = (pixelOffset: number): Date => {
    const columnWidth = getColumnWidth();
    const units = pixelOffset / columnWidth;
    const newDate = new Date(dateRange.start);
    newDate.setHours(12, 0, 0, 0);

    if (timePeriod === 'today') {
      newDate.setTime(dateRange.start.getTime() + units * 60 * 60 * 1000);
    } else if (timePeriod === 'week' || timePeriod === 'month' || timePeriod === 'quarter') {
      newDate.setTime(dateRange.start.getTime() + units * 24 * 60 * 60 * 1000);
    } else if (timePeriod === 'year') {
      const wholeMonths = Math.floor(units);
      const dayFraction = units - wholeMonths;
      newDate.setMonth(dateRange.start.getMonth() + wholeMonths);
      const daysInMonth = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0).getDate();
      newDate.setDate(1 + Math.round(dayFraction * daysInMonth));
    }

    return newDate;
  };

  // Format date as YYYY-MM-DD for API
  const formatDateForAPI = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Get display dates during drag (for tooltip)
  const getDragDisplayDates = (): { start: string; end: string } | null => {
    if (!dragState.isDragging || !dragState.wp || !dragState.originalStartDate || !dragState.originalDueDate) {
      return null;
    }

    const columnWidth = getColumnWidth();
    const deltaPixels = dragState.currentLeft - dragState.initialLeft;
    const widthDelta = dragState.currentWidth - dragState.initialWidth;
    
    // Calculate number of columns moved
    const deltaColumns = Math.round(deltaPixels / columnWidth);
    const endDeltaColumns = Math.round(widthDelta / columnWidth);

    let newStartDate = new Date(dragState.originalStartDate);
    let newDueDate = new Date(dragState.originalDueDate);

    if (dragState.mode === 'move') {
      if (timePeriod === 'today') {
        newStartDate.setHours(newStartDate.getHours() + deltaColumns);
        newDueDate.setHours(newDueDate.getHours() + deltaColumns);
      } else if (timePeriod === 'year') {
        newStartDate.setMonth(newStartDate.getMonth() + deltaColumns);
        newDueDate.setMonth(newDueDate.getMonth() + deltaColumns);
      } else {
        newStartDate.setDate(newStartDate.getDate() + deltaColumns);
        newDueDate.setDate(newDueDate.getDate() + deltaColumns);
      }
    } else if (dragState.mode === 'resize-start') {
      if (timePeriod === 'today') {
        newStartDate.setHours(newStartDate.getHours() + deltaColumns);
        if (newStartDate >= newDueDate) {
          newStartDate = new Date(newDueDate);
          newStartDate.setHours(newStartDate.getHours() - 1);
        }
      } else if (timePeriod === 'year') {
        newStartDate.setMonth(newStartDate.getMonth() + deltaColumns);
        if (newStartDate >= newDueDate) {
          newStartDate = new Date(newDueDate);
          newStartDate.setMonth(newStartDate.getMonth() - 1);
        }
      } else {
        newStartDate.setDate(newStartDate.getDate() + deltaColumns);
        if (newStartDate >= newDueDate) {
          newStartDate = new Date(newDueDate);
          newStartDate.setDate(newStartDate.getDate() - 1);
        }
      }
    } else if (dragState.mode === 'resize-end') {
      if (timePeriod === 'today') {
        newDueDate.setHours(newDueDate.getHours() + endDeltaColumns);
        if (newDueDate <= newStartDate) {
          newDueDate = new Date(newStartDate);
          newDueDate.setHours(newDueDate.getHours() + 1);
        }
      } else if (timePeriod === 'year') {
        newDueDate.setMonth(newDueDate.getMonth() + endDeltaColumns);
        if (newDueDate <= newStartDate) {
          newDueDate = new Date(newStartDate);
          newDueDate.setMonth(newDueDate.getMonth() + 1);
        }
      } else {
        newDueDate.setDate(newDueDate.getDate() + endDeltaColumns);
        if (newDueDate <= newStartDate) {
          newDueDate = new Date(newStartDate);
          newDueDate.setDate(newDueDate.getDate() + 1);
        }
      }
    }

    return {
      start: formatDateForAPI(newStartDate),
      end: formatDateForAPI(newDueDate),
    };
  };

  // Handle click on blank space in a member row - opens assignment dialog
  const handleBlankSpaceClick = async (member: ProjectMember | null, event: React.MouseEvent) => {
    // Don't trigger if clicking on a bar
    const target = event.target as HTMLElement;
    if (target.closest('[data-gantt-bar]')) return;

    console.log('📋 [GANTT] Blank space clicked for member:', member?.user_uuid || 'unassigned');
    
    // Fetch unassigned/open tasks
    try {
      setAssignLoading(true);
      let tasksToAssign: WorkPackage[] = [];
      
      if (!isGlobalView && project?.project_uuid) {
        // Fetch work packages without assigned user or from project
        const response = await openProjectService.getWorkPackages(project.project_uuid, { limit: 200, offset: 0 });
        if (response?.success) {
          // Filter for tasks that are open (not closed) and either unassigned or can be reassigned
          tasksToAssign = (response.data || []).filter((wp: WorkPackage) => 
            wp.status_name?.toLowerCase() !== 'closed' && 
            wp.status_name?.toLowerCase() !== 'rejected'
          );
        }
      } else {
        // Global view - fetch all work packages
        const response = await openProjectService.getAllWorkPackages({ limit: 200, offset: 0 });
        if (response?.success) {
          tasksToAssign = (response.data || []).filter((wp: WorkPackage) => 
            wp.status_name?.toLowerCase() !== 'closed' && 
            wp.status_name?.toLowerCase() !== 'rejected'
          );
        }
      }

      setUnassignedTasks(tasksToAssign);
      setAssignTargetMember(member);
      setSelectedTasksForAssign([]);
      setAssignDialogOpen(true);
    } catch (err) {
      console.error('Error fetching tasks for assignment:', err);
    } finally {
      setAssignLoading(false);
    }
  };

  // Handle assigning selected tasks to the target member
  const performAssignments = async (wpUuids: string[], member: ProjectMember) => {
    setAssignLoading(true);
    try {
      await Promise.all(
        wpUuids.map((wpUuid) =>
          openProjectService.updateWorkPackage(wpUuid, {
            assigned_to_uuid: member.user_uuid,
          })
        )
      );
      await fetchGanttData();
      setAssignDialogOpen(false);
      setSelectedTasksForAssign([]);
      setPendingAssignments(null);
    } catch (err) {
      console.error('Error assigning tasks:', err);
      setError('Failed to assign tasks. Please try again.');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleAssignTasks = async () => {
    if (!assignTargetMember || selectedTasksForAssign.length === 0) return;

    setAssignLoading(true);
    try {
      // Get selected work packages from unassignedTasks (the dialog's data source)
      const selectedWPs = unassignedTasks.filter(wp => selectedTasksForAssign.includes(wp.wp_uuid));
      
      // First, check time slot conflicts (hourly overlaps) for tasks with time info
      let allTimeSlotConflicts: TimeSlotConflict[] = [];
      for (const wp of selectedWPs) {
        const checkDate = wp.start_date?.split('T')[0] || wp.due_date?.split('T')[0];
        if (checkDate) {
          try {
            const timeSlotResponse = await openProjectService.checkTimeSlotConflicts({
              assigneeUuid: assignTargetMember.user_uuid,
              date: checkDate,
              startTime: (wp as any).start_time,
              endTime: (wp as any).end_time,
              excludeWpUuid: wp.wp_uuid,
            });
            if (timeSlotResponse.success && timeSlotResponse.data?.hasConflicts) {
              allTimeSlotConflicts = [...allTimeSlotConflicts, ...(timeSlotResponse.data.conflicts || [])];
              // Store free slots and summary from first check
              if (timeSlotResponse.data.freeSlots && timeSlotFreeSlots.length === 0) {
                setTimeSlotFreeSlots(timeSlotResponse.data.freeSlots);
              }
              if (timeSlotResponse.data.summary && !timeSlotSummary) {
                setTimeSlotSummary(timeSlotResponse.data.summary);
              }
              if (timeSlotResponse.data.isDayBlocked) {
                setTimeSlotIsDayBlocked(true);
              }
            }
          } catch (checkErr) {
            console.warn('Time slot conflict check failed for WP:', wp.wp_uuid, checkErr);
          }
        }
      }

      // Show time slot conflicts if any
      if (allTimeSlotConflicts.length > 0) {
        // Get date from first selected WP with dates
        const firstWpWithDate = selectedWPs.find(wp => wp.start_date || wp.due_date);
        const conflictDate = firstWpWithDate?.start_date?.split('T')[0] || firstWpWithDate?.due_date?.split('T')[0] || '';
        setTimeSlotConflictDate(conflictDate);
        setTimeSlotConflicts(allTimeSlotConflicts);
        setPendingAssignments({ wpUuids: selectedTasksForAssign, member: assignTargetMember });
        setTimeSlotConflictModalOpen(true);
        setAssignLoading(false);
        return;
      }
      
      // Then check day-level conflicts (weekends, holidays, leave)
      let allConflicts: ConflictItem[] = [];
      for (const wp of selectedWPs) {
        if (wp.start_date || wp.due_date) {
          try {
            const conflictResponse = await openProjectService.checkAssignmentConflicts(
              assignTargetMember.user_uuid,
              wp.start_date,
              wp.due_date,
              wp.wp_uuid
            );
            if (conflictResponse.success && conflictResponse.data?.hasConflicts) {
              allConflicts = [...allConflicts, ...conflictResponse.data.conflicts];
            }
          } catch (checkErr) {
            console.warn('Conflict check failed for WP:', wp.wp_uuid, checkErr);
          }
        }
      }
      
      // Remove duplicate conflicts
      const uniqueConflicts = allConflicts.filter((conflict, index, self) =>
        index === self.findIndex((c) => 
          c.type === conflict.type && c.reason === conflict.reason
        )
      );

      if (uniqueConflicts.length > 0) {
        setConflicts(uniqueConflicts);
        setPendingAssignments({ wpUuids: selectedTasksForAssign, member: assignTargetMember });
        setConflictModalOpen(true);
        setAssignLoading(false);
        return;
      }

      // No conflicts (or no WPs with dates to check), proceed with assignment
      await performAssignments(selectedTasksForAssign, assignTargetMember);
    } catch (err) {
      console.error('Error in handleAssignTasks:', err);
      // If anything fails, still try to proceed with assignment
      try {
        await performAssignments(selectedTasksForAssign, assignTargetMember);
      } catch (assignErr) {
        console.error('Assignment also failed:', assignErr);
        setError('Failed to assign tasks. Please try again.');
        setAssignLoading(false);
      }
    }
  };

  const handleAssignAnyway = async () => {
    if (!pendingAssignments) return;
    setConflictModalOpen(false);
    await performAssignments(pendingAssignments.wpUuids, pendingAssignments.member);
  };

  const handleRequestApproval = async () => {
    if (!pendingAssignments) return;
    // For bulk assignments, we'll just assign anyway with a warning logged
    // A more complex implementation could send approval requests for each
    console.log('Approval request for bulk assignment - proceeding with assignment');
    setConflictModalOpen(false);
    await performAssignments(pendingAssignments.wpUuids, pendingAssignments.member);
  };

  const handleTimeSlotAssignAnyway = async () => {
    if (!pendingAssignments) return;
    setTimeSlotConflictModalOpen(false);
    setTimeSlotConflicts([]);
    setTimeSlotFreeSlots([]);
    setTimeSlotSummary(null);
    setTimeSlotIsDayBlocked(false);
    setTimeSlotConflictDate('');
    await performAssignments(pendingAssignments.wpUuids, pendingAssignments.member);
  };

  const handleTimeSlotCancel = () => {
    setTimeSlotConflictModalOpen(false);
    setTimeSlotConflicts([]);
    setTimeSlotFreeSlots([]);
    setTimeSlotSummary(null);
    setTimeSlotIsDayBlocked(false);
    setTimeSlotConflictDate('');
    setPendingAssignments(null);
    setAssignLoading(false);
  };

  // Toggle task selection for assignment
  const toggleTaskSelection = (wpUuid: string) => {
    setSelectedTasksForAssign((prev) =>
      prev.includes(wpUuid) ? prev.filter((id) => id !== wpUuid) : [...prev, wpUuid]
    );
  };

  // Drag handlers for bar movement and resizing
  const handleDragStart = (
    e: React.MouseEvent,
    wp: WorkPackage,
    mode: 'move' | 'resize-start' | 'resize-end'
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const barPosition = getBarPosition(wp);
    if (!barPosition) return;

    const left = parseFloat(barPosition.left);
    const width = parseFloat(barPosition.width);

    // Parse and store original dates for delta calculation
    const originalStartDate = wp.start_date ? parseLocalDate(wp.start_date) : null;
    const originalDueDate = wp.due_date ? parseLocalDate(wp.due_date) : null;

    setDragState({
      isDragging: true,
      wp,
      mode,
      startX: e.clientX,
      initialLeft: left,
      initialWidth: width,
      currentLeft: left,
      currentWidth: width,
      originalStartDate,
      originalDueDate,
    });

    console.log(`🎯 [GANTT] Drag started: ${mode} for WP ${wp.id}, Start: ${wp.start_date}, Due: ${wp.due_date}`);
  };

  const handleDragMove = useCallback(
    (e: MouseEvent) => {
      if (!dragState.isDragging || !dragState.wp) return;

      const deltaX = e.clientX - dragState.startX;
      const columnWidth = getColumnWidth();
      
      // Snap to column width for better UX
      const snappedDelta = Math.round(deltaX / columnWidth) * columnWidth;

      if (dragState.mode === 'move') {
        // Moving entire bar - both dates shift equally
        setDragState((prev) => ({
          ...prev,
          currentLeft: prev.initialLeft + snappedDelta,
        }));
      } else if (dragState.mode === 'resize-start') {
        // Resizing from start - left moves, right stays fixed
        const newLeft = dragState.initialLeft + snappedDelta;
        const newWidth = dragState.initialWidth - snappedDelta;
        if (newWidth >= columnWidth) {
          setDragState((prev) => ({
            ...prev,
            currentLeft: newLeft,
            currentWidth: newWidth,
          }));
        }
      } else if (dragState.mode === 'resize-end') {
        // Resizing from end - left stays fixed, width changes
        const newWidth = dragState.initialWidth + snappedDelta;
        if (newWidth >= columnWidth) {
          setDragState((prev) => ({
            ...prev,
            currentWidth: newWidth,
          }));
        }
      }
    },
    [dragState.isDragging, dragState.mode, dragState.startX, dragState.initialLeft, dragState.initialWidth, getColumnWidth]
  );

  const handleDragEnd = useCallback(async () => {
    if (!dragState.isDragging || !dragState.wp) {
      setDragState((prev) => ({ ...prev, isDragging: false, wp: null, mode: null, originalStartDate: null, originalDueDate: null }));
      return;
    }

    const wp = dragState.wp;
    const mode = dragState.mode;
    const { originalStartDate, originalDueDate } = dragState;
    
    console.log(`✅ [GANTT] Drag ended: ${mode} for WP ${wp.id}`);

    // Calculate delta in pixels
    const columnWidth = getColumnWidth();
    const deltaPixels = dragState.currentLeft - dragState.initialLeft;
    const widthDelta = dragState.currentWidth - dragState.initialWidth;
    
    // Calculate number of columns moved
    const deltaColumns = Math.round(deltaPixels / columnWidth);
    const endDeltaColumns = Math.round(widthDelta / columnWidth);

    // Calculate new dates based on original dates + delta
    // Different time periods have different column granularities
    let newStartDate: Date | null = null;
    let newDueDate: Date | null = null;

    if (!originalStartDate || !originalDueDate) {
      console.log('⚠️ [GANTT] Missing original dates, cannot calculate new dates');
      return;
    }

    if (mode === 'move') {
      newStartDate = new Date(originalStartDate);
      newDueDate = new Date(originalDueDate);
      
      if (timePeriod === 'today') {
        // Today view: each column = 1 hour
        newStartDate.setHours(newStartDate.getHours() + deltaColumns);
        newDueDate.setHours(newDueDate.getHours() + deltaColumns);
      } else if (timePeriod === 'year') {
        // Year view: each column = 1 month
        newStartDate.setMonth(newStartDate.getMonth() + deltaColumns);
        newDueDate.setMonth(newDueDate.getMonth() + deltaColumns);
      } else {
        // Week/month/quarter: each column = 1 day
        newStartDate.setDate(newStartDate.getDate() + deltaColumns);
        newDueDate.setDate(newDueDate.getDate() + deltaColumns);
      }
    } else if (mode === 'resize-start') {
      newStartDate = new Date(originalStartDate);
      newDueDate = new Date(originalDueDate);
      
      if (timePeriod === 'today') {
        newStartDate.setHours(newStartDate.getHours() + deltaColumns);
        // Enforce minimum 1-hour duration
        if (newStartDate >= newDueDate) {
          newStartDate = new Date(newDueDate);
          newStartDate.setHours(newStartDate.getHours() - 1);
          console.log('⚠️ [GANTT] Enforced minimum 1-hour duration for resize-start');
        }
      } else if (timePeriod === 'year') {
        newStartDate.setMonth(newStartDate.getMonth() + deltaColumns);
        // Enforce minimum 1-month duration
        if (newStartDate >= newDueDate) {
          newStartDate = new Date(newDueDate);
          newStartDate.setMonth(newStartDate.getMonth() - 1);
          console.log('⚠️ [GANTT] Enforced minimum 1-month duration for resize-start');
        }
      } else {
        newStartDate.setDate(newStartDate.getDate() + deltaColumns);
        // Enforce minimum 1-day duration
        if (newStartDate >= newDueDate) {
          newStartDate = new Date(newDueDate);
          newStartDate.setDate(newStartDate.getDate() - 1);
          console.log('⚠️ [GANTT] Enforced minimum 1-day duration for resize-start');
        }
      }
    } else if (mode === 'resize-end') {
      newStartDate = new Date(originalStartDate);
      newDueDate = new Date(originalDueDate);
      
      if (timePeriod === 'today') {
        newDueDate.setHours(newDueDate.getHours() + endDeltaColumns);
        // Enforce minimum 1-hour duration
        if (newDueDate <= newStartDate) {
          newDueDate = new Date(newStartDate);
          newDueDate.setHours(newDueDate.getHours() + 1);
          console.log('⚠️ [GANTT] Enforced minimum 1-hour duration for resize-end');
        }
      } else if (timePeriod === 'year') {
        newDueDate.setMonth(newDueDate.getMonth() + endDeltaColumns);
        // Enforce minimum 1-month duration
        if (newDueDate <= newStartDate) {
          newDueDate = new Date(newStartDate);
          newDueDate.setMonth(newDueDate.getMonth() + 1);
          console.log('⚠️ [GANTT] Enforced minimum 1-month duration for resize-end');
        }
      } else {
        newDueDate.setDate(newDueDate.getDate() + endDeltaColumns);
        // Enforce minimum 1-day duration
        if (newDueDate <= newStartDate) {
          newDueDate = new Date(newStartDate);
          newDueDate.setDate(newDueDate.getDate() + 1);
          console.log('⚠️ [GANTT] Enforced minimum 1-day duration for resize-end');
        }
      }
    }

    // Reset drag state
    setDragState({
      isDragging: false,
      wp: null,
      mode: null,
      startX: 0,
      initialLeft: 0,
      initialWidth: 0,
      currentLeft: 0,
      currentWidth: 0,
      originalStartDate: null,
      originalDueDate: null,
    });

    // Only update if we have valid dates and something changed
    if (!newStartDate || !newDueDate) {
      console.log('⚠️ [GANTT] No valid dates calculated, skipping update');
      return;
    }

    const startChanged = !originalStartDate || formatDateForAPI(newStartDate) !== formatDateForAPI(originalStartDate);
    const endChanged = !originalDueDate || formatDateForAPI(newDueDate) !== formatDateForAPI(originalDueDate);

    if (startChanged || endChanged) {
      try {
        const updatePayload: { start_date?: string; due_date?: string } = {};
        
        if (mode === 'move') {
          updatePayload.start_date = formatDateForAPI(newStartDate);
          updatePayload.due_date = formatDateForAPI(newDueDate);
        } else if (mode === 'resize-start') {
          updatePayload.start_date = formatDateForAPI(newStartDate);
        } else if (mode === 'resize-end') {
          updatePayload.due_date = formatDateForAPI(newDueDate);
        }

        console.log(`📅 [GANTT] Updating WP ${wp.id}:`, updatePayload);
        await openProjectService.updateWorkPackage(wp.wp_uuid, updatePayload);
        await fetchGanttData();
      } catch (err) {
        console.error('Error updating work package dates:', err);
        setError('Failed to update task dates. Please try again.');
        // Refresh to show original state on error
        await fetchGanttData();
      }
    } else {
      console.log('📅 [GANTT] No date changes detected, skipping update');
    }
  }, [dragState, getColumnWidth, timePeriod, formatDateForAPI, fetchGanttData]);

  // Add/remove global mouse event listeners for drag
  useEffect(() => {
    if (dragState.isDragging) {
      window.addEventListener('mousemove', handleDragMove);
      window.addEventListener('mouseup', handleDragEnd);
      document.body.style.cursor = dragState.mode === 'move' ? 'grabbing' : 'ew-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleDragEnd);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [dragState.isDragging, handleDragMove, handleDragEnd]);

  // Calculate minimum width for timeline container
  // CRITICAL: Must return calculated width based on actual columns to ensure grid lines are visible
  // Previously used 'auto' or '100%' which caused grid lines to disappear for columns that extended
  // beyond the viewport width
  const getTimelineMinWidth = (): number => {
    const columnWidth = getColumnWidth();
    const columnCount = dateHeaders.length;
    const totalWidth = columnCount * columnWidth;
    console.log(`📏 [GANTT WIDTH] ${timePeriod}: ${columnCount} columns × ${columnWidth}px = ${totalWidth}px`);
    return totalWidth;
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
          {/* Controls - Team Planner Style */}
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            {/* Left side: Navigation arrows and date range */}
            <Stack direction="row" spacing={2} alignItems="center">
              <IconButton 
                onClick={() => {
                  const newDate = new Date(baseDate);
                  if (timePeriod === 'today') newDate.setDate(newDate.getDate() - 1);
                  else if (timePeriod === 'week') newDate.setDate(newDate.getDate() - 7);
                  else if (timePeriod === 'month') newDate.setMonth(newDate.getMonth() - 1);
                  else if (timePeriod === 'quarter') newDate.setMonth(newDate.getMonth() - 3);
                  else if (timePeriod === 'year') newDate.setFullYear(newDate.getFullYear() - 1);
                  setBaseDate(newDate);
                }}
              >
                <ChevronLeftIcon />
              </IconButton>
              <Typography variant="h6" sx={{ minWidth: 200, textAlign: 'center' }}>
                {dateRange.start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                {' - '}
                {dateRange.end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </Typography>
              <IconButton 
                onClick={() => {
                  const newDate = new Date(baseDate);
                  if (timePeriod === 'today') newDate.setDate(newDate.getDate() + 1);
                  else if (timePeriod === 'week') newDate.setDate(newDate.getDate() + 7);
                  else if (timePeriod === 'month') newDate.setMonth(newDate.getMonth() + 1);
                  else if (timePeriod === 'quarter') newDate.setMonth(newDate.getMonth() + 3);
                  else if (timePeriod === 'year') newDate.setFullYear(newDate.getFullYear() + 1);
                  setBaseDate(newDate);
                }}
              >
                <ChevronRightIcon />
              </IconButton>
              <Button 
                variant="outlined" 
                size="small" 
                startIcon={<TodayIcon />} 
                onClick={() => setBaseDate(new Date())}
              >
                Today
              </Button>
            </Stack>

            {/* Right side: Time period toggle buttons */}
            <Stack direction="row" spacing={2} alignItems="center">
              <ToggleButtonGroup
                value={timePeriod}
                exclusive
                onChange={(_, value) => {
                  if (value) {
                    setTimePeriod(value);
                    setBaseDate(new Date());
                  }
                }}
                size="small"
              >
                <ToggleButton value="today">Today</ToggleButton>
                <ToggleButton value="week">Week</ToggleButton>
                <ToggleButton value="month">Month</ToggleButton>
                <ToggleButton value="quarter">Quarter</ToggleButton>
                <ToggleButton value="year">Year</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          </Stack>

          {/* Gantt Chart - Unified Row Layout */}
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : members.length > 0 &&
            filteredWorkPackages.filter((wp) => wp.start_date || wp.due_date).length > 0 ? (
            <Box
              sx={{
                bgcolor: 'white',
                borderRadius: 1,
                minHeight: 400,
                overflowX: 'auto',
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              {/* Unified container with fixed width based on timeline */}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  minWidth: `${200 + getTimelineMinWidth()}px`,
                }}
              >
                {/* Header Row - Assignee + Period Label + Date Headers */}
                <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider' }}>
                  {/* Assignee header cell */}
                  <Box
                    sx={{
                      width: 200,
                      minWidth: 200,
                      flexShrink: 0,
                      p: 1,
                      bgcolor: 'grey.200',
                      borderRight: '1px solid',
                      borderColor: 'divider',
                      display: 'flex',
                      alignItems: 'center',
                      position: 'sticky',
                      left: 0,
                      zIndex: 10,
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={600}>
                      Assignee
                    </Typography>
                  </Box>
                  {/* Period header spanning all date columns */}
                  <Box
                    sx={{
                      px: 2,
                      py: 1,
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: '#333',
                      bgcolor: 'grey.100',
                      borderBottom: '2px solid #ff9800',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    {getPeriodHeaderLabel()}
                  </Box>
                </Box>

                {/* Date Headers Row */}
                <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider' }}>
                  {/* Empty cell to align with assignee column */}
                  <Box
                    sx={{
                      width: 200,
                      minWidth: 200,
                      flexShrink: 0,
                      bgcolor: 'grey.200',
                      borderRight: '1px solid',
                      borderColor: 'divider',
                      position: 'sticky',
                      left: 0,
                      zIndex: 10,
                    }}
                  />
                  {/* Date column headers */}
                  {dateHeaders.map((date, idx) => {
                    const cellWidth = getColumnWidth();
                    const dayOfWeek = date.getDay();
                    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
                    const todayMatch = isToday(date);
                    const dayShort = timePeriod === 'year' 
                      ? date.toLocaleString('en-US', { month: 'short' })
                      : timePeriod === 'today'
                      ? `${date.getHours()}:00`
                      : date.toLocaleDateString('en-US', { weekday: 'short' });

                    return (
                      <Box
                        key={idx}
                        sx={{
                          width: `${cellWidth}px`,
                          minWidth: `${cellWidth}px`,
                          p: 1,
                          textAlign: 'center',
                          borderRight: '1px solid',
                          borderColor: 'divider',
                          bgcolor: isWeekend ? 'grey.300' : todayMatch ? 'primary.light' : 'grey.200',
                        }}
                      >
                        <Typography
                          variant="caption"
                          color={todayMatch ? 'primary.contrastText' : isWeekend ? 'text.secondary' : 'text.primary'}
                          fontWeight={todayMatch ? 700 : 400}
                        >
                          {dayShort}
                        </Typography>
                        {timePeriod !== 'today' && timePeriod !== 'year' && (
                          <Typography
                            variant="body2"
                            fontWeight={todayMatch ? 700 : 500}
                            color={todayMatch ? 'primary.contrastText' : 'text.primary'}
                          >
                            {date.getDate()}
                          </Typography>
                        )}
                      </Box>
                    );
                  })}
                </Box>

                {/* Member Rows - Each row has assignee cell + timeline cells in same flex row */}
                {members.map((member) => {
                  const memberTasks = getTasksForMember(member.user_uuid);
                  const taskCount = memberTasks.length;
                  const cellWidth = getColumnWidth();
                  // Dynamic row height: base 60px + 44px per additional task (with 8px gap)
                  const rowHeight = Math.max(60, taskCount * 44 + 12);

                  return (
                    <Box
                      key={member.user_uuid}
                      ref={(ref: HTMLDivElement | null) => {
                        if (ref) memberHeightRefs.current[member.user_uuid] = ref;
                      }}
                      sx={{
                        display: 'flex',
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                        minHeight: rowHeight,
                      }}
                    >
                      {/* Assignee cell - sticky left */}
                      <Box
                        sx={{
                          width: 200,
                          minWidth: 200,
                          flexShrink: 0,
                          p: 1.5,
                          bgcolor: 'grey.50',
                          borderRight: '1px solid',
                          borderColor: 'divider',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 1.5,
                          position: 'sticky',
                          left: 0,
                          zIndex: 5,
                        }}
                      >
                        <Avatar
                          src={getEmployeePhoto(member.photo || member.full_name)}
                          alt={member.full_name}
                          sx={{
                            width: 36,
                            height: 36,
                            bgcolor: stringToColor(member.full_name || 'User'),
                            fontSize: 14,
                          }}
                        >
                          {(member.full_name || 'U').charAt(0).toUpperCase()}
                        </Avatar>
                        <Box sx={{ flex: 1, overflow: 'hidden' }}>
                          <Typography variant="body2" fontWeight={600} noWrap>
                            {member.full_name || 'Unknown'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {taskCount} task{taskCount !== 1 ? 's' : ''}
                          </Typography>
                        </Box>
                      </Box>

                      {/* Timeline cells container */}
                      <Box
                        onClick={(e) => handleBlankSpaceClick(member, e)}
                        sx={{
                          display: 'flex',
                          position: 'relative',
                          minHeight: rowHeight,
                        }}
                      >
                        {/* Day cells grid */}
                        {dateHeaders.map((date, idx) => {
                          const dayOfWeek = date.getDay();
                          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
                          const todayMatch = isToday(date);
                          
                          return (
                            <Box
                              key={idx}
                              sx={{
                                width: cellWidth,
                                minWidth: cellWidth,
                                minHeight: rowHeight,
                                borderRight: '1px solid',
                                borderColor: 'divider',
                                bgcolor: isWeekend 
                                  ? 'grey.100' 
                                  : todayMatch 
                                    ? 'primary.lighter' 
                                    : 'background.paper',
                              }}
                            />
                          );
                        })}
                        
                        {/* Task bars overlaid on top with proper spacing */}
                        {memberTasks.map((wp, taskIndex) => {
                          const barPos = getBarPosition(wp);
                          if (!barPos) return null;
                          
                          const bgColor = wp.type_color || wp.status_color || '#1976d2';
                          
                          return (
                            <Tooltip 
                              key={wp.wp_uuid}
                              title={
                                dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid
                                  ? (() => {
                                      const dates = getDragDisplayDates();
                                      return dates ? `${dates.start} → ${dates.end}` : `${wp.subject}`;
                                    })()
                                  : (() => {
                                      const groupName = getGroupName(wp);
                                      const groupLabel = groupName ? `[${groupName}] ` : '';
                                      return `${groupLabel}${wp.subject} - ${wp.done_ratio || 0}%`;
                                    })()
                              }
                              open={dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid ? true : undefined}
                            >
                              <Paper
                                elevation={1}
                                data-gantt-bar="true"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!dragState.isDragging) {
                                    setSelectedWP(wp);
                                    setDetailsDrawerOpen(true);
                                  }
                                }}
                                onMouseDown={(e) => handleDragStart(e, wp, 'move')}
                                sx={{
                                  position: 'absolute',
                                  top: 6 + (taskIndex * 44),
                                  left: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid 
                                    ? `${dragState.currentLeft + 4}px` 
                                    : `calc(${barPos.left} + 4px)`,
                                  width: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid 
                                    ? `${dragState.currentWidth - 8}px` 
                                    : `calc(${barPos.width} - 8px)`,
                                  px: 1,
                                  py: 0.5,
                                  bgcolor: bgColor,
                                  color: 'white',
                                  borderRadius: 1,
                                  cursor: dragState.isDragging ? 'grabbing' : 'grab',
                                  overflow: 'visible',
                                  height: 36,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'center',
                                  zIndex: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid ? 100 : 2,
                                  transition: dragState.isDragging ? 'none' : 'all 0.15s ease',
                                  '&:hover': {
                                    filter: 'brightness(0.9)',
                                    transform: 'scale(1.01)',
                                    '& .resize-handle': { opacity: 1 },
                                  },
                                  userSelect: 'none',
                                }}
                              >
                                {/* Left resize handle */}
                                <Box
                                  className="resize-handle"
                                  onMouseDown={(e) => {
                                    e.stopPropagation();
                                    handleDragStart(e, wp, 'resize-start');
                                  }}
                                  sx={{
                                    position: 'absolute',
                                    left: -4,
                                    top: 0,
                                    bottom: 0,
                                    width: 8,
                                    cursor: 'ew-resize',
                                    opacity: 0,
                                    transition: 'opacity 0.2s',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    '&:hover': { opacity: 1 },
                                    '&::before': {
                                      content: '""',
                                      width: 3,
                                      height: 16,
                                      bgcolor: 'rgba(255,255,255,0.8)',
                                      borderRadius: 2,
                                    },
                                  }}
                                />
                                <Typography
                                  variant="caption"
                                  sx={{
                                    fontWeight: 600,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    lineHeight: 1.2,
                                  }}
                                >
                                  {wp.wp_number && `#${wp.wp_number} `}{wp.subject}
                                </Typography>
                                <Typography variant="caption" sx={{ opacity: 0.85, fontSize: 10, lineHeight: 1, display: 'flex', gap: 0.5 }}>
                                  {getGroupName(wp) && (
                                    <span style={{ fontWeight: 600 }}>[{getGroupName(wp)}]</span>
                                  )}
                                  {wp.type_name && <span>{wp.type_name}</span>}
                                </Typography>
                                {/* Right resize handle */}
                                <Box
                                  className="resize-handle"
                                  onMouseDown={(e) => {
                                    e.stopPropagation();
                                    handleDragStart(e, wp, 'resize-end');
                                  }}
                                  sx={{
                                    position: 'absolute',
                                    right: -4,
                                    top: 0,
                                    bottom: 0,
                                    width: 8,
                                    cursor: 'ew-resize',
                                    opacity: 0,
                                    transition: 'opacity 0.2s',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    '&:hover': { opacity: 1 },
                                    '&::before': {
                                      content: '""',
                                      width: 3,
                                      height: 16,
                                      bgcolor: 'rgba(255,255,255,0.8)',
                                      borderRadius: 2,
                                    },
                                  }}
                                />
                              </Paper>
                            </Tooltip>
                          );
                        })}
                      </Box>
                    </Box>
                  );
                })}

                {/* Unassigned Row */}
                {(() => {
                  const unassignedTasks = workPackages.filter(
                    (wp) => !wp.assigned_to_uuid && (wp.start_date || wp.due_date)
                  );
                  const cellWidth = getColumnWidth();
                  
                  if (unassignedTasks.length === 0) return null;
                  
                  const taskCount = unassignedTasks.length;
                  const rowHeight = Math.max(60, taskCount * 44 + 12);
                  
                  return (
                    <Box
                      ref={(ref: HTMLDivElement | null) => {
                        if (ref) memberHeightRefs.current['unassigned'] = ref;
                      }}
                      sx={{
                        display: 'flex',
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                        minHeight: rowHeight,
                      }}
                    >
                      {/* Unassigned cell - sticky left */}
                      <Box
                        sx={{
                          width: 200,
                          minWidth: 200,
                          flexShrink: 0,
                          p: 1.5,
                          bgcolor: 'grey.50',
                          borderRight: '1px solid',
                          borderColor: 'divider',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 1.5,
                          position: 'sticky',
                          left: 0,
                          zIndex: 5,
                        }}
                      >
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            bgcolor: '#9e9e9e',
                            fontSize: 14,
                          }}
                        >
                          ?
                        </Avatar>
                        <Box sx={{ flex: 1, overflow: 'hidden' }}>
                          <Typography variant="body2" fontWeight={600} noWrap>
                            Unassigned
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {taskCount} task{taskCount !== 1 ? 's' : ''}
                          </Typography>
                        </Box>
                      </Box>

                      {/* Timeline cells container */}
                      <Box
                        sx={{
                          display: 'flex',
                          position: 'relative',
                          minHeight: rowHeight,
                        }}
                      >
                        {/* Day cells grid */}
                        {dateHeaders.map((date, idx) => {
                          const dayOfWeek = date.getDay();
                          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
                          const todayMatch = isToday(date);
                          
                          return (
                            <Box
                              key={idx}
                              sx={{
                                width: cellWidth,
                                minWidth: cellWidth,
                                minHeight: rowHeight,
                                borderRight: '1px solid',
                                borderColor: 'divider',
                                bgcolor: isWeekend 
                                  ? 'grey.100' 
                                  : todayMatch 
                                    ? 'primary.lighter' 
                                    : 'background.paper',
                              }}
                            />
                          );
                        })}
                          
                          {/* Task bars overlaid on top */}
                          {unassignedTasks.map((wp, taskIndex) => {
                            const barPos = getBarPosition(wp);
                            if (!barPos) return null;
                            
                            const bgColor = wp.type_color || wp.status_color || '#9e9e9e';
                            
                            return (
                              <Tooltip 
                                key={wp.wp_uuid}
                                title={`${wp.subject} - ${wp.done_ratio || 0}%`}
                              >
                                <Paper
                                  elevation={1}
                                  data-gantt-bar="true"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedWP(wp);
                                    setDetailsDrawerOpen(true);
                                  }}
                                  onMouseDown={(e) => handleDragStart(e, wp, 'move')}
                                  sx={{
                                    position: 'absolute',
                                    top: 6 + (taskIndex * 44),
                                    left: `calc(${barPos.left} + 4px)`,
                                    width: `calc(${barPos.width} - 8px)`,
                                    px: 1,
                                    py: 0.5,
                                    bgcolor: bgColor,
                                    color: 'white',
                                    borderRadius: 1,
                                    cursor: 'grab',
                                    overflow: 'visible',
                                    height: 36,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    zIndex: 2,
                                    transition: 'all 0.15s ease',
                                    '&:hover': {
                                      filter: 'brightness(0.9)',
                                      transform: 'scale(1.01)',
                                      '& .resize-handle': { opacity: 1 },
                                    },
                                    userSelect: 'none',
                                  }}
                                >
                                  {/* Left resize handle */}
                                  <Box
                                    className="resize-handle"
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      handleDragStart(e, wp, 'resize-start');
                                    }}
                                    sx={{
                                      position: 'absolute',
                                      left: -4,
                                      top: 0,
                                      bottom: 0,
                                      width: 8,
                                      cursor: 'ew-resize',
                                      opacity: 0,
                                      transition: 'opacity 0.2s',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      '&:hover': { opacity: 1 },
                                      '&::before': {
                                        content: '""',
                                        width: 3,
                                        height: 16,
                                        bgcolor: 'rgba(255,255,255,0.8)',
                                        borderRadius: 2,
                                      },
                                    }}
                                  />
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      fontWeight: 600,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {wp.wp_number && `#${wp.wp_number} `}{wp.subject}
                                  </Typography>
                                  {wp.type_name && (
                                    <Typography variant="caption" sx={{ opacity: 0.85, fontSize: 10 }}>
                                      {wp.type_name}
                                    </Typography>
                                  )}
                                  {/* Right resize handle */}
                                  <Box
                                    className="resize-handle"
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      handleDragStart(e, wp, 'resize-end');
                                    }}
                                    sx={{
                                      position: 'absolute',
                                      right: -4,
                                      top: 0,
                                      bottom: 0,
                                      width: 8,
                                      cursor: 'ew-resize',
                                      opacity: 0,
                                      transition: 'opacity 0.2s',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      '&:hover': { opacity: 1 },
                                      '&::before': {
                                        content: '""',
                                        width: 3,
                                        height: 16,
                                        bgcolor: 'rgba(255,255,255,0.8)',
                                        borderRadius: 2,
                                      },
                                    }}
                                  />
                                </Paper>
                              </Tooltip>
                            );
                          })}
                        </Box>
                      </Box>
                  );
                })()}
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

      {/* Summary Section - Team Planner Style */}
      {!loading && filteredWorkPackages.filter(wp => wp.start_date || wp.due_date).length > 0 && (
        <Card sx={{ mt: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Summary
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={6} md={3}>
                <Typography variant="body2" color="text.secondary">
                  Assignees
                </Typography>
                <Typography variant="h4">
                  {members.length}
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant="body2" color="text.secondary">
                  Total Work Packages
                </Typography>
                <Typography variant="h4">
                  {filteredWorkPackages.filter(wp => wp.start_date || wp.due_date).length}
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant="body2" color="text.secondary">
                  Total Estimated Hours
                </Typography>
                <Typography variant="h4">
                  {(Array.isArray(filteredWorkPackages) ? filteredWorkPackages.reduce((sum, wp) => sum + (Number(wp.estimated_hours) || 0), 0) : 0).toFixed(1)}h
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant="body2" color="text.secondary">
                  Total Spent Hours
                </Typography>
                <Typography variant="h4">
                  {(Array.isArray(filteredWorkPackages) ? filteredWorkPackages.reduce((sum, wp) => sum + (Number(wp.spent_hours) || 0), 0) : 0).toFixed(1)}h
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Work Package Edit Dialog */}
      {dialogOpen && selectedWorkPackage && (project || selectedWorkPackage.project_uuid) && (
        <WorkPackageDialog
          open={dialogOpen}
          workPackage={selectedWorkPackage}
          project={project || { project_uuid: selectedWorkPackage.project_uuid } as any}
          onClose={(success) => {
            setDialogOpen(false);
            // Always refresh after dialog closes to get latest data
            // This updates both the Gantt bars and the drawer content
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

      {/* Task Assignment Dialog - Opens when clicking blank space in member row */}
      <Dialog
        open={assignDialogOpen}
        onClose={() => setAssignDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { height: '80vh', maxHeight: 700 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Typography variant="h6">
            Plan - Assign Tasks to {assignTargetMember?.full_name || 'Member'}
          </Typography>
          <IconButton onClick={() => setAssignDialogOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        
        <DialogContent dividers sx={{ p: 0 }}>
          {/* Selected count and search */}
          <Box sx={{ px: 2, py: 1.5, bgcolor: '#f5f5f5', borderBottom: '1px solid #ddd' }}>
            <Stack direction="row" spacing={2} alignItems="center">
              {selectedTasksForAssign.length > 0 && (
                <Chip
                  label={`${selectedTasksForAssign.length} selected`}
                  color="primary"
                  size="small"
                  onDelete={() => setSelectedTasksForAssign([])}
                />
              )}
              <Chip label="Open Tasks" size="small" variant="outlined" />
              <Box sx={{ flex: 1 }} />
              <Typography variant="caption" color="text.secondary">
                {unassignedTasks.length} tasks available
              </Typography>
            </Stack>
          </Box>

          {/* Tasks table */}
          <TableContainer sx={{ maxHeight: 'calc(100% - 50px)' }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox" sx={{ bgcolor: 'background.paper' }}>
                    <Checkbox
                      indeterminate={
                        selectedTasksForAssign.length > 0 &&
                        selectedTasksForAssign.length < unassignedTasks.length
                      }
                      checked={
                        unassignedTasks.length > 0 &&
                        selectedTasksForAssign.length === unassignedTasks.length
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedTasksForAssign(unassignedTasks.map((wp) => wp.wp_uuid));
                        } else {
                          setSelectedTasksForAssign([]);
                        }
                      }}
                    />
                  </TableCell>
                  <TableCell sx={{ bgcolor: 'background.paper', fontWeight: 600 }}>Title</TableCell>
                  <TableCell sx={{ bgcolor: 'background.paper', fontWeight: 600 }}>Project</TableCell>
                  <TableCell sx={{ bgcolor: 'background.paper', fontWeight: 600 }}>Assignee</TableCell>
                  <TableCell sx={{ bgcolor: 'background.paper', fontWeight: 600 }}>Status</TableCell>
                  <TableCell sx={{ bgcolor: 'background.paper', fontWeight: 600 }}>Priority</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {assignLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <CircularProgress size={24} />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        Loading tasks...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : unassignedTasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No open tasks available for assignment
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  unassignedTasks.map((wp) => (
                    <TableRow
                      key={wp.wp_uuid}
                      hover
                      selected={selectedTasksForAssign.includes(wp.wp_uuid)}
                      onClick={() => toggleTaskSelection(wp.wp_uuid)}
                      sx={{ cursor: 'pointer' }}
                    >
                      <TableCell padding="checkbox">
                        <Checkbox checked={selectedTasksForAssign.includes(wp.wp_uuid)} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {wp.subject}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {wp.project_name || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          {wp.assigned_to_name ? (
                            <>
                              <Avatar sx={{ width: 20, height: 20, fontSize: '0.6rem' }}>
                                {getInitials(wp.assigned_to_name)}
                              </Avatar>
                              <Typography variant="caption">{wp.assigned_to_name}</Typography>
                            </>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              Unassigned
                            </Typography>
                          )}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={wp.status_name || 'New'}
                          size="small"
                          sx={{
                            fontSize: '0.65rem',
                            height: 20,
                            bgcolor:
                              wp.status_name?.toLowerCase() === 'in progress'
                                ? '#e3f2fd'
                                : wp.status_name?.toLowerCase() === 'new'
                                  ? '#fff3e0'
                                  : '#f5f5f5',
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={wp.priority_name || 'Normal'}
                          size="small"
                          sx={{
                            fontSize: '0.65rem',
                            height: 20,
                            bgcolor: getPriorityColor(wp.priority_name || 'Normal'),
                            color: 'white',
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>

        <DialogActions sx={{ px: 2, py: 1.5, justifyContent: 'space-between' }}>
          <Button
            variant="outlined"
            color="primary"
            onClick={() => setCreateWpFromAssignDialogOpen(true)}
            startIcon={<Iconify icon="solar:add-circle-bold" width={20} />}
          >
            Create Work Package
          </Button>
          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              color="primary"
              disabled={selectedTasksForAssign.length === 0 || assignLoading}
              onClick={handleAssignTasks}
              startIcon={assignLoading ? <CircularProgress size={16} /> : null}
            >
              {assignLoading ? 'Assigning...' : `Select (${selectedTasksForAssign.length})`}
            </Button>
            <Button variant="outlined" color="inherit" onClick={() => setAssignDialogOpen(false)}>
              Close
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>

      {/* Create Work Package Dialog from Assign Dialog */}
      <WorkPackageDialog
        open={createWpFromAssignDialogOpen}
        onClose={(created) => {
          setCreateWpFromAssignDialogOpen(false);
          if (created) {
            fetchGanttData();
            if (project?.project_uuid) {
              openProjectService.getWorkPackages(project.project_uuid, { limit: 100 }).then((res) => {
                if (res?.success) {
                  const unassigned = res.data?.filter((wp: WorkPackage) => !wp.assigned_to_uuid) || [];
                  setUnassignedTasks(unassigned);
                }
              });
            }
          }
        }}
        project={project}
        isGlobalView={isGlobalView || !project}
      />

      {/* Availability Conflict Modal */}
      <TimeSlotConflictModal
        open={timeSlotConflictModalOpen}
        onClose={handleTimeSlotCancel}
        conflicts={timeSlotConflicts}
        freeSlots={timeSlotFreeSlots}
        summary={timeSlotSummary}
        isDayBlocked={timeSlotIsDayBlocked}
        assigneeName={pendingAssignments?.member.full_name || 'Unknown'}
        date={timeSlotConflictDate}
        workPackageSubject={`${pendingAssignments?.wpUuids.length || 0} task(s)`}
        onAssignAnyway={handleTimeSlotAssignAnyway}
        onCancel={handleTimeSlotCancel}
      />

      <AssignmentConflictModal
        open={conflictModalOpen}
        onClose={() => {
          setConflictModalOpen(false);
          setPendingAssignments(null);
          setConflicts([]);
        }}
        conflicts={conflicts}
        assigneeName={pendingAssignments?.member.full_name || 'Unknown'}
        workPackageSubject={`${pendingAssignments?.wpUuids.length || 0} task(s)`}
        onAssignAnyway={handleAssignAnyway}
        onRequestApproval={handleRequestApproval}
      />
    </Box>
  );
};

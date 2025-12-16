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
} from '@mui/material';
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Today as TodayIcon,
  ExpandMore as ExpandMoreIcon,
  ChevronRight as ChevronRightSmallIcon,
  Refresh as RefreshIcon,
  Add as AddIcon,
  Folder as FolderIcon,
  FolderOpen as FolderOpenIcon,
} from '@mui/icons-material';
import {
  openProjectService,
  WorkPackage,
  Project,
  WorkPackageGroup,
} from 'src/services/openProjectService';
import { WorkPackageDrawer } from '../../projects/drawer/WorkPackageDrawer';
import { TimePeriod, DateRange } from '../types';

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

const adjustColorBrightness = (hex: string, percent: number): string => {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min(255, Math.max(0, (num >> 16) + amt));
  const G = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + amt));
  const B = Math.min(255, Math.max(0, (num & 0x0000FF) + amt));
  return `#${(0x1000000 + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
};

const getProjectBarColor = (color: string) => color;
const getGroupBarColor = (color: string) => adjustColorBrightness(color, 30);
const getTaskBarColor = (color: string) => adjustColorBrightness(color, 50);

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

interface ProjectWiseViewProps {
  project?: Project;
  isGlobalView?: boolean;
}

interface ProjectData {
  project: Project;
  workPackageGroups: WorkPackageGroup[];
  workPackages: WorkPackage[];
}

interface DragState {
  isDragging: boolean;
  wp: WorkPackage | null;
  mode: 'move' | 'resize-start' | 'resize-end' | null;
  startX: number;
  initialLeft: number;
  initialWidth: number;
  originalStartDate: Date | null;
  originalDueDate: Date | null;
  currentLeft: number;
  currentWidth: number;
}

export const ProjectWiseView: React.FC<ProjectWiseViewProps> = ({ project, isGlobalView = false }) => {
  const [projectsData, setProjectsData] = useState<ProjectData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedWP, setSelectedWP] = useState<WorkPackage | null>(null);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('month');
  const [baseDate, setBaseDate] = useState<Date>(() => new Date());
  
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    wp: null,
    mode: null,
    startX: 0,
    initialLeft: 0,
    initialWidth: 0,
    originalStartDate: null,
    originalDueDate: null,
    currentLeft: 0,
    currentWidth: 0,
  });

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

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let projectsList: Project[] = [];
      
      if (!isGlobalView && project?.project_uuid) {
        projectsList = [project];
      } else {
        const projectsResponse = await openProjectService.getProjects({ limit: 50, offset: 0 });
        if (projectsResponse?.success) {
          projectsList = projectsResponse.data || [];
        }
      }

      const projectsWithData: ProjectData[] = await Promise.all(
        projectsList.map(async (proj) => {
          const [groupsRes, wpRes] = await Promise.all([
            openProjectService.getWorkPackageGroups({ project_uuid: proj.project_uuid }),
            openProjectService.getWorkPackages(proj.project_uuid, { limit: 200, offset: 0 }),
          ]);

          return {
            project: proj,
            workPackageGroups: groupsRes?.success ? groupsRes.data || [] : [],
            workPackages: wpRes?.success ? wpRes.data || [] : [],
          };
        })
      );

      setProjectsData(projectsWithData);
      
      if (projectsWithData.length > 0) {
        setExpandedProjects(new Set([projectsWithData[0].project.project_uuid]));
      }
    } catch (err) {
      console.error('Error fetching project-wise data:', err);
      setError('Failed to load project data');
    } finally {
      setLoading(false);
    }
  }, [isGlobalView, project?.project_uuid]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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

  const getBarPosition = (wp: WorkPackage) => {
    if (!wp.start_date || !wp.due_date) return null;

    const wpStart = parseLocalDate(wp.start_date);
    const wpEnd = parseLocalDate(wp.due_date);
    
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

  const getProjectDateRange = (projectData: ProjectData): { startDate: Date | null; endDate: Date | null } => {
    const allTasks = projectData.workPackages.filter(wp => wp.start_date && wp.due_date);
    if (allTasks.length === 0) return { startDate: null, endDate: null };
    
    let minStart: Date | null = null;
    let maxEnd: Date | null = null;
    
    allTasks.forEach(wp => {
      const start = parseLocalDate(wp.start_date!);
      const end = parseLocalDate(wp.due_date!);
      if (!minStart || start < minStart) minStart = start;
      if (!maxEnd || end > maxEnd) maxEnd = end;
    });
    
    return { startDate: minStart, endDate: maxEnd };
  };

  const getGroupDateRange = (projectData: ProjectData, groupId: number): { startDate: Date | null; endDate: Date | null } => {
    const groupTasks = projectData.workPackages.filter(
      wp => wp.work_package_group_id === groupId && wp.start_date && wp.due_date
    );
    if (groupTasks.length === 0) return { startDate: null, endDate: null };
    
    let minStart: Date | null = null;
    let maxEnd: Date | null = null;
    
    groupTasks.forEach(wp => {
      const start = parseLocalDate(wp.start_date!);
      const end = parseLocalDate(wp.due_date!);
      if (!minStart || start < minStart) minStart = start;
      if (!maxEnd || end > maxEnd) maxEnd = end;
    });
    
    return { startDate: minStart, endDate: maxEnd };
  };

  const getAggregateBarPosition = (startDate: Date | null, endDate: Date | null) => {
    if (!startDate || !endDate) return null;
    
    if (endDate < dateRange.start || startDate > dateRange.end) return null;

    const wpStartAdjusted = new Date(startDate);
    wpStartAdjusted.setHours(0, 0, 0, 0);
    const clampedStart = wpStartAdjusted < dateRange.start ? dateRange.start : wpStartAdjusted;
    
    const wpEndAdjusted = new Date(endDate);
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

  const handleDragStart = (
    e: React.MouseEvent,
    wp: WorkPackage,
    mode: 'move' | 'resize-start' | 'resize-end'
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const barPosition = getBarPosition(wp);
    if (!barPosition || !wp.start_date || !wp.due_date) return;

    const left = parseFloat(barPosition.left);
    const width = parseFloat(barPosition.width);

    setDragState({
      isDragging: true,
      wp,
      mode,
      startX: e.clientX,
      initialLeft: left,
      initialWidth: width,
      originalStartDate: parseLocalDate(wp.start_date),
      originalDueDate: parseLocalDate(wp.due_date),
      currentLeft: left,
      currentWidth: width,
    });
  };

  const handleDragMove = useCallback(
    (e: MouseEvent) => {
      if (!dragState.isDragging || !dragState.wp) return;

      const deltaX = e.clientX - dragState.startX;
      const columnWidth = getColumnWidth();

      if (dragState.mode === 'move') {
        setDragState((prev) => ({
          ...prev,
          currentLeft: Math.max(0, prev.initialLeft + deltaX),
        }));
      } else if (dragState.mode === 'resize-start') {
        const newLeft = Math.max(0, dragState.initialLeft + deltaX);
        const newWidth = Math.max(columnWidth, dragState.initialWidth - deltaX);
        setDragState((prev) => ({
          ...prev,
          currentLeft: newLeft,
          currentWidth: newWidth,
        }));
      } else if (dragState.mode === 'resize-end') {
        const newWidth = Math.max(columnWidth, dragState.initialWidth + deltaX);
        setDragState((prev) => ({
          ...prev,
          currentWidth: newWidth,
        }));
      }
    },
    [dragState.isDragging, dragState.mode, dragState.startX, dragState.initialLeft, dragState.initialWidth, getColumnWidth]
  );

  const handleDragEnd = useCallback(async () => {
    if (!dragState.isDragging || !dragState.wp) {
      setDragState((prev) => ({ ...prev, isDragging: false, wp: null, mode: null }));
      return;
    }

    const { wp, mode, currentLeft, currentWidth, initialLeft, initialWidth, originalStartDate, originalDueDate } = dragState;
    if (!originalStartDate || !originalDueDate) {
      setDragState((prev) => ({ ...prev, isDragging: false, wp: null, mode: null }));
      return;
    }

    const columnWidth = getColumnWidth();
    let newStartDate = new Date(originalStartDate);
    let newDueDate = new Date(originalDueDate);

    const deltaColumns = Math.round((currentLeft - initialLeft) / columnWidth);
    const endDeltaColumns = Math.round((currentWidth - initialWidth) / columnWidth);

    if (mode === 'move') {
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
    } else if (mode === 'resize-start') {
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
    } else if (mode === 'resize-end') {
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

    setDragState((prev) => ({ ...prev, isDragging: false, wp: null, mode: null }));

    const formatDate = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    try {
      await openProjectService.updateWorkPackage(wp.project_id.toString(), wp.wp_uuid, {
        start_date: formatDate(newStartDate),
        due_date: formatDate(newDueDate),
      });
      await fetchData();
    } catch (error) {
      console.error('Failed to update work package dates:', error);
    }
  }, [dragState, getColumnWidth, timePeriod, fetchData]);

  useEffect(() => {
    if (dragState.isDragging) {
      window.addEventListener('mousemove', handleDragMove);
      window.addEventListener('mouseup', handleDragEnd);
      document.body.style.cursor = dragState.mode === 'move' ? 'grabbing' : 'ew-resize';

      return () => {
        window.removeEventListener('mousemove', handleDragMove);
        window.removeEventListener('mouseup', handleDragEnd);
        document.body.style.cursor = '';
      };
    }
  }, [dragState.isDragging, handleDragMove, handleDragEnd, dragState.mode]);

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

  const toggleProject = (projectUuid: string) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(projectUuid)) {
        next.delete(projectUuid);
      } else {
        next.add(projectUuid);
      }
      return next;
    });
  };

  const toggleGroup = (groupUuid: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupUuid)) {
        next.delete(groupUuid);
      } else {
        next.add(groupUuid);
      }
      return next;
    });
  };

  const handleBarClick = (wp: WorkPackage) => {
    setSelectedWP(wp);
    setDetailsDrawerOpen(true);
  };

  const getTasksForGroup = (projectData: ProjectData, groupId: number | null): WorkPackage[] => {
    return projectData.workPackages.filter((wp) => {
      if (groupId === null) {
        return !wp.work_package_group_id;
      }
      return wp.work_package_group_id === groupId;
    });
  };

  const columnWidth = getColumnWidth();
  const timelineWidth = dateHeaders.length * columnWidth;
  const leftPanelWidth = 300;
  const rowHeight = 40;

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        {error}
      </Alert>
    );
  }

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

  return (
    <Box>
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

          <IconButton onClick={fetchData} size="small">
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

          <Box sx={{ overflowY: 'auto', maxHeight: 600 }}>
            {projectsData.map((projectData) => {
              const isProjectExpanded = expandedProjects.has(projectData.project.project_uuid);
              const projectColor = stringToColor(projectData.project.name || 'Project');
              
              return (
                <Box key={projectData.project.project_uuid}>
                  <Box
                    onClick={() => toggleProject(projectData.project.project_uuid)}
                    sx={{
                      height: rowHeight,
                      display: 'flex',
                      alignItems: 'center',
                      px: 1,
                      cursor: 'pointer',
                      bgcolor: 'action.hover',
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                      '&:hover': { bgcolor: 'action.selected' },
                    }}
                  >
                    <IconButton size="small" sx={{ mr: 0.5 }}>
                      {isProjectExpanded ? <ExpandMoreIcon /> : <ChevronRightSmallIcon />}
                    </IconButton>
                    <Tooltip title={`Project: ${projectData.project.name}`}>
                      <Avatar
                        sx={{
                          width: 22,
                          height: 22,
                          fontSize: '0.7rem',
                          mr: 1,
                          bgcolor: projectColor,
                        }}
                      >
                        {(projectData.project.name || 'P').charAt(0).toUpperCase()}
                      </Avatar>
                    </Tooltip>
                    <Typography variant="body2" fontWeight={600} noWrap sx={{ flex: 1, fontSize: '0.85rem' }}>
                      {projectData.project.name}
                    </Typography>
                    <Chip
                      label={`${projectData.workPackages.length} tasks`}
                      size="small"
                      sx={{ height: 20, fontSize: '0.7rem' }}
                    />
                  </Box>

                  <Collapse in={isProjectExpanded}>
                    {projectData.workPackageGroups.map((group) => {
                      const isGroupExpanded = expandedGroups.has(group.group_uuid);
                      const groupTasks = getTasksForGroup(projectData, group.id);
                      
                      return (
                        <Box key={group.group_uuid}>
                          <Box
                            onClick={() => toggleGroup(group.group_uuid)}
                            sx={{
                              height: rowHeight,
                              display: 'flex',
                              alignItems: 'center',
                              pl: 4,
                              pr: 1,
                              cursor: 'pointer',
                              borderBottom: '1px solid',
                              borderColor: 'divider',
                              '&:hover': { bgcolor: 'action.hover' },
                            }}
                          >
                            <IconButton size="small" sx={{ mr: 0.5 }}>
                              {isGroupExpanded ? <ExpandMoreIcon /> : <ChevronRightSmallIcon />}
                            </IconButton>
                            {isGroupExpanded ? (
                              <FolderOpenIcon sx={{ fontSize: 18, color: group.color || 'primary.main', mr: 0.5 }} />
                            ) : (
                              <FolderIcon sx={{ fontSize: 18, color: group.color || 'primary.main', mr: 0.5 }} />
                            )}
                            {group.created_by_name && (
                              <Tooltip title={`Manager: ${group.created_by_name}`}>
                                <Avatar
                                  sx={{
                                    width: 20,
                                    height: 20,
                                    fontSize: '0.65rem',
                                    mr: 0.5,
                                    bgcolor: stringToColor(group.created_by_name),
                                  }}
                                >
                                  {group.created_by_name.charAt(0).toUpperCase()}
                                </Avatar>
                              </Tooltip>
                            )}
                            <Typography variant="body2" noWrap sx={{ flex: 1, fontSize: '0.85rem' }}>
                              {group.name}
                            </Typography>
                            <Chip
                              label={groupTasks.length}
                              size="small"
                              sx={{ height: 18, fontSize: '0.65rem', minWidth: 24 }}
                            />
                          </Box>

                          <Collapse in={isGroupExpanded}>
                            {groupTasks.map((wp) => {
                              const hasDates = wp.start_date && wp.due_date;
                              const assigneeName = wp.assigned_to_name || 'Unassigned';
                              const assigneeInitial = assigneeName.charAt(0).toUpperCase();
                              return (
                                <Box
                                  key={wp.wp_uuid}
                                  onClick={() => handleBarClick(wp)}
                                  sx={{
                                    height: rowHeight,
                                    display: 'flex',
                                    alignItems: 'center',
                                    pl: 6,
                                    pr: 1,
                                    cursor: 'pointer',
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                    '&:hover': { bgcolor: 'action.hover' },
                                  }}
                                >
                                  <Tooltip title={assigneeName}>
                                    <Avatar
                                      src={wp.assigned_to_photo || undefined}
                                      sx={{
                                        width: 22,
                                        height: 22,
                                        fontSize: '0.7rem',
                                        mr: 1,
                                        bgcolor: wp.assigned_to_photo ? 'transparent' : stringToColor(assigneeName),
                                      }}
                                    >
                                      {!wp.assigned_to_photo && assigneeInitial}
                                    </Avatar>
                                  </Tooltip>
                                  <Typography variant="body2" noWrap sx={{ flex: 1, fontSize: '0.8rem' }}>
                                    {wp.subject}
                                  </Typography>
                                  {!hasDates && (
                                    <Chip
                                      label="No dates"
                                      size="small"
                                      variant="outlined"
                                      sx={{ height: 18, fontSize: '0.6rem', color: 'text.disabled' }}
                                    />
                                  )}
                                </Box>
                              );
                            })}
                          </Collapse>
                        </Box>
                      );
                    })}

                    {(() => {
                      const ungroupedTasks = getTasksForGroup(projectData, null);
                      if (ungroupedTasks.length === 0) return null;
                      
                      const isUngroupedExpanded = expandedGroups.has(`ungrouped-${projectData.project.project_uuid}`);
                      
                      return (
                        <Box>
                          <Box
                            onClick={() => toggleGroup(`ungrouped-${projectData.project.project_uuid}`)}
                            sx={{
                              height: rowHeight,
                              display: 'flex',
                              alignItems: 'center',
                              pl: 4,
                              pr: 1,
                              cursor: 'pointer',
                              borderBottom: '1px solid',
                              borderColor: 'divider',
                              '&:hover': { bgcolor: 'action.hover' },
                            }}
                          >
                            <IconButton size="small" sx={{ mr: 0.5 }}>
                              {isUngroupedExpanded ? <ExpandMoreIcon /> : <ChevronRightSmallIcon />}
                            </IconButton>
                            <FolderIcon sx={{ fontSize: 18, color: 'text.secondary', mr: 1 }} />
                            <Typography variant="body2" color="text.secondary" noWrap sx={{ flex: 1 }}>
                              Ungrouped Tasks
                            </Typography>
                            <Chip
                              label={ungroupedTasks.length}
                              size="small"
                              sx={{ height: 18, fontSize: '0.65rem', minWidth: 24 }}
                            />
                          </Box>

                          <Collapse in={isUngroupedExpanded}>
                            {ungroupedTasks.map((wp) => {
                              const hasDates = wp.start_date && wp.due_date;
                              const assigneeName = wp.assigned_to_name || 'Unassigned';
                              const assigneeInitial = assigneeName.charAt(0).toUpperCase();
                              return (
                                <Box
                                  key={wp.wp_uuid}
                                  onClick={() => handleBarClick(wp)}
                                  sx={{
                                    height: rowHeight,
                                    display: 'flex',
                                    alignItems: 'center',
                                    pl: 6,
                                    pr: 1,
                                    cursor: 'pointer',
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                    '&:hover': { bgcolor: 'action.hover' },
                                  }}
                                >
                                  <Tooltip title={assigneeName}>
                                    <Avatar
                                      src={wp.assigned_to_photo || undefined}
                                      sx={{
                                        width: 22,
                                        height: 22,
                                        fontSize: '0.7rem',
                                        mr: 1,
                                        bgcolor: wp.assigned_to_photo ? 'transparent' : stringToColor(assigneeName),
                                      }}
                                    >
                                      {!wp.assigned_to_photo && assigneeInitial}
                                    </Avatar>
                                  </Tooltip>
                                  <Typography variant="body2" noWrap sx={{ flex: 1, fontSize: '0.8rem' }}>
                                    {wp.subject}
                                  </Typography>
                                  {!hasDates && (
                                    <Chip
                                      label="No dates"
                                      size="small"
                                      variant="outlined"
                                      sx={{ height: 18, fontSize: '0.6rem', color: 'text.disabled' }}
                                    />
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

            <Box sx={{ maxHeight: 600, overflowY: 'auto' }}>
              {projectsData.map((projectData) => {
                const isProjectExpanded = expandedProjects.has(projectData.project.project_uuid);
                const projectColor = stringToColor(projectData.project.name || 'Project');
                
                return (
                  <Box key={projectData.project.project_uuid}>
                    {(() => {
                      const projectDates = getProjectDateRange(projectData);
                      const projectBarPosition = getAggregateBarPosition(projectDates.startDate, projectDates.endDate);
                      
                      return (
                        <Box
                          sx={{
                            height: rowHeight,
                            position: 'relative',
                            bgcolor: 'action.hover',
                            borderBottom: '1px solid',
                            borderColor: 'divider',
                          }}
                        >
                          {dateHeaders.map((date, idx) => (
                            <Box
                              key={idx}
                              sx={{
                                position: 'absolute',
                                left: idx * columnWidth,
                                width: columnWidth,
                                height: '100%',
                                borderRight: '1px solid',
                                borderColor: 'divider',
                                bgcolor: isToday(date) ? 'rgba(25, 118, 210, 0.1)' : isWeekend(date) ? 'action.hover' : 'transparent',
                              }}
                            />
                          ))}
                          
                          {projectBarPosition && (
                            <Tooltip title={`${projectData.project.name} (${projectData.workPackages.length} tasks)`}>
                              <Box
                                sx={{
                                  position: 'absolute',
                                  top: 6,
                                  left: projectBarPosition.left,
                                  width: projectBarPosition.width,
                                  height: rowHeight - 12,
                                  bgcolor: getProjectBarColor(projectColor),
                                  borderRadius: 1,
                                  border: '2px solid',
                                  borderColor: projectColor,
                                  display: 'flex',
                                  alignItems: 'center',
                                  px: 1,
                                  overflow: 'hidden',
                                  zIndex: 2,
                                  opacity: 0.9,
                                  '&:hover': {
                                    opacity: 1,
                                    boxShadow: 2,
                                  },
                                }}
                              >
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: 'white',
                                    fontWeight: 600,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    textShadow: '0 1px 2px rgba(0,0,0,0.5)',
                                  }}
                                >
                                  {projectData.project.name}
                                </Typography>
                              </Box>
                            </Tooltip>
                          )}
                        </Box>
                      );
                    })()}

                    <Collapse in={isProjectExpanded}>
                      {projectData.workPackageGroups.map((group) => {
                        const isGroupExpanded = expandedGroups.has(group.group_uuid);
                        const groupTasks = getTasksForGroup(projectData, group.id);
                        const groupColor = group.color || projectColor;
                        const groupDates = getGroupDateRange(projectData, group.id);
                        const groupBarPosition = getAggregateBarPosition(groupDates.startDate, groupDates.endDate);
                        
                        return (
                          <Box key={group.group_uuid}>
                            <Box
                              sx={{
                                height: rowHeight,
                                position: 'relative',
                                borderBottom: '1px solid',
                                borderColor: 'divider',
                              }}
                            >
                              {dateHeaders.map((date, idx) => (
                                <Box
                                  key={idx}
                                  sx={{
                                    position: 'absolute',
                                    left: idx * columnWidth,
                                    width: columnWidth,
                                    height: '100%',
                                    borderRight: '1px solid',
                                    borderColor: 'divider',
                                    bgcolor: isToday(date) ? 'rgba(25, 118, 210, 0.1)' : isWeekend(date) ? 'action.hover' : 'transparent',
                                  }}
                                />
                              ))}
                              
                              {groupBarPosition && (
                                <Tooltip title={`${group.name} (${groupTasks.length} tasks)`}>
                                  <Box
                                    sx={{
                                      position: 'absolute',
                                      top: 6,
                                      left: groupBarPosition.left,
                                      width: groupBarPosition.width,
                                      height: rowHeight - 12,
                                      bgcolor: getGroupBarColor(groupColor),
                                      borderRadius: 1,
                                      border: '1.5px solid',
                                      borderColor: groupColor,
                                      display: 'flex',
                                      alignItems: 'center',
                                      px: 1,
                                      overflow: 'hidden',
                                      zIndex: 2,
                                      opacity: 0.85,
                                      '&:hover': {
                                        opacity: 1,
                                        boxShadow: 2,
                                      },
                                    }}
                                  >
                                    <Typography
                                      variant="caption"
                                      sx={{
                                        color: 'white',
                                        fontWeight: 500,
                                        fontSize: '0.7rem',
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        textShadow: '0 1px 2px rgba(0,0,0,0.5)',
                                      }}
                                    >
                                      {group.name}
                                    </Typography>
                                  </Box>
                                </Tooltip>
                              )}
                            </Box>

                            <Collapse in={isGroupExpanded}>
                              {groupTasks.map((wp) => {
                                const barPosition = getBarPosition(wp);
                                const taskColor = getTaskBarColor(groupColor);
                                
                                return (
                                  <Box
                                    key={wp.wp_uuid}
                                    sx={{
                                      height: rowHeight,
                                      position: 'relative',
                                      borderBottom: '1px solid',
                                      borderColor: 'divider',
                                    }}
                                  >
                                    {dateHeaders.map((date, idx) => (
                                      <Box
                                        key={idx}
                                        sx={{
                                          position: 'absolute',
                                          left: idx * columnWidth,
                                          width: columnWidth,
                                          height: '100%',
                                          borderRight: '1px solid',
                                          borderColor: 'divider',
                                          bgcolor: isToday(date) ? 'rgba(25, 118, 210, 0.1)' : isWeekend(date) ? 'action.hover' : 'transparent',
                                        }}
                                      />
                                    ))}
                                    
                                    {barPosition && (
                                      <Tooltip 
                                        title={`${wp.subject} (${wp.start_date} - ${wp.due_date})`}
                                        open={dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid ? false : undefined}
                                      >
                                        <Box
                                          onClick={(e) => {
                                            if (!dragState.isDragging) {
                                              handleBarClick(wp);
                                            }
                                          }}
                                          onMouseDown={(e) => handleDragStart(e, wp, 'move')}
                                          sx={{
                                            position: 'absolute',
                                            top: 4,
                                            left: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid 
                                              ? `${dragState.currentLeft}px` 
                                              : barPosition.left,
                                            width: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid 
                                              ? `${dragState.currentWidth}px` 
                                              : barPosition.width,
                                            height: rowHeight - 8,
                                            bgcolor: taskColor,
                                            borderRadius: 1,
                                            border: '1px solid',
                                            borderColor: groupColor,
                                            cursor: dragState.isDragging ? 'grabbing' : 'grab',
                                            display: 'flex',
                                            alignItems: 'center',
                                            px: 1,
                                            overflow: 'hidden',
                                            zIndex: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid ? 100 : 2,
                                            transition: dragState.isDragging ? 'none' : 'all 0.15s ease',
                                            '&:hover': {
                                              opacity: 0.9,
                                              boxShadow: 2,
                                              '& .resize-handle': { opacity: 1 },
                                            },
                                          }}
                                        >
                                          <Box
                                            className="resize-handle"
                                            onMouseDown={(e) => {
                                              e.stopPropagation();
                                              handleDragStart(e, wp, 'resize-start');
                                            }}
                                            sx={{
                                              position: 'absolute',
                                              left: 0,
                                              top: 0,
                                              width: 8,
                                              height: '100%',
                                              cursor: 'ew-resize',
                                              opacity: 0,
                                              bgcolor: 'rgba(255,255,255,0.3)',
                                              borderRadius: '4px 0 0 4px',
                                            }}
                                          />
                                          <Typography
                                            variant="caption"
                                            sx={{
                                              color: 'white',
                                              fontWeight: 500,
                                              whiteSpace: 'nowrap',
                                              overflow: 'hidden',
                                              textOverflow: 'ellipsis',
                                              flex: 1,
                                              textAlign: 'center',
                                            }}
                                          >
                                            {wp.subject}
                                          </Typography>
                                          <Box
                                            className="resize-handle"
                                            onMouseDown={(e) => {
                                              e.stopPropagation();
                                              handleDragStart(e, wp, 'resize-end');
                                            }}
                                            sx={{
                                              position: 'absolute',
                                              right: 0,
                                              top: 0,
                                              width: 8,
                                              height: '100%',
                                              cursor: 'ew-resize',
                                              opacity: 0,
                                              bgcolor: 'rgba(255,255,255,0.3)',
                                              borderRadius: '0 4px 4px 0',
                                            }}
                                          />
                                        </Box>
                                      </Tooltip>
                                    )}
                                  </Box>
                                );
                              })}
                            </Collapse>
                          </Box>
                        );
                      })}

                      {(() => {
                        const ungroupedTasks = getTasksForGroup(projectData, null);
                        if (ungroupedTasks.length === 0) return null;
                        
                        const isUngroupedExpanded = expandedGroups.has(`ungrouped-${projectData.project.project_uuid}`);
                        
                        return (
                          <Box>
                            <Box
                              sx={{
                                height: rowHeight,
                                position: 'relative',
                                borderBottom: '1px solid',
                                borderColor: 'divider',
                              }}
                            >
                              {dateHeaders.map((date, idx) => (
                                <Box
                                  key={idx}
                                  sx={{
                                    position: 'absolute',
                                    left: idx * columnWidth,
                                    width: columnWidth,
                                    height: '100%',
                                    borderRight: '1px solid',
                                    borderColor: 'divider',
                                    bgcolor: isToday(date) ? 'rgba(25, 118, 210, 0.1)' : isWeekend(date) ? 'action.hover' : 'transparent',
                                  }}
                                />
                              ))}
                            </Box>

                            <Collapse in={isUngroupedExpanded}>
                              {ungroupedTasks.map((wp) => {
                                const barPosition = getBarPosition(wp);
                                const ungroupedTaskColor = getTaskBarColor(projectColor);
                                
                                return (
                                  <Box
                                    key={wp.wp_uuid}
                                    sx={{
                                      height: rowHeight,
                                      position: 'relative',
                                      borderBottom: '1px solid',
                                      borderColor: 'divider',
                                    }}
                                  >
                                    {dateHeaders.map((date, idx) => (
                                      <Box
                                        key={idx}
                                        sx={{
                                          position: 'absolute',
                                          left: idx * columnWidth,
                                          width: columnWidth,
                                          height: '100%',
                                          borderRight: '1px solid',
                                          borderColor: 'divider',
                                          bgcolor: isToday(date) ? 'rgba(25, 118, 210, 0.1)' : isWeekend(date) ? 'action.hover' : 'transparent',
                                        }}
                                      />
                                    ))}
                                    
                                    {barPosition && (
                                      <Tooltip 
                                        title={`${wp.subject} (${wp.start_date} - ${wp.due_date})`}
                                        open={dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid ? false : undefined}
                                      >
                                        <Box
                                          onClick={(e) => {
                                            if (!dragState.isDragging) {
                                              handleBarClick(wp);
                                            }
                                          }}
                                          onMouseDown={(e) => handleDragStart(e, wp, 'move')}
                                          sx={{
                                            position: 'absolute',
                                            top: 4,
                                            left: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid 
                                              ? `${dragState.currentLeft}px` 
                                              : barPosition.left,
                                            width: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid 
                                              ? `${dragState.currentWidth}px` 
                                              : barPosition.width,
                                            height: rowHeight - 8,
                                            bgcolor: ungroupedTaskColor,
                                            borderRadius: 1,
                                            border: '1px solid',
                                            borderColor: projectColor,
                                            cursor: dragState.isDragging ? 'grabbing' : 'grab',
                                            display: 'flex',
                                            alignItems: 'center',
                                            px: 1,
                                            overflow: 'hidden',
                                            zIndex: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid ? 100 : 2,
                                            transition: dragState.isDragging ? 'none' : 'all 0.15s ease',
                                            '&:hover': {
                                              opacity: 0.9,
                                              boxShadow: 2,
                                              '& .resize-handle': { opacity: 1 },
                                            },
                                          }}
                                        >
                                          <Box
                                            className="resize-handle"
                                            onMouseDown={(e) => {
                                              e.stopPropagation();
                                              handleDragStart(e, wp, 'resize-start');
                                            }}
                                            sx={{
                                              position: 'absolute',
                                              left: 0,
                                              top: 0,
                                              width: 8,
                                              height: '100%',
                                              cursor: 'ew-resize',
                                              opacity: 0,
                                              bgcolor: 'rgba(255,255,255,0.3)',
                                              borderRadius: '4px 0 0 4px',
                                            }}
                                          />
                                          <Typography
                                            variant="caption"
                                            sx={{
                                              color: 'white',
                                              fontWeight: 500,
                                              whiteSpace: 'nowrap',
                                              overflow: 'hidden',
                                              textOverflow: 'ellipsis',
                                              flex: 1,
                                              textAlign: 'center',
                                            }}
                                          >
                                            {wp.subject}
                                          </Typography>
                                          <Box
                                            className="resize-handle"
                                            onMouseDown={(e) => {
                                              e.stopPropagation();
                                              handleDragStart(e, wp, 'resize-end');
                                            }}
                                            sx={{
                                              position: 'absolute',
                                              right: 0,
                                              top: 0,
                                              width: 8,
                                              height: '100%',
                                              cursor: 'ew-resize',
                                              opacity: 0,
                                              bgcolor: 'rgba(255,255,255,0.3)',
                                              borderRadius: '0 4px 4px 0',
                                            }}
                                          />
                                        </Box>
                                      </Tooltip>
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

      {selectedWP && (
        <WorkPackageDrawer
          open={detailsDrawerOpen}
          onClose={() => {
            setDetailsDrawerOpen(false);
            setSelectedWP(null);
          }}
          workPackage={selectedWP}
          onUpdate={fetchData}
        />
      )}
    </Box>
  );
};

export default ProjectWiseView;

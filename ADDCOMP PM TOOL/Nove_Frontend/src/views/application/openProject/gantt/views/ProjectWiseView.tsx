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
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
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
  MoreVert as MoreVertIcon,
  Visibility as VisibilityIcon,
  Delete as DeleteIcon,
  Share as ShareIcon,
} from '@mui/icons-material';
import {
  openProjectService,
  WorkPackage,
  Project,
  WorkPackageGroup,
} from 'src/services/openProjectService';
import { WorkPackageDrawer } from '../../projects/drawer/WorkPackageDrawer';
import { TimePeriod, DateRange } from '../types';
import { getEmployeePhoto } from 'src/utils/get-employee-photo';
import { stringToColor, getColorFamily } from 'src/utils/projectColors';
import { ShareResourceDialog } from 'src/components/client-portal';
import { useSnackbar } from 'notistack';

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
  project: 52,
  workPackage: 44,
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

interface ProjectWiseViewProps {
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

type MenuItemType = 'project' | 'work_package' | 'task' | 'sub_task';

interface ContextMenuItem {
  type: MenuItemType;
  data: Project | WorkPackageGroup | WorkPackage;
  projectUuid?: string;
}

export const ProjectWiseView: React.FC<ProjectWiseViewProps> = ({ 
  project, 
  isGlobalView = false,
  searchByProject = '',
  searchByWorkPackage = '',
  searchByTask = '',
  searchBySubTask = '',
  filterValues = {},
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const { enqueueSnackbar } = useSnackbar();
  
  const [projectsData, setProjectsData] = useState<ProjectData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedWP, setSelectedWP] = useState<WorkPackage | null>(null);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const [subTasksMap, setSubTasksMap] = useState<Record<string, WorkPackage[]>>({});
  const [loadingSubTasks, setLoadingSubTasks] = useState<Set<string>>(new Set());
  
  const [contextMenuAnchor, setContextMenuAnchor] = useState<null | HTMLElement>(null);
  const [contextMenuItem, setContextMenuItem] = useState<ContextMenuItem | null>(null);
  
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<ContextMenuItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareItem, setShareItem] = useState<{ type: MenuItemType; uuid: string; name: string } | null>(null);

  const filteredProjectsData = useMemo(() => {
    return projectsData
      .filter(pd => {
        if (searchByProject && !pd.project.name.toLowerCase().includes(searchByProject.toLowerCase())) {
          return false;
        }
        return true;
      })
      .map(pd => ({
        ...pd,
        workPackages: pd.workPackages.filter(wp => {
          const wpName = wp.subject || '';
          const priority = wp.priority_name || '';
          const status = wp.status_name || '';
          const assigneeUuid = wp.assigned_to_uuid || '';
          const collaborators = (wp as any).collaborator_uuids || [];
          const startDate = wp.start_date;
          const dueDate = wp.due_date;

          const wpType = ((wp as any).type_name || '').toLowerCase();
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
        }),
      }))
      .filter(pd => pd.workPackages.length > 0 || !searchByProject);
  }, [projectsData, searchByProject, searchByWorkPackage, searchByTask, searchBySubTask, filterValues]);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const leftPanelScrollRef = useRef<HTMLDivElement>(null);
  const rightPanelScrollRef = useRef<HTMLDivElement>(null);
  const isScrollingSyncedRef = useRef(false);
  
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
        projectsList.map(async (proj, index) => {
          const [groupsRes, wpRes] = await Promise.all([
            openProjectService.getWorkPackageGroups({ project_uuid: proj.project_uuid }),
            openProjectService.getWorkPackages(proj.project_uuid!, { limit: 200, offset: 0 }),
          ]);

          let projectWithColor = proj;
          if (!proj.color && proj.project_uuid) {
            const generatedColor = stringToColor(proj.name || `Project ${index}`);
            try {
              await openProjectService.updateProject(proj.project_uuid, { color: generatedColor });
              projectWithColor = { ...proj, color: generatedColor };
              console.log(`🎨 [GANTT] Saved color ${generatedColor} for project: ${proj.name}`);
            } catch (err) {
              console.warn('Failed to save project color:', err);
              projectWithColor = { ...proj, color: generatedColor };
            }
          }

          return {
            project: projectWithColor,
            workPackageGroups: groupsRes?.success ? groupsRes.data || [] : [],
            workPackages: wpRes?.success ? wpRes.data || [] : [],
          };
        })
      );

      setProjectsData(projectsWithData);
      
      if (projectsWithData.length > 0 && projectsWithData[0].project.project_uuid) {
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
      await openProjectService.updateWorkPackage(wp.wp_uuid, {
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

  const handleBarClick = (wp: WorkPackage) => {
    setSelectedWP(wp);
    setDetailsDrawerOpen(true);
  };

  const handleContextMenuOpen = (event: React.MouseEvent<HTMLElement>, item: ContextMenuItem) => {
    event.stopPropagation();
    setContextMenuAnchor(event.currentTarget);
    setContextMenuItem(item);
  };

  const handleContextMenuClose = () => {
    setContextMenuAnchor(null);
    setContextMenuItem(null);
  };

  const handleShowDetails = () => {
    if (!contextMenuItem) return;
    if (contextMenuItem.type === 'task' || contextMenuItem.type === 'sub_task') {
      setSelectedWP(contextMenuItem.data as WorkPackage);
      setDetailsDrawerOpen(true);
    } else if (contextMenuItem.type === 'work_package') {
      const group = contextMenuItem.data as WorkPackageGroup;
      const projectData = filteredProjectsData.find(pd => pd.project.project_uuid === contextMenuItem.projectUuid);
      const firstTask = projectData?.workPackages.find(wp => wp.work_package_group_id === group.id);
      if (firstTask) {
        setSelectedWP(firstTask);
        setDetailsDrawerOpen(true);
      }
    }
    handleContextMenuClose();
  };

  const handleDeleteClick = () => {
    if (!contextMenuItem) return;
    setDeleteItem(contextMenuItem);
    setDeleteDialogOpen(true);
    handleContextMenuClose();
  };

  const handleDeleteConfirm = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      if (deleteItem.type === 'project') {
        const proj = deleteItem.data as Project;
        await openProjectService.deleteProject(proj.project_uuid || '');
        enqueueSnackbar('Project deleted successfully', { variant: 'success' });
      } else if (deleteItem.type === 'work_package') {
        const group = deleteItem.data as WorkPackageGroup;
        await openProjectService.deleteWorkPackageGroup(group.group_uuid);
        enqueueSnackbar('Work package deleted successfully', { variant: 'success' });
      } else if (deleteItem.type === 'task') {
        const wp = deleteItem.data as WorkPackage;
        await openProjectService.deleteWorkPackage(wp.wp_uuid || '');
        enqueueSnackbar('Task deleted successfully', { variant: 'success' });
      } else if (deleteItem.type === 'sub_task') {
        const wp = deleteItem.data as WorkPackage;
        await openProjectService.deleteSubTask(wp.wp_uuid || '');
        enqueueSnackbar('Sub-task deleted successfully', { variant: 'success' });
      }
      fetchData();
    } catch (err) {
      console.error('Delete error:', err);
      enqueueSnackbar('Failed to delete item', { variant: 'error' });
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
      setDeleteItem(null);
    }
  };

  const handleShareClick = () => {
    if (!contextMenuItem) return;
    let uuid = '';
    let name = '';
    if (contextMenuItem.type === 'project') {
      const proj = contextMenuItem.data as Project;
      uuid = proj.project_uuid || '';
      name = proj.name || '';
    } else if (contextMenuItem.type === 'work_package') {
      const group = contextMenuItem.data as WorkPackageGroup;
      uuid = group.group_uuid;
      name = group.name;
    } else {
      const wp = contextMenuItem.data as WorkPackage;
      uuid = wp.wp_uuid || '';
      name = wp.subject || '';
    }
    setShareItem({ type: contextMenuItem.type, uuid, name });
    setShareDialogOpen(true);
    handleContextMenuClose();
  };

  const toggleTask = async (taskUuid: string) => {
    const isExpanded = expandedTasks.has(taskUuid);
    if (isExpanded) {
      setExpandedTasks(prev => {
        const next = new Set(prev);
        next.delete(taskUuid);
        return next;
      });
    } else {
      setExpandedTasks(prev => {
        const next = new Set(prev);
        next.add(taskUuid);
        return next;
      });
      if (!subTasksMap[taskUuid]) {
        setLoadingSubTasks(prev => new Set(prev).add(taskUuid));
        try {
          const response = await openProjectService.getSubTasks(taskUuid);
          if (response.success && response.data) {
            setSubTasksMap(prev => ({ ...prev, [taskUuid]: response.data || [] }));
          }
        } catch (err) {
          console.error('Failed to fetch sub-tasks:', err);
        } finally {
          setLoadingSubTasks(prev => {
            const next = new Set(prev);
            next.delete(taskUuid);
            return next;
          });
        }
      }
    }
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

          <Box 
            ref={leftPanelScrollRef}
            onScroll={handleLeftPanelScroll}
            sx={{ overflowY: 'auto', maxHeight: 600 }}
          >
            {filteredProjectsData.map((projectData) => {
              const projectUuid = projectData.project.project_uuid || '';
              const isProjectExpanded = expandedProjects.has(projectUuid);
              const colorFamily = getColorFamily(projectData.project.color || stringToColor(projectData.project.name || 'Project'));
              const wpCount = projectData.workPackageGroups.length;
              const taskCount = projectData.workPackages.length;
              
              return (
                <Box key={projectUuid}>
                  <Box
                    onClick={() => toggleProject(projectUuid)}
                    sx={{
                      height: ROW_HEIGHTS.project,
                      display: 'flex',
                      alignItems: 'center',
                      px: 1.5,
                      cursor: 'pointer',
                      bgcolor: 'rgba(255,255,255,0.01)',
                      borderBottom: '1px solid',
                      borderColor: 'divider',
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
                    <IconButton
                      size="small"
                      onClick={(e) => handleContextMenuOpen(e, { type: 'project', data: projectData.project })}
                      sx={{ mr: 0.5, p: 0.25 }}
                    >
                      <MoreVertIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" fontWeight={700} noWrap sx={{ fontSize: '0.875rem' }}>
                          {projectData.project.name}
                        </Typography>
                        <Chip
                          label={`${taskCount} tasks`}
                          size="small"
                          sx={{ 
                            height: 20, 
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            bgcolor: colorFamily.task,
                            color: colorFamily.taskText,
                            borderRadius: '10px',
                            '& .MuiChip-label': { px: 1.25 },
                          }}
                        />
                      </Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>
                        {projectData.project.start_date && projectData.project.due_date 
                          ? `${new Date(projectData.project.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${new Date(projectData.project.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                          : 'No dates set'}
                      </Typography>
                    </Box>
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
                            <IconButton
                              size="small"
                              onClick={(e) => handleContextMenuOpen(e, { type: 'work_package', data: group, projectUuid })}
                              sx={{ mr: 0.5, p: 0.25 }}
                            >
                              <MoreVertIcon sx={{ fontSize: 14 }} />
                            </IconButton>
                            <Typography variant="body2" fontWeight={600} noWrap sx={{ fontSize: '0.8rem', flex: 1 }}>
                              {group.name}
                            </Typography>
                            <Button
                              size="small"
                              variant="outlined"
                              sx={{ 
                                minWidth: 'auto', 
                                px: 1.5, 
                                py: 0.25, 
                                fontSize: '0.65rem',
                                fontWeight: 500,
                                color: 'text.secondary',
                                borderColor: 'divider',
                                borderStyle: 'dashed',
                                borderRadius: '4px',
                                textTransform: 'none',
                                '&:hover': {
                                  borderColor: colorFamily.project,
                                  color: colorFamily.project,
                                  bgcolor: `${colorFamily.project}08`,
                                },
                              }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              + Task
                            </Button>
                          </Box>

                          <Collapse in={isGroupExpanded}>
                            {groupTasks.map((wp) => {
                              const assigneeName = wp.assigned_to_name || 'Unassigned';
                              const assigneeInitial = assigneeName.charAt(0).toUpperCase();
                              const taskUuid = wp.wp_uuid || '';
                              const isTaskExpanded = expandedTasks.has(taskUuid);
                              const taskSubTasks = subTasksMap[taskUuid] || [];
                              const isLoadingSubTasks = loadingSubTasks.has(taskUuid);
                              return (
                                <Box key={taskUuid}>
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
                                    <IconButton 
                                      size="small" 
                                      onClick={(e) => { e.stopPropagation(); toggleTask(taskUuid); }}
                                      sx={{ 
                                        mr: 0.5, 
                                        p: 0.25,
                                        transform: isTaskExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                                        transition: 'transform 0.15s ease',
                                      }}
                                    >
                                      {isLoadingSubTasks ? (
                                        <CircularProgress size={12} />
                                      ) : (
                                        <ChevronRightSmallIcon sx={{ fontSize: 12 }} />
                                      )}
                                    </IconButton>
                                    <IconButton
                                      size="small"
                                      onClick={(e) => handleContextMenuOpen(e, { type: 'task', data: wp, projectUuid })}
                                      sx={{ mr: 0.5, p: 0.25 }}
                                    >
                                      <MoreVertIcon sx={{ fontSize: 12 }} />
                                    </IconButton>
                                    <Tooltip title={assigneeName}>
                                      <Avatar
                                        src={getEmployeePhoto(wp.assigned_to_photo || assigneeName)}
                                        sx={{
                                          width: 22,
                                          height: 22,
                                          fontSize: '0.7rem',
                                          mr: 1,
                                          bgcolor: stringToColor(assigneeName),
                                        }}
                                        onClick={() => handleBarClick(wp)}
                                      >
                                        {assigneeInitial}
                                      </Avatar>
                                    </Tooltip>
                                    <Typography 
                                      variant="body2" 
                                      noWrap 
                                      sx={{ fontSize: '0.75rem', flex: 1, cursor: 'pointer' }}
                                      onClick={() => handleBarClick(wp)}
                                    >
                                      {assigneeName}
                                    </Typography>
                                  </Box>
                                  <Collapse in={isTaskExpanded}>
                                    {taskSubTasks.map((subTask) => {
                                      const subAssigneeName = subTask.assigned_to_name || 'Unassigned';
                                      const subAssigneeInitial = subAssigneeName.charAt(0).toUpperCase();
                                      return (
                                        <Box
                                          key={subTask.wp_uuid}
                                          sx={{
                                            height: ROW_HEIGHTS.task - 4,
                                            display: 'flex',
                                            alignItems: 'center',
                                            pl: 9,
                                            pr: 1,
                                            cursor: 'pointer',
                                            borderBottom: '1px solid',
                                            borderColor: 'divider',
                                            bgcolor: 'rgba(0,0,0,0.04)',
                                            '&:hover': { bgcolor: 'action.hover' },
                                          }}
                                        >
                                          <IconButton
                                            size="small"
                                            onClick={(e) => handleContextMenuOpen(e, { type: 'sub_task', data: subTask, projectUuid })}
                                            sx={{ mr: 0.5, p: 0.25 }}
                                          >
                                            <MoreVertIcon sx={{ fontSize: 12 }} />
                                          </IconButton>
                                          <Tooltip title={subAssigneeName}>
                                            <Avatar
                                              src={getEmployeePhoto(subTask.assigned_to_photo || subAssigneeName)}
                                              sx={{
                                                width: 18,
                                                height: 18,
                                                fontSize: '0.6rem',
                                                mr: 1,
                                                bgcolor: stringToColor(subAssigneeName),
                                              }}
                                              onClick={() => handleBarClick(subTask)}
                                            >
                                              {subAssigneeInitial}
                                            </Avatar>
                                          </Tooltip>
                                          <Typography 
                                            variant="body2" 
                                            noWrap 
                                            sx={{ fontSize: '0.7rem', flex: 1, color: 'text.secondary', cursor: 'pointer' }}
                                            onClick={() => handleBarClick(subTask)}
                                          >
                                            {subTask.subject || subAssigneeName}
                                          </Typography>
                                        </Box>
                                      );
                                    })}
                                  </Collapse>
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
                            {ungroupedTasks.map((wp) => {
                              const assigneeName = wp.assigned_to_name || 'Unassigned';
                              const assigneeInitial = assigneeName.charAt(0).toUpperCase();
                              const taskUuid = wp.wp_uuid || '';
                              const isTaskExpanded = expandedTasks.has(taskUuid);
                              const taskSubTasks = subTasksMap[taskUuid] || [];
                              const isLoadingSubTasks = loadingSubTasks.has(taskUuid);
                              return (
                                <Box key={taskUuid}>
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
                                    <IconButton 
                                      size="small" 
                                      onClick={(e) => { e.stopPropagation(); toggleTask(taskUuid); }}
                                      sx={{ 
                                        mr: 0.5, 
                                        p: 0.25,
                                        transform: isTaskExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                                        transition: 'transform 0.15s ease',
                                      }}
                                    >
                                      {isLoadingSubTasks ? (
                                        <CircularProgress size={12} />
                                      ) : (
                                        <ChevronRightSmallIcon sx={{ fontSize: 12 }} />
                                      )}
                                    </IconButton>
                                    <IconButton
                                      size="small"
                                      onClick={(e) => handleContextMenuOpen(e, { type: 'task', data: wp, projectUuid })}
                                      sx={{ mr: 0.5, p: 0.25 }}
                                    >
                                      <MoreVertIcon sx={{ fontSize: 12 }} />
                                    </IconButton>
                                    <Tooltip title={assigneeName}>
                                      <Avatar
                                        src={getEmployeePhoto(wp.assigned_to_photo || assigneeName)}
                                        sx={{
                                          width: 22,
                                          height: 22,
                                          fontSize: '0.7rem',
                                          mr: 1,
                                          bgcolor: stringToColor(assigneeName),
                                        }}
                                        onClick={() => handleBarClick(wp)}
                                      >
                                        {assigneeInitial}
                                      </Avatar>
                                    </Tooltip>
                                    <Typography 
                                      variant="body2" 
                                      noWrap 
                                      sx={{ fontSize: '0.75rem', flex: 1, cursor: 'pointer' }}
                                      onClick={() => handleBarClick(wp)}
                                    >
                                      {assigneeName}
                                    </Typography>
                                  </Box>
                                  <Collapse in={isTaskExpanded}>
                                    {taskSubTasks.map((subTask) => {
                                      const subAssigneeName = subTask.assigned_to_name || 'Unassigned';
                                      const subAssigneeInitial = subAssigneeName.charAt(0).toUpperCase();
                                      return (
                                        <Box
                                          key={subTask.wp_uuid}
                                          sx={{
                                            height: ROW_HEIGHTS.task - 4,
                                            display: 'flex',
                                            alignItems: 'center',
                                            pl: 9,
                                            pr: 1,
                                            cursor: 'pointer',
                                            borderBottom: '1px solid',
                                            borderColor: 'divider',
                                            bgcolor: 'rgba(0,0,0,0.04)',
                                            '&:hover': { bgcolor: 'action.hover' },
                                          }}
                                        >
                                          <IconButton
                                            size="small"
                                            onClick={(e) => handleContextMenuOpen(e, { type: 'sub_task', data: subTask, projectUuid })}
                                            sx={{ mr: 0.5, p: 0.25 }}
                                          >
                                            <MoreVertIcon sx={{ fontSize: 12 }} />
                                          </IconButton>
                                          <Tooltip title={subAssigneeName}>
                                            <Avatar
                                              src={getEmployeePhoto(subTask.assigned_to_photo || subAssigneeName)}
                                              sx={{
                                                width: 18,
                                                height: 18,
                                                fontSize: '0.6rem',
                                                mr: 1,
                                                bgcolor: stringToColor(subAssigneeName),
                                              }}
                                              onClick={() => handleBarClick(subTask)}
                                            >
                                              {subAssigneeInitial}
                                            </Avatar>
                                          </Tooltip>
                                          <Typography 
                                            variant="body2" 
                                            noWrap 
                                            sx={{ fontSize: '0.7rem', flex: 1, color: 'text.secondary', cursor: 'pointer' }}
                                            onClick={() => handleBarClick(subTask)}
                                          >
                                            {subTask.subject || subAssigneeName}
                                          </Typography>
                                        </Box>
                                      );
                                    })}
                                  </Collapse>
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
              sx={{ maxHeight: 600, overflowY: 'auto' }}
            >
              {filteredProjectsData.map((projectData) => {
                const projectUuid = projectData.project.project_uuid || '';
                const isProjectExpanded = expandedProjects.has(projectUuid);
                const colorFamily = getColorFamily(projectData.project.color || stringToColor(projectData.project.name || 'Project'));
                
                return (
                  <Box key={projectUuid}>
                    {(() => {
                      const projectDates = getProjectDateRange(projectData);
                      const projectBarPosition = getAggregateBarPosition(projectDates.startDate, projectDates.endDate);
                      
                      return (
                        <Box
                          sx={{
                            height: ROW_HEIGHTS.project,
                            position: 'relative',
                            bgcolor: 'rgba(255,255,255,0.01)',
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
                                bgcolor: isToday(date) ? 'rgba(25, 118, 210, 0.08)' : isWeekend(date) ? 'action.hover' : 'transparent',
                              }}
                            />
                          ))}
                          
                          {projectBarPosition && (
                            <Tooltip title={`${projectData.project.name} (${projectData.workPackages.length} tasks)`}>
                              <Box
                                sx={{
                                  position: 'absolute',
                                  top: '50%',
                                  transform: 'translateY(-50%)',
                                  left: projectBarPosition.left,
                                  width: projectBarPosition.width,
                                  height: UNIFIED_BAR_HEIGHT,
                                  bgcolor: colorFamily.project,
                                  borderRadius: '6px',
                                  boxShadow: '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.08)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  px: 1.5,
                                  overflow: 'hidden',
                                  zIndex: 2,
                                  cursor: 'pointer',
                                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                                  '&:hover': {
                                    transform: 'translateY(-50%) translateY(-1px)',
                                    boxShadow: '0 3px 6px rgba(0,0,0,0.16), 0 3px 6px rgba(0,0,0,0.12)',
                                  },
                                }}
                              >
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: 'white',
                                    fontWeight: 500,
                                    fontSize: '0.75rem',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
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
                        const groupDates = getGroupDateRange(projectData, group.id);
                        const groupBarPosition = getAggregateBarPosition(groupDates.startDate, groupDates.endDate);
                        
                        return (
                          <Box key={group.group_uuid}>
                            <Box
                              sx={{
                                height: ROW_HEIGHTS.workPackage,
                                position: 'relative',
                                borderBottom: '1px solid',
                                borderColor: 'divider',
                                bgcolor: 'rgba(0,0,0,0.02)',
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
                                    bgcolor: isToday(date) ? 'rgba(25, 118, 210, 0.08)' : isWeekend(date) ? 'action.hover' : 'transparent',
                                  }}
                                />
                              ))}
                              
                              {groupBarPosition && (
                                <Tooltip title={`${group.name} (${groupTasks.length} tasks)`}>
                                  <Box
                                    sx={{
                                      position: 'absolute',
                                      top: '50%',
                                      transform: 'translateY(-50%)',
                                      left: groupBarPosition.left,
                                      width: groupBarPosition.width,
                                      height: UNIFIED_BAR_HEIGHT,
                                      bgcolor: colorFamily.workPackage,
                                      borderRadius: '6px',
                                      boxShadow: '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.08)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      px: 1.25,
                                      overflow: 'hidden',
                                      zIndex: 2,
                                      cursor: 'pointer',
                                      transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                                      '&:hover': {
                                        transform: 'translateY(-50%) translateY(-1px)',
                                        boxShadow: '0 3px 6px rgba(0,0,0,0.16), 0 3px 6px rgba(0,0,0,0.12)',
                                      },
                                    }}
                                  >
                                    <Typography
                                      variant="caption"
                                      sx={{
                                        color: 'white',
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
                              {groupTasks.map((wp) => {
                                const barPosition = getBarPosition(wp);
                                
                                return (
                                  <Box
                                    key={wp.wp_uuid}
                                    sx={{
                                      height: ROW_HEIGHTS.task,
                                      position: 'relative',
                                      borderBottom: '1px solid',
                                      borderColor: 'divider',
                                      bgcolor: 'rgba(0,0,0,0.03)',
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
                                          bgcolor: isToday(date) ? 'rgba(25, 118, 210, 0.08)' : isWeekend(date) ? 'action.hover' : 'transparent',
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
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            left: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid 
                                              ? `${dragState.currentLeft}px` 
                                              : barPosition.left,
                                            width: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid 
                                              ? `${dragState.currentWidth}px` 
                                              : barPosition.width,
                                            height: UNIFIED_BAR_HEIGHT,
                                            bgcolor: colorFamily.task,
                                            borderRadius: '4px',
                                            boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                                            cursor: dragState.isDragging ? 'grabbing' : 'grab',
                                            display: 'flex',
                                            alignItems: 'center',
                                            px: 1.5,
                                            overflow: 'hidden',
                                            zIndex: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid ? 100 : 2,
                                            transition: dragState.isDragging ? 'none' : 'transform 0.15s ease, box-shadow 0.15s ease',
                                            '&:hover': {
                                              transform: 'translateY(-50%) translateY(-1px)',
                                              boxShadow: '0 2px 4px rgba(0,0,0,0.12)',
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
                                              width: 6,
                                              height: '100%',
                                              cursor: 'ew-resize',
                                              opacity: 0,
                                              bgcolor: colorFamily.taskText,
                                              borderRadius: '4px 0 0 4px',
                                            }}
                                          />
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
                                              width: 6,
                                              height: '100%',
                                              cursor: 'ew-resize',
                                              opacity: 0,
                                              bgcolor: colorFamily.taskText,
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
                                height: ROW_HEIGHTS.workPackage,
                                position: 'relative',
                                borderBottom: '1px solid',
                                borderColor: 'divider',
                                bgcolor: 'rgba(0,0,0,0.02)',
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
                                    bgcolor: isToday(date) ? 'rgba(25, 118, 210, 0.08)' : isWeekend(date) ? 'action.hover' : 'transparent',
                                  }}
                                />
                              ))}
                            </Box>

                            <Collapse in={isUngroupedExpanded}>
                              {ungroupedTasks.map((wp) => {
                                const barPosition = getBarPosition(wp);
                                
                                return (
                                  <Box
                                    key={wp.wp_uuid}
                                    sx={{
                                      height: ROW_HEIGHTS.task,
                                      position: 'relative',
                                      borderBottom: '1px solid',
                                      borderColor: 'divider',
                                      bgcolor: 'rgba(0,0,0,0.03)',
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
                                          bgcolor: isToday(date) ? 'rgba(25, 118, 210, 0.08)' : isWeekend(date) ? 'action.hover' : 'transparent',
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
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            left: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid 
                                              ? `${dragState.currentLeft}px` 
                                              : barPosition.left,
                                            width: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid 
                                              ? `${dragState.currentWidth}px` 
                                              : barPosition.width,
                                            height: UNIFIED_BAR_HEIGHT,
                                            bgcolor: colorFamily.task,
                                            borderRadius: '4px',
                                            boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                                            cursor: dragState.isDragging ? 'grabbing' : 'grab',
                                            display: 'flex',
                                            alignItems: 'center',
                                            px: 1.5,
                                            overflow: 'hidden',
                                            zIndex: dragState.isDragging && dragState.wp?.wp_uuid === wp.wp_uuid ? 100 : 2,
                                            transition: dragState.isDragging ? 'none' : 'transform 0.15s ease, box-shadow 0.15s ease',
                                            '&:hover': {
                                              transform: 'translateY(-50%) translateY(-1px)',
                                              boxShadow: '0 2px 4px rgba(0,0,0,0.12)',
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
                                              width: 6,
                                              height: '100%',
                                              cursor: 'ew-resize',
                                              opacity: 0,
                                              bgcolor: colorFamily.taskText,
                                              borderRadius: '4px 0 0 4px',
                                            }}
                                          />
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
                                              width: 6,
                                              height: '100%',
                                              cursor: 'ew-resize',
                                              opacity: 0,
                                              bgcolor: colorFamily.taskText,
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
          projectId={selectedWP.project_uuid || ''}
          onRefresh={fetchData}
        />
      )}

      <Menu
        anchorEl={contextMenuAnchor}
        open={Boolean(contextMenuAnchor)}
        onClose={handleContextMenuClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      >
        <MenuItem onClick={handleShowDetails}>
          <ListItemIcon>
            <VisibilityIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Show Details</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleDeleteClick}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText sx={{ color: 'error.main' }}>Delete</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleShareClick}>
          <ListItemIcon>
            <ShareIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Share</ListItemText>
        </MenuItem>
      </Menu>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => { setDeleteDialogOpen(false); setDeleteItem(null); }}
      >
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this {deleteItem?.type.replace('_', ' ')}? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setDeleteDialogOpen(false); setDeleteItem(null); }}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {shareItem && (
        <ShareResourceDialog
          open={shareDialogOpen}
          onClose={() => { setShareDialogOpen(false); setShareItem(null); }}
          resourceType={shareItem.type}
          resourceUuid={shareItem.uuid}
          resourceName={shareItem.name}
          onSuccess={() => {
            enqueueSnackbar('Resource shared successfully', { variant: 'success' });
          }}
        />
      )}
    </Box>
  );
};

export default ProjectWiseView;

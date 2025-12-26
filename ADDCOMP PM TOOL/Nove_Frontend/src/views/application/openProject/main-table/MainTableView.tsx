import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Button,
  Avatar,
  Chip,
  IconButton,
  Collapse,
  Tooltip,
  TextField,
  InputAdornment,
  Menu,
  MenuItem,
  useTheme,
  Popover,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ClickAwayListener,
  Divider,
  Card,
  Stack,
  FormControl,
  InputLabel,
  Select,
  Checkbox,
  Drawer,
} from '@mui/material';
import { DashboardContent } from 'src/layouts/dashboard';
import { Iconify } from 'src/components/iconify';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs, { Dayjs } from 'dayjs';
import {
  Add as AddIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  FilterList as FilterListIcon,
  Sort as SortIcon,
  ExpandMore as ExpandMoreIcon,
  ChevronRight as ChevronRightIcon,
  Chat as ChatIcon,
  MoreHoriz as MoreHorizIcon,
  ViewColumn as GroupByIcon,
  KeyboardArrowDown as ArrowDownIcon,
  Person as PersonIcon,
  Folder as FolderIcon,
  Assignment as AssignmentIcon,
  CheckCircle as StatusIcon,
  FiberManualRecord as DotIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  ContentCopy as DuplicateIcon,
  Archive as ArchiveIcon,
  Delete as DeleteIcon,
  DriveFileMove as MoveIcon,
  SwapHoriz as ConvertIcon,
  SubdirectoryArrowRight as SubdirectoryArrowRightIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import axiosInstance from 'src/utils/axios';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import {
  openProjectService,
  WorkPackage,
  Project,
  WorkPackageGroup,
  ProjectMember,
} from 'src/services/openProjectService';
import { getEmployeePhoto } from 'src/utils/get-employee-photo';
import { stringToColor, getColorFamily, GROUP_COLORS, getNextUniqueColor } from 'src/utils/projectColors';
import { ProjectFormDialog } from 'src/views/application/openProject/projects/ProjectFormDialog';
import { WorkPackageGroupDialog } from 'src/views/application/openProject/work-package-groups/WorkPackageGroupDialog';
import { WorkPackageDialog } from 'src/views/application/openProject/projects/dialogs/WorkPackageDialog';
import { TimeSlotConflictModal, TimeSlotConflict, FreeSlot, WorkingHoursSummary, DurationTimeRangePopover, ConflictMode } from 'src/components/availability';
import { DeleteProjectConfirmation } from 'src/views/application/openProject/projects/components/DeleteProjectConfirmation';
import { DeleteWorkPackageGroupConfirmation } from 'src/views/application/openProject/projects/components/DeleteWorkPackageGroupConfirmation';
import { DeleteTaskConfirmation } from 'src/views/application/openProject/projects/components/DeleteTaskConfirmation';
import { ViewSwitcher, FilterPanel, FilterGroup, FilterValues } from 'src/components/openproject';
import '@vibe/core/tokens';

const TREE_FILTERS: FilterGroup[] = [
  // Quick filters (shown in main UI bar)
  {
    id: 'status',
    label: 'Status',
    type: 'multiselect',
    quickFilter: true,
    options: [
      { value: 'active', label: 'Active' },
      { value: 'on track', label: 'On Track' },
      { value: 'at risk', label: 'At Risk' },
      { value: 'off track', label: 'Off Track' },
      { value: 'on hold', label: 'On Hold' },
      { value: 'not assigned', label: 'Not Assigned' },
      { value: 'assigned', label: 'Assigned' },
      { value: 'working on it', label: 'Working On It' },
      { value: 'done', label: 'Done' },
      { value: 'cancelled', label: 'Cancelled' },
      { value: 'archived', label: 'Archived' },
    ],
    defaultValue: [],
  },
  // Advanced filters (shown in right panel drawer)
  {
    id: 'priority',
    label: 'Priority',
    type: 'multiselect',
    quickFilter: false,
    options: [
      { value: 'low', label: 'Low' },
      { value: 'normal', label: 'Normal' },
      { value: 'high', label: 'High' },
      { value: 'urgent', label: 'Urgent' },
    ],
    defaultValue: [],
  },
  {
    id: 'owner',
    label: 'Owner',
    type: 'multiselect',
    quickFilter: false,
    options: [],
    defaultValue: [],
  },
  {
    id: 'collaborator',
    label: 'Collaborator',
    type: 'multiselect',
    quickFilter: false,
    options: [],
    defaultValue: [],
  },
  {
    id: 'dateRange',
    label: 'Timeline',
    type: 'daterange',
    quickFilter: false,
    defaultValue: { start: null, end: null },
  },
];

type GroupingMode = 'status' | 'work_package' | 'project' | 'task';
type EntityLevel = 'project' | 'workpackage' | 'task';

const STATUS_COLORS: Record<string, string> = {
  // Project statuses
  'active': '#00c875',
  'inactive': '#e2445c',
  'archived': '#c4c4c4',
  // Work Package statuses
  'on track': '#00c875',
  'at risk': '#fdab3d',
  'off track': '#e2445c',
  'on hold': '#a25ddc',
  'on_hold': '#a25ddc',
  // Task statuses
  'not assigned': '#c4c4c4',
  'assigned': '#579bfc',
  'working on it': '#fdab3d',
  'done': '#00c875',
  'cancelled': '#e2445c',
  'stuck': '#e2445c',
  // Legacy statuses for compatibility
  'to do': '#579bfc',
  'not started': '#c4c4c4',
  new: '#c4c4c4',
  open: '#0086c0',
  'in progress': '#fdab3d',
  in_progress: '#fdab3d',
  closed: '#00c875',
  completed: '#00c875',
  blocked: '#e2445c',
  'in approval': '#ffc875',
};

const PRIORITY_COLORS: Record<string, string> = {
  low: '#579bfc',
  normal: '#c4c4c4',
  medium: '#fdab3d',
  high: '#e2445c',
  urgent: '#401694',
  critical: '#333333',
  '1': '#579bfc',
  '2': '#fdab3d',
  '3': '#e2445c',
};

interface MainTableViewProps {
  viewType?: 'all_open' | 'my_tasks' | 'assigned_to_me';
}

export const MainTableView: React.FC<MainTableViewProps> = ({ viewType = 'all_open' }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [workPackageGroups, setWorkPackageGroups] = useState<WorkPackageGroup[]>([]);
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [expandedStatusGroups, setExpandedStatusGroups] = useState<Set<string>>(new Set());
  const [expandedWorkPackages, setExpandedWorkPackages] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [expandedProjectWPGroups, setExpandedProjectWPGroups] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  // Separate search fields for each hierarchy level
  const [searchByProject, setSearchByProject] = useState('');
  const [searchByWorkPackage, setSearchByWorkPackage] = useState('');
  const [searchByTask, setSearchByTask] = useState('');
  const [searchBySubTask, setSearchBySubTask] = useState('');
  const [groupingMode, setGroupingMode] = useState<GroupingMode>('project');
  const [groupByAnchor, setGroupByAnchor] = useState<null | HTMLElement>(null);
  const [filterValues, setFilterValues] = useState<FilterValues>({
    status: [],
    priority: [],
    owner: [],
    collaborator: [],
    dateRange: { start: null, end: null },
  });
  
  // Inline add task/work package/project state
  const [addingTaskInGroup, setAddingTaskInGroup] = useState<string | null>(null);
  const [addingWPInProject, setAddingWPInProject] = useState<string | null>(null);
  const [addingProject, setAddingProject] = useState(false);
  const [addingSubtaskInTask, setAddingSubtaskInTask] = useState<string | null>(null);
  const [addingSubtaskProjectUuid, setAddingSubtaskProjectUuid] = useState<string>('');
  const [newTaskName, setNewTaskName] = useState('');
  const [newWPName, setNewWPName] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [newSubtaskName, setNewSubtaskName] = useState('');
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [isCreatingWP, setIsCreatingWP] = useState(false);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [isCreatingSubtask, setIsCreatingSubtask] = useState(false);
  
  // Dialog states for header buttons
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [workPackageGroupDialogOpen, setWorkPackageGroupDialogOpen] = useState(false);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  
  // Sub-task creation dialog states
  const [newTaskDialogOpen, setNewTaskDialogOpen] = useState(false);
  const [newTaskProjectUuid, setNewTaskProjectUuid] = useState<string>('');
  const [newTaskParentTaskUuid, setNewTaskParentTaskUuid] = useState<string | null>(null);
  
  // Delete confirmation dialog states
  const [deleteProjectDialogOpen, setDeleteProjectDialogOpen] = useState(false);
  const [deleteWPGroupDialogOpen, setDeleteWPGroupDialogOpen] = useState(false);
  const [deleteTaskDialogOpen, setDeleteTaskDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [wpGroupToDelete, setWPGroupToDelete] = useState<WorkPackageGroup | null>(null);
  const [tasksToDelete, setTasksToDelete] = useState<WorkPackage[]>([]);
  const [taskIdsToDelete, setTaskIdsToDelete] = useState<string[]>([]);
  const [taskNamesToDelete, setTaskNamesToDelete] = useState<string[]>([]);
  
  // Popover state for editable columns
  const [ownerPopoverAnchor, setOwnerPopoverAnchor] = useState<HTMLElement | null>(null);
  const [collaboratorPopoverAnchor, setCollaboratorPopoverAnchor] = useState<HTMLElement | null>(null);
  const [statusPopoverAnchor, setStatusPopoverAnchor] = useState<HTMLElement | null>(null);
  const [priorityPopoverAnchor, setPriorityPopoverAnchor] = useState<HTMLElement | null>(null);
  const [datePickerAnchor, setDatePickerAnchor] = useState<HTMLElement | null>(null);
  const [selectedTask, setSelectedTask] = useState<WorkPackage | null>(null);
  const [projectMembers, setProjectMembers] = useState<ProjectMember[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [statuses, setStatuses] = useState<{ id: number; name: string; color?: string }[]>([]);
  const [priorities, setPriorities] = useState<{ id: number; name: string; color?: string }[]>([]);
  const [selectedEntityType, setSelectedEntityType] = useState<'project' | 'workpackage' | 'task'>('task');
  
  // Layer-specific status configurations
  const projectStatuses = [
    { id: 1, name: 'Active', color: '#00c875' },
    { id: 2, name: 'Inactive', color: '#e2445c' },
    { id: 3, name: 'Archived', color: '#c4c4c4' },
  ];
  
  const workPackageStatuses = [
    { id: 1, name: 'On Track', color: '#00c875' },
    { id: 2, name: 'At Risk', color: '#fdab3d' },
    { id: 3, name: 'Off Track', color: '#e2445c' },
    { id: 4, name: 'On Hold', color: '#a25ddc' },
    { id: 5, name: 'Done', color: '#00c875' },
  ];
  
  const taskStatuses = [
    { id: 1, name: 'Not Assigned', color: '#c4c4c4' },
    { id: 2, name: 'Assigned', color: '#579bfc' },
    { id: 3, name: 'Working on It', color: '#fdab3d' },
    { id: 4, name: 'Done', color: '#00c875' },
    { id: 5, name: 'Cancelled', color: '#e2445c' },
    { id: 6, name: 'Stuck', color: '#e2445c' },
  ];
  
  // Get statuses based on entity type
  const getStatusesForEntityType = (entityType: 'project' | 'workpackage' | 'task') => {
    switch (entityType) {
      case 'project': return projectStatuses;
      case 'workpackage': return workPackageStatuses;
      case 'task': return taskStatuses;
      default: return taskStatuses;
    }
  };
  const [datePickerType, setDatePickerType] = useState<'start' | 'due'>('start');
  const [selectedStartDate, setSelectedStartDate] = useState<Dayjs | null>(null);
  const [selectedDueDate, setSelectedDueDate] = useState<Dayjs | null>(null);
  
  // Bulk selection state
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  
  // User search for collaborators
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [ownerSearchQuery, setOwnerSearchQuery] = useState('');
  
  // Duration popover state  
  const [durationPopoverAnchor, setDurationPopoverAnchor] = useState<HTMLElement | null>(null);
  const [pendingDurationUpdate, setPendingDurationUpdate] = useState<{ startTime: string; endTime: string; estimatedHours: number; taskUuid?: string; taskSubject?: string; assigneeName?: string } | null>(null);

  // Time slot conflict modal state
  const [timeSlotConflictModalOpen, setTimeSlotConflictModalOpen] = useState(false);
  const [timeSlotConflicts, setTimeSlotConflicts] = useState<TimeSlotConflict[]>([]);
  const [timeSlotFreeSlots, setTimeSlotFreeSlots] = useState<FreeSlot[]>([]);
  const [timeSlotSummary, setTimeSlotSummary] = useState<WorkingHoursSummary | null>(null);
  const [timeSlotIsDayBlocked, setTimeSlotIsDayBlocked] = useState(false);
  const [pendingAssignment, setPendingAssignment] = useState<{ member: ProjectMember; task: any } | null>(null);
  const [conflictCheckDate, setConflictCheckDate] = useState('');
  const [conflictMode, setConflictMode] = useState<ConflictMode>('assignment');

  const colors = useMemo(() => ({
    background: isDark ? '#1a1d21' : '#f6f7fb',
    surface: isDark ? '#30323e' : '#ffffff',
    surfaceHover: isDark ? '#363844' : '#f0f0f0',
    groupHeader: isDark ? '#292b38' : '#ffffff',
    groupHeaderHover: isDark ? '#2d3038' : '#f5f5f5',
    rowBg: isDark ? '#292b38' : '#ffffff',
    rowHover: isDark ? '#323644' : '#f5f6f8',
    columnHeader: isDark ? '#1a1d21' : '#f6f7fb',
    border: isDark ? '#404348' : '#e6e9ef',
    text: isDark ? '#ffffff' : '#323338',
    textSecondary: isDark ? '#9699a6' : '#676879',
    textMuted: isDark ? '#6b6f7a' : '#9699a6',
    searchBg: isDark ? '#30323e' : '#ffffff',
    buttonBg: '#0073ea',
    buttonHover: '#0060b9',
    subitemBg: isDark ? '#1e2027' : '#f9f9fb',
    subitemBorder: isDark ? '#3d4049' : '#dfe1e6',
    connectorLine: isDark ? '#4a4e59' : '#c3c6d4',
  }), [isDark]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [projectsRes, groupsRes, wpRes] = await Promise.all([
        openProjectService.getProjects({ status: 'active', limit: 100, offset: 0 }),
        openProjectService.getWorkPackageGroups({ limit: 100, offset: 0 }),
        openProjectService.getAllWorkPackages({
          limit: 500,
          offset: 0,
          view_type: 'all_open',
        }),
      ]);

      setProjects(projectsRes.data || []);
      setWorkPackageGroups(groupsRes.data || []);
      setWorkPackages(wpRes.data || []);

      const statusSet = new Set<string>();
      (wpRes.data || []).forEach((wp: WorkPackage) => {
        statusSet.add(wp.status_name || 'New');
      });
      setExpandedStatusGroups(statusSet);

      const projectSet = new Set<string>();
      (projectsRes.data || []).forEach((p: Project) => {
        if (p.project_uuid) projectSet.add(p.project_uuid);
      });
      setExpandedProjects(projectSet);

      const groupSet = new Set<string>();
      (groupsRes.data || []).forEach((g: WorkPackageGroup) => {
        groupSet.add(g.group_uuid);
      });
      setExpandedProjectWPGroups(groupSet);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Filtered work packages based on separate search fields and all filter values
  const filteredWorkPackages = useMemo(() => {
    let filtered = workPackages;
    
    // Apply separate search field filters
    // Search by Project name
    if (searchByProject) {
      const query = searchByProject.toLowerCase();
      filtered = filtered.filter((wp) => {
        const project = projects.find(p => p.project_uuid === wp.project_uuid);
        return project?.name?.toLowerCase().includes(query);
      });
    }
    
    // Search by Work Package group name
    if (searchByWorkPackage) {
      const query = searchByWorkPackage.toLowerCase();
      filtered = filtered.filter((wp) => {
        const wpGroup = workPackageGroups.find(g => g.group_uuid === wp.work_package_group_uuid);
        return wpGroup?.name?.toLowerCase().includes(query);
      });
    }
    
    // Search by Task subject (only non-subtasks)
    if (searchByTask) {
      const query = searchByTask.toLowerCase();
      filtered = filtered.filter((wp) => {
        // Include if it's a task (no parent_task_uuid) and matches, OR if it's a subtask of a matching task
        if (!wp.parent_task_uuid) {
          return wp.subject?.toLowerCase().includes(query);
        }
        // For subtasks, include if their parent task matches
        const parentTask = workPackages.find(t => t.wp_uuid === wp.parent_task_uuid);
        return parentTask?.subject?.toLowerCase().includes(query);
      });
    }
    
    // Search by Sub-Task subject
    if (searchBySubTask) {
      const query = searchBySubTask.toLowerCase();
      // Get all subtasks that match
      const matchingSubtaskParents = new Set<string>();
      workPackages.forEach(wp => {
        if (wp.parent_task_uuid && wp.subject?.toLowerCase().includes(query)) {
          matchingSubtaskParents.add(wp.parent_task_uuid);
        }
      });
      filtered = filtered.filter((wp) => {
        // Include if it's a matching subtask
        if (wp.parent_task_uuid && wp.subject?.toLowerCase().includes(query)) return true;
        // Include parent tasks that have matching subtasks
        if (!wp.parent_task_uuid && matchingSubtaskParents.has(wp.wp_uuid)) return true;
        return false;
      });
    }
    
    // Apply legacy global search query filter (for backward compatibility)
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((wp) => {
        if (wp.subject?.toLowerCase().includes(query)) return true;
        if (wp.assigned_to_name?.toLowerCase().includes(query)) return true;
        const project = projects.find(p => p.project_uuid === wp.project_uuid);
        if (project?.name?.toLowerCase().includes(query)) return true;
        const wpGroup = workPackageGroups.find(g => g.group_uuid === wp.work_package_group_uuid);
        if (wpGroup?.name?.toLowerCase().includes(query)) return true;
        return false;
      });
    }
    
    // Apply status filter (multiselect)
    if (filterValues.status && filterValues.status.length > 0) {
      filtered = filtered.filter((wp) => {
        const wpStatus = wp.status_name?.toLowerCase() || '';
        return filterValues.status.some((s: string) => wpStatus.includes(s.toLowerCase()));
      });
    }
    
    // Apply priority filter (multiselect)
    if (filterValues.priority && filterValues.priority.length > 0) {
      filtered = filtered.filter((wp) => {
        const wpPriority = wp.priority_name?.toLowerCase() || wp.priority?.toString().toLowerCase() || 'normal';
        return filterValues.priority.some((p: string) => wpPriority.includes(p.toLowerCase()));
      });
    }
    
    // Apply owner filter (multiselect by user UUID)
    if (filterValues.owner && filterValues.owner.length > 0) {
      filtered = filtered.filter((wp) => {
        const ownerUuid = wp.assigned_to?.toString() || wp.assigned_to_uuid || '';
        const ownerName = wp.assigned_to_name?.toLowerCase() || '';
        return filterValues.owner.some((o: string) => 
          ownerUuid === o || ownerName.includes(o.toLowerCase())
        );
      });
    }
    
    // Apply collaborator filter (multiselect) - for project/WP level items with members
    if (filterValues.collaborator && filterValues.collaborator.length > 0) {
      filtered = filtered.filter((wp) => {
        const membersPreview = (wp as any).members_preview || [];
        return membersPreview.some((m: any) => 
          filterValues.collaborator.includes(m.user_uuid) ||
          filterValues.collaborator.some((c: string) => m.full_name?.toLowerCase().includes(c.toLowerCase()))
        );
      });
    }
    
    // Apply date range filter (timeline)
    if (filterValues.dateRange?.start || filterValues.dateRange?.end) {
      filtered = filtered.filter((wp) => {
        const wpStart = wp.start_date ? new Date(wp.start_date) : null;
        const wpEnd = wp.due_date ? new Date(wp.due_date) : null;
        const filterStart = filterValues.dateRange.start ? new Date(filterValues.dateRange.start) : null;
        const filterEnd = filterValues.dateRange.end ? new Date(filterValues.dateRange.end) : null;
        
        // Check if work package overlaps with filter date range
        if (filterStart && filterEnd) {
          // WP must overlap with the filter range
          if (wpStart && wpEnd) {
            return wpStart <= filterEnd && wpEnd >= filterStart;
          } else if (wpStart) {
            return wpStart <= filterEnd && wpStart >= filterStart;
          } else if (wpEnd) {
            return wpEnd >= filterStart && wpEnd <= filterEnd;
          }
          return false;
        } else if (filterStart) {
          // WP must be on or after filter start
          if (wpStart) return wpStart >= filterStart;
          if (wpEnd) return wpEnd >= filterStart;
          return false;
        } else if (filterEnd) {
          // WP must be on or before filter end
          if (wpEnd) return wpEnd <= filterEnd;
          if (wpStart) return wpStart <= filterEnd;
          return false;
        }
        return true;
      });
    }
    
    return filtered;
  }, [workPackages, projects, workPackageGroups, searchQuery, searchByProject, searchByWorkPackage, searchByTask, searchBySubTask, filterValues]);

  // Filtered projects based on search fields and status filter
  const filteredProjects = useMemo(() => {
    let filtered = projects;
    
    // Apply project-specific search filter
    if (searchByProject) {
      const query = searchByProject.toLowerCase();
      filtered = filtered.filter((project) => {
        if (project.name?.toLowerCase().includes(query)) return true;
        if (project.description?.toLowerCase().includes(query)) return true;
        return false;
      });
    }
    
    // Apply legacy global search query filter (for backward compatibility)
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((project) => {
        if (project.name?.toLowerCase().includes(query)) return true;
        if (project.description?.toLowerCase().includes(query)) return true;
        return false;
      });
    }
    
    // Apply status filter
    if (filterValues.status && filterValues.status.length > 0) {
      filtered = filtered.filter((project) => {
        const projectStatus = project.status?.toLowerCase() || 'active';
        return filterValues.status.some((s: string) => projectStatus.includes(s.toLowerCase()));
      });
    }
    
    // Apply owner filter (project owner/manager)
    if (filterValues.owner && filterValues.owner.length > 0) {
      filtered = filtered.filter((project) => {
        const ownerUuid = project.manager_uuid || project.owner_uuid || '';
        const ownerName = project.manager_name?.toLowerCase() || project.owner_name?.toLowerCase() || '';
        return filterValues.owner.some((o: string) => 
          ownerUuid === o || ownerName.includes(o.toLowerCase())
        );
      });
    }
    
    // Apply collaborator filter (project members)
    if (filterValues.collaborator && filterValues.collaborator.length > 0) {
      filtered = filtered.filter((project) => {
        const membersPreview = (project as any).members_preview || [];
        return membersPreview.some((m: any) => 
          filterValues.collaborator.includes(m.user_uuid) ||
          filterValues.collaborator.some((c: string) => m.full_name?.toLowerCase().includes(c.toLowerCase()))
        );
      });
    }
    
    // Apply date range filter (timeline)
    if (filterValues.dateRange?.start || filterValues.dateRange?.end) {
      filtered = filtered.filter((project) => {
        const projStart = project.start_date ? new Date(project.start_date) : null;
        const projEnd = project.end_date ? new Date(project.end_date) : null;
        const filterStart = filterValues.dateRange.start ? new Date(filterValues.dateRange.start) : null;
        const filterEnd = filterValues.dateRange.end ? new Date(filterValues.dateRange.end) : null;
        
        if (filterStart && filterEnd) {
          if (projStart && projEnd) {
            return projStart <= filterEnd && projEnd >= filterStart;
          } else if (projStart) {
            return projStart <= filterEnd && projStart >= filterStart;
          } else if (projEnd) {
            return projEnd >= filterStart && projEnd <= filterEnd;
          }
          return false;
        } else if (filterStart) {
          if (projStart) return projStart >= filterStart;
          if (projEnd) return projEnd >= filterStart;
          return false;
        } else if (filterEnd) {
          if (projEnd) return projEnd <= filterEnd;
          if (projStart) return projStart <= filterEnd;
          return false;
        }
        return true;
      });
    }
    
    return filtered;
  }, [projects, searchQuery, searchByProject, filterValues]);

  // Dynamic filter options for owner and collaborator
  const dynamicFilters = useMemo(() => {
    const ownerOptions = allUsers.map((user) => ({
      value: user.user_uuid || user.email,
      label: user.full_name || user.email || 'Unknown User',
    }));
    
    const collaboratorOptions = allUsers.map((user) => ({
      value: user.user_uuid || user.email,
      label: user.full_name || user.email || 'Unknown User',
    }));
    
    return TREE_FILTERS.map((filter) => {
      if (filter.id === 'owner') {
        return { ...filter, options: ownerOptions };
      }
      if (filter.id === 'collaborator') {
        return { ...filter, options: collaboratorOptions };
      }
      return filter;
    });
  }, [allUsers]);

  const getStatusColor = (status: string) => {
    return STATUS_COLORS[status?.toLowerCase()] || '#c4c4c4';
  };

  const getPriorityColor = (priority: string | number | undefined) => {
    if (!priority) return '#c4c4c4';
    const p = typeof priority === 'string' ? priority.toLowerCase() : String(priority);
    return PRIORITY_COLORS[p] || '#c4c4c4';
  };

  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
  };

  const formatTimeline = (startDate: string | undefined, dueDate: string | undefined) => {
    if (!startDate && !dueDate) return '-';
    if (startDate && dueDate) {
      return `${formatDate(startDate)} - ${formatDate(dueDate)}`;
    }
    return formatDate(startDate || dueDate);
  };

  const calculateDuration = (startDate: string | undefined, dueDate: string | undefined) => {
    if (!startDate || !dueDate) return '-';
    const start = new Date(startDate);
    const end = new Date(dueDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return `${diffDays} days`;
  };

  const toggleStatusGroup = (status: string) => {
    setExpandedStatusGroups((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  };

  const toggleWorkPackage = (wpId: string) => {
    setExpandedWorkPackages((prev) => {
      const next = new Set(prev);
      if (next.has(wpId)) next.delete(wpId);
      else next.add(wpId);
      return next;
    });
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  const toggleProjectWPGroup = (groupId: string) => {
    setExpandedProjectWPGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  // Fetch project members for owner popover
  const fetchProjectMembers = async (projectUuid: string) => {
    setLoadingMembers(true);
    try {
      const response = await openProjectService.getProjectMembers(projectUuid);
      if (response.success && response.data) {
        setProjectMembers(response.data);
      }
    } catch (err) {
      console.error('Error fetching project members:', err);
    } finally {
      setLoadingMembers(false);
    }
  };

  // Fetch all users for collaborator popover
  const fetchAllUsers = async () => {
    setLoadingMembers(true);
    try {
      const response = await axiosInstance.get('/api/v1/user/get-user');
      if (response.data?.data && Array.isArray(response.data.data)) {
        setAllUsers(response.data.data);
      } else if (Array.isArray(response.data)) {
        setAllUsers(response.data);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoadingMembers(false);
    }
  };

  // Toggle checkbox selection - only accepts work package UUIDs (wp_uuid format)
  const handleCheckboxToggle = (itemId: string, itemType: 'work_package' | 'task' = 'task') => {
    // Only allow selection of work packages/tasks, not groups or projects
    if (itemType !== 'work_package' && itemType !== 'task') return;
    
    setSelectedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  // Clear all selections
  const handleClearSelection = () => {
    setSelectedItems(new Set());
  };

  // Clear selection when work packages data changes
  useEffect(() => {
    setSelectedItems(new Set());
  }, [workPackages]);

  // Categorize selected items into projects, work package groups, and tasks
  const categorizeSelectedItems = () => {
    const selectedProjectUuids: string[] = [];
    const selectedWpGroupUuids: string[] = [];
    const selectedTaskUuids: string[] = [];
    
    Array.from(selectedItems).forEach((id) => {
      // Check if it's a project
      const project = projects.find((p: any) => {
        const projectId = p.project_uuid || p.uuid;
        return projectId === id;
      });
      if (project) {
        selectedProjectUuids.push(id);
        return;
      }
      
      // Check if it's a work package group
      const wpGroup = workPackageGroups.find((g: any) => {
        const groupId = g.group_uuid || g.uuid;
        return groupId === id;
      });
      if (wpGroup) {
        selectedWpGroupUuids.push(id);
        return;
      }
      
      // Check if it's a task/work package
      const task = workPackages.find((wp: any) => {
        const wpId = wp.wp_uuid || wp.uuid;
        return wpId === id;
      });
      if (task) {
        selectedTaskUuids.push(id);
      }
    });
    
    return { selectedProjectUuids, selectedWpGroupUuids, selectedTaskUuids };
  };

  // Get selected work package subjects for confirmation dialog
  const getSelectedItemNames = () => {
    return Array.from(selectedItems).map((id) => {
      const wp = workPackages.find((w) => {
        const wpId = (w as any).wp_uuid || (w as any).uuid || String(w.id);
        return wpId === id;
      });
      return wp?.subject || id;
    });
  };

  // Bulk action handlers
  const handleBulkDuplicate = async () => {
    console.log('Duplicating items:', Array.from(selectedItems));
    // TODO: Implement bulk duplicate
    handleClearSelection();
  };

  const handleBulkArchive = async () => {
    console.log('Archiving items:', Array.from(selectedItems));
    // TODO: Implement bulk archive
    handleClearSelection();
  };

  const handleBulkDelete = async () => {
    const { selectedProjectUuids, selectedWpGroupUuids, selectedTaskUuids } = categorizeSelectedItems();
    
    console.log('Delete categorization:', { selectedProjectUuids, selectedWpGroupUuids, selectedTaskUuids });
    
    // Handle project deletion (only one at a time for now)
    if (selectedProjectUuids.length > 0) {
      const projectUuid = selectedProjectUuids[0];
      const project = projects.find((p: any) => (p.project_uuid || p.uuid) === projectUuid);
      if (project) {
        setProjectToDelete(project);
        setDeleteProjectDialogOpen(true);
        return;
      }
    }
    
    // Handle work package group deletion (only one at a time for now)
    if (selectedWpGroupUuids.length > 0) {
      const groupUuid = selectedWpGroupUuids[0];
      const wpGroup = workPackageGroups.find((g: any) => (g.group_uuid || g.uuid) === groupUuid);
      if (wpGroup) {
        setWPGroupToDelete(wpGroup);
        setDeleteWPGroupDialogOpen(true);
        return;
      }
    }
    
    // Handle task deletion
    if (selectedTaskUuids.length > 0) {
      const taskNames = selectedTaskUuids.map((id) => {
        const wp = workPackages.find((w) => {
          const wpId = (w as any).wp_uuid || (w as any).uuid;
          return wpId === id;
        });
        return wp?.subject || id;
      });
      
      setTaskIdsToDelete(selectedTaskUuids);
      setTaskNamesToDelete(taskNames);
      setDeleteTaskDialogOpen(true);
      return;
    }
    
    // No valid items to delete
    console.warn('No valid items to delete');
    handleClearSelection();
  };
  
  const handleBulkDeleteSuccess = async () => {
    // Refresh data after bulk delete
    try {
      const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
      if (wpResponse.success && wpResponse.data) {
        setWorkPackages(wpResponse.data);
      }
    } catch (err) {
      console.error('Error refreshing after delete:', err);
    }
    // Clear delete state
    setTaskIdsToDelete([]);
    setTaskNamesToDelete([]);
    handleClearSelection();
  };

  // Handle duration click
  const handleDurationClick = (event: React.MouseEvent<HTMLElement>, task: WorkPackage) => {
    event.stopPropagation();
    setSelectedTask(task);
    setDurationPopoverAnchor(event.currentTarget);
  };

  // Parse duration string to hours (e.g., "3 days" -> 24, "5 hours" -> 5, "2d" -> 16)
  const parseDurationToHours = (durationStr: string): number | null => {
    if (!durationStr || durationStr.trim() === '') return null;
    
    const str = durationStr.toLowerCase().trim();
    
    // Match patterns like "3 days", "5 hours", "2d", "4h", "1.5 day", "2.5h"
    const dayMatch = str.match(/^([\d.]+)\s*(?:days?|d)$/);
    if (dayMatch) {
      return parseFloat(dayMatch[1]) * 8; // 1 work day = 8 hours
    }
    
    const hourMatch = str.match(/^([\d.]+)\s*(?:hours?|h)?$/);
    if (hourMatch) {
      return parseFloat(hourMatch[1]);
    }
    
    const weekMatch = str.match(/^([\d.]+)\s*(?:weeks?|w)$/);
    if (weekMatch) {
      return parseFloat(weekMatch[1]) * 40; // 1 work week = 40 hours
    }
    
    // If just a number, treat as hours
    const numMatch = str.match(/^[\d.]+$/);
    if (numMatch) {
      return parseFloat(str);
    }
    
    return null;
  };

  // Format hours to display string
  const formatDurationDisplay = (hours: number | undefined | null): string => {
    if (!hours) return '-';
    if (hours >= 40 && hours % 40 === 0) {
      return `${hours / 40} week${hours / 40 > 1 ? 's' : ''}`;
    }
    if (hours >= 8 && hours % 8 === 0) {
      return `${hours / 8} day${hours / 8 > 1 ? 's' : ''}`;
    }
    return `${hours}h`;
  };

  // Legacy duration update function - now replaced by DurationTimeRangePopover
  // Kept for backward compatibility, but the popover handles duration updates with time range
  const handleUpdateDuration = async () => {
    // Duration updates are now handled by DurationTimeRangePopover with time range support
    // This function is kept for backward compatibility
    setDurationPopoverAnchor(null);
    setSelectedTask(null);
  };

  // Filter members by search query
  const filteredMembers = useMemo(() => {
    if (!ownerSearchQuery) return projectMembers;
    return projectMembers.filter((m) => 
      (m.full_name || m.email || '')?.toLowerCase().includes(ownerSearchQuery.toLowerCase())
    );
  }, [projectMembers, ownerSearchQuery]);

  // Filter all users by search query
  const filteredUsers = useMemo(() => {
    if (!userSearchQuery) return allUsers;
    return allUsers.filter((u) => {
      const name = u.full_name || u.first_name || u.name || u.email || '';
      return name.toLowerCase().includes(userSearchQuery.toLowerCase());
    });
  }, [allUsers, userSearchQuery]);

  // Fetch statuses
  const fetchStatuses = async () => {
    try {
      const response = await openProjectService.getStatuses();
      if (response.success && response.data) {
        setStatuses(response.data);
      }
    } catch (err) {
      console.error('Error fetching statuses:', err);
    }
  };

  // Fetch priorities
  const fetchPriorities = async () => {
    try {
      const response = await openProjectService.getPriorities();
      if (response.success && response.data) {
        setPriorities(response.data);
      }
    } catch (err) {
      console.error('Error fetching priorities:', err);
    }
  };

  // Handle add task inline
  const handleAddTaskClick = (groupId: string) => {
    setAddingTaskInGroup(groupId);
    setNewTaskName('');
  };

  // Handle add work package inline
  const handleAddWPClick = (projectUuid: string) => {
    setAddingWPInProject(projectUuid);
    setNewWPName('');
  };

  // Create new task
  const handleCreateTask = async (projectUuid: string, groupUuid?: string) => {
    if (!newTaskName.trim()) return;
    setIsCreatingTask(true);
    try {
      const payload: any = {
        subject: newTaskName.trim(),
        type_id: 1, // Default task type
      };
      // Include work package group UUID if task is being created inside a work package
      if (groupUuid && groupUuid !== 'ungrouped') {
        payload.work_package_group_uuid = groupUuid;
      }
      await openProjectService.createWorkPackage(projectUuid, payload);
      // Refresh data
      const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
      if (wpResponse.success && wpResponse.data) {
        setWorkPackages(wpResponse.data);
      }
      setAddingTaskInGroup(null);
      setNewTaskName('');
    } catch (err) {
      console.error('Error creating task:', err);
    } finally {
      setIsCreatingTask(false);
    }
  };

  // Create new work package group
  const handleCreateWorkPackageGroup = async (projectUuid: string) => {
    if (!newWPName.trim()) return;
    setIsCreatingWP(true);
    try {
      const createResponse = await openProjectService.createWorkPackageGroup({
        project_uuid: projectUuid,
        name: newWPName.trim(),
      });
      // Refresh work package groups
      const wpGroupsResponse = await openProjectService.getWorkPackageGroups();
      if (wpGroupsResponse.success && wpGroupsResponse.data) {
        setWorkPackageGroups(wpGroupsResponse.data);
        // Auto-expand the new work package group and show add task option
        if (createResponse.success && createResponse.data) {
          const newWpGroupUuid = createResponse.data.group_uuid;
          if (newWpGroupUuid) {
            setExpandedProjectWPGroups((prev: Set<string>) => new Set([...prev, newWpGroupUuid]));
            setAddingTaskInGroup(newWpGroupUuid);
          }
        }
      }
      setAddingWPInProject(null);
      setNewWPName('');
    } catch (err) {
      console.error('Error creating work package group:', err);
    } finally {
      setIsCreatingWP(false);
    }
  };

  // Create new project
  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;
    setIsCreatingProject(true);
    try {
      // Get unique color for new project based on existing projects
      const existingProjects = projects.map((p: any) => ({ color: p.color, name: p.name }));
      const uniqueColor = getNextUniqueColor(existingProjects);
      
      const createResponse = await openProjectService.createProject({
        name: newProjectName.trim(),
        identifier: newProjectName.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
        status: 'active',
        color: uniqueColor,
      });
      // Refresh projects
      const projectsResponse = await openProjectService.getProjects({ status: 'active' });
      if (projectsResponse.success && projectsResponse.data) {
        setProjects(projectsResponse.data);
        // Auto-expand the new project and show add work package option
        if (createResponse.success && createResponse.data) {
          const newProjectUuid = createResponse.data.project_uuid;
          if (newProjectUuid) {
            setExpandedProjects((prev: Set<string>) => new Set([...prev, newProjectUuid]));
            setAddingWPInProject(newProjectUuid);
          }
        }
      }
      setAddingProject(false);
      setNewProjectName('');
    } catch (err) {
      console.error('Error creating project:', err);
    } finally {
      setIsCreatingProject(false);
    }
  };

  // Create new sub-task (inline) - uses dedicated sub-tasks API
  const handleCreateSubtask = async () => {
    if (!newSubtaskName.trim() || !addingSubtaskInTask) return;
    setIsCreatingSubtask(true);
    try {
      const payload = {
        subject: newSubtaskName.trim(),
        type_id: 1,
      };
      // Use dedicated sub-tasks API endpoint: POST /tasks/:parent_task_uuid/sub-tasks
      await openProjectService.createSubTask(addingSubtaskInTask, payload);
      // Refresh data
      const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
      if (wpResponse.success && wpResponse.data) {
        setWorkPackages(wpResponse.data);
      }
      setAddingSubtaskInTask(null);
      setAddingSubtaskProjectUuid('');
      setNewSubtaskName('');
    } catch (err) {
      console.error('Error creating sub-task:', err);
    } finally {
      setIsCreatingSubtask(false);
    }
  };

  // Handle owner click - works for both Work Packages and Tasks
  const handleOwnerClick = (event: React.MouseEvent<HTMLElement>, task: any) => {
    event.stopPropagation();
    setSelectedTask(task);
    setOwnerPopoverAnchor(event.currentTarget);
    // For work package groups, project_uuid might be on the data object directly
    const projectUuid = task.project_uuid || (task as any).project_uuid;
    if (projectUuid) {
      fetchProjectMembers(projectUuid);
    } else {
      // Fallback: fetch all users if no project context
      fetchAllUsers();
    }
  };

  // Handle collaborator click - fetch both all users and current project members
  const handleCollaboratorClick = (event: React.MouseEvent<HTMLElement>, task: WorkPackage) => {
    event.stopPropagation();
    setSelectedTask(task);
    setCollaboratorPopoverAnchor(event.currentTarget);
    fetchAllUsers();
    // Also fetch project members to show which are already selected
    const projectUuid = (task as any).project_uuid;
    if (projectUuid) {
      fetchProjectMembers(projectUuid);
    }
  };

  // Handle status click - accepts explicit entity type for layer-specific statuses
  const handleStatusClick = (event: React.MouseEvent<HTMLElement>, task: WorkPackage, entityType?: 'project' | 'workpackage' | 'task') => {
    event.stopPropagation();
    setSelectedTask(task);
    
    // Use explicit entity type if provided, otherwise auto-detect
    if (entityType) {
      setSelectedEntityType(entityType);
    } else {
      // Auto-detect entity type: Project, Work Package Group, or Task
      const projectUuid = (task as any).project_uuid;
      const groupUuid = (task as any).group_uuid;
      const wpUuid = (task as any).wp_uuid;
      
      // Check if this is a Project (has project_uuid but no group_uuid or wp_uuid)
      const isProject = projectUuid && !groupUuid && !wpUuid;
      // Check if this is a Work Package Group (has group_uuid)
      const isWorkPackageGroup = Boolean(groupUuid);
      
      if (isProject) {
        setSelectedEntityType('project');
      } else if (isWorkPackageGroup) {
        setSelectedEntityType('workpackage');
      } else {
        setSelectedEntityType('task');
      }
    }
    
    setStatusPopoverAnchor(event.currentTarget);
  };

  // Handle priority click
  const handlePriorityClick = (event: React.MouseEvent<HTMLElement>, task: WorkPackage) => {
    event.stopPropagation();
    setSelectedTask(task);
    setPriorityPopoverAnchor(event.currentTarget);
    if (priorities.length === 0) fetchPriorities();
  };

  // Handle timeline/duration click
  const handleTimelineClick = (event: React.MouseEvent<HTMLElement>, task: WorkPackage, type: 'start' | 'due') => {
    event.stopPropagation();
    setSelectedTask(task);
    setDatePickerType(type);
    setSelectedStartDate(task.start_date ? dayjs(task.start_date) : null);
    setSelectedDueDate(task.due_date ? dayjs(task.due_date) : null);
    setDatePickerAnchor(event.currentTarget);
  };

  // Perform the actual owner update (called after conflict check or directly)
  const performOwnerUpdate = async (member: ProjectMember, task: any) => {
    try {
      const projectUuid = task.project_uuid;
      const groupUuid = task.group_uuid;
      const wpUuid = task.wp_uuid;
      const isProject = projectUuid && !groupUuid && !wpUuid;
      
      if (isProject) {
        // Projects don't have assigned_to_uuid field - owners are managed via project members
        console.log('Owner assignment for projects is managed via project members');
        const projectsResponse = await openProjectService.getProjects({ limit: 500, offset: 0 });
        if (projectsResponse.success && projectsResponse.data) {
          setProjects(projectsResponse.data);
        }
      } else if (groupUuid) {
        await openProjectService.updateWorkPackageGroup(groupUuid, {
          assigned_to_uuid: member.user_uuid,
        });
        const wpGroupsResponse = await openProjectService.getWorkPackageGroups();
        if (wpGroupsResponse.success && wpGroupsResponse.data) {
          setWorkPackageGroups(wpGroupsResponse.data);
        }
      } else {
        const taskUuid = wpUuid || task.uuid;
        await openProjectService.updateWorkPackage(taskUuid, {
          assigned_to_uuid: member.user_uuid,
        });
        const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
        if (wpResponse.success && wpResponse.data) {
          setWorkPackages(wpResponse.data);
        }
      }
    } catch (err) {
      console.error('Error updating owner:', err);
    }
  };

  // Update owner - handles Projects, Work Package Groups, and Tasks with time slot conflict checking
  const handleUpdateOwner = async (member: ProjectMember) => {
    if (!selectedTask) return;
    
    const projectUuid = (selectedTask as any).project_uuid;
    const groupUuid = (selectedTask as any).group_uuid;
    const wpUuid = (selectedTask as any).wp_uuid;
    const isProject = projectUuid && !groupUuid && !wpUuid;
    const isTask = !isProject && !groupUuid && wpUuid;
    
    // Only check time slot conflicts for tasks (work packages) that have dates
    if (isTask && (selectedTask as any).start_date) {
      try {
        const checkDate = (selectedTask as any).start_date?.split('T')[0] || (selectedTask as any).due_date?.split('T')[0];
        const startTime = (selectedTask as any).start_time;
        const endTime = (selectedTask as any).end_time;
        const taskUuid = wpUuid || (selectedTask as any).uuid;
        
        if (checkDate && member.user_uuid) {
          const conflictResponse = await openProjectService.checkTimeSlotConflicts({
            assigneeUuid: member.user_uuid,
            date: checkDate,
            startTime,
            endTime,
            excludeWpUuid: taskUuid,
          });
          
          if (conflictResponse.success && conflictResponse.data?.hasConflicts) {
            // Store pending assignment and show conflict modal
            setPendingAssignment({ member, task: selectedTask });
            setConflictCheckDate(checkDate);
            setTimeSlotConflicts(conflictResponse.data.conflicts || []);
            setTimeSlotFreeSlots(conflictResponse.data.freeSlots || []);
            setTimeSlotSummary(conflictResponse.data.summary || null);
            setTimeSlotIsDayBlocked(conflictResponse.data.isDayBlocked || false);
            setConflictMode('assignment');
            setTimeSlotConflictModalOpen(true);
            setOwnerPopoverAnchor(null);
            return;
          }
        }
      } catch (err) {
        console.error('Error checking time slot conflicts:', err);
        // Continue with assignment if conflict check fails
      }
    }
    
    // No conflicts or not a task - proceed with assignment
    await performOwnerUpdate(member, selectedTask);
    setOwnerPopoverAnchor(null);
    setSelectedTask(null);
    setProjectMembers([]);
  };

  // Handle assign anyway from conflict modal
  const handleAssignAnyway = async () => {
    if (pendingAssignment) {
      await performOwnerUpdate(pendingAssignment.member, pendingAssignment.task);
      setPendingAssignment(null);
      setSelectedTask(null);
      setProjectMembers([]);
    } else if (pendingDurationUpdate && pendingDurationUpdate.taskUuid) {
      await openProjectService.updateWorkPackage(pendingDurationUpdate.taskUuid, {
        start_time: pendingDurationUpdate.startTime,
        end_time: pendingDurationUpdate.endTime,
        estimated_hours: pendingDurationUpdate.estimatedHours,
      });
      const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
      if (wpResponse.success && wpResponse.data) {
        setWorkPackages(wpResponse.data);
      }
      setPendingDurationUpdate(null);
      setDurationPopoverAnchor(null);
      setSelectedTask(null);
    }
    setTimeSlotConflictModalOpen(false);
  };

  // Handle cancel from conflict modal
  const handleCancelAssignment = () => {
    setTimeSlotConflictModalOpen(false);
    setPendingAssignment(null);
    setPendingDurationUpdate(null);
    setSelectedTask(null);
    setProjectMembers([]);
  };

  // Toggle collaborator - adds if not a member, removes if already a member
  const handleToggleCollaborator = async (user: any, isCurrentMember: boolean) => {
    if (!selectedTask) return;
    
    const projectUuid = (selectedTask as any).project_uuid;
    if (!projectUuid) {
      console.error('No project UUID found for toggling collaborator');
      return;
    }
    
    const userUuid = user.user_uuid || user.uuid || user.id;
    
    try {
      if (isCurrentMember) {
        // Find the member ID and remove
        const existingMember = projectMembers.find(m => m.user_uuid === userUuid);
        if (existingMember) {
          await openProjectService.removeProjectMember(projectUuid, existingMember.id);
          console.log(`Removed collaborator ${user.full_name || user.email} from project`);
        }
      } else {
        // Add user as project member
        await openProjectService.addProjectMember(projectUuid, {
          user_uuid: userUuid,
        });
        console.log(`Added collaborator ${user.full_name || user.email} to project`);
      }
      
      // Refresh project members for the popover
      await fetchProjectMembers(projectUuid);
      
      // Refresh projects to show updated member count/avatars
      const projectsResponse = await openProjectService.getProjects({ limit: 500, offset: 0 });
      if (projectsResponse.success && projectsResponse.data) {
        setProjects(projectsResponse.data);
      }
    } catch (err: any) {
      console.error('Error toggling collaborator:', err);
    }
  };

  // Update status - handles Projects, Work Package Groups, and Tasks with layer-specific statuses
  const handleUpdateStatus = async (statusId: number, statusName: string) => {
    if (!selectedTask) return;
    try {
      // Use the already-detected entity type
      if (selectedEntityType === 'project') {
        // This is a Project - use updateProject API (projects use status string not status_id)
        const projectUuid = (selectedTask as any).project_uuid;
        const statusMap: Record<string, 'active' | 'on_hold' | 'archived'> = {
          'Active': 'active',
          'On Hold': 'on_hold',
          'Archived': 'archived',
        };
        await openProjectService.updateProject(projectUuid, {
          status: statusMap[statusName] || 'active',
        });
        // Refresh projects
        const projectsResponse = await openProjectService.getProjects({ limit: 500, offset: 0 });
        if (projectsResponse.success && projectsResponse.data) {
          setProjects(projectsResponse.data);
        }
      } else if (selectedEntityType === 'workpackage') {
        // This is a Work Package Group - store status name directly
        const groupUuid = (selectedTask as any).group_uuid;
        await openProjectService.updateWorkPackageGroup(groupUuid, {
          status: statusName,
        });
        // Refresh work package groups
        const wpGroupsResponse = await openProjectService.getWorkPackageGroups();
        if (wpGroupsResponse.success && wpGroupsResponse.data) {
          setWorkPackageGroups(wpGroupsResponse.data);
        }
      } else {
        // This is a Task - use status_id
        const wpUuid = (selectedTask as any).wp_uuid || (selectedTask as any).uuid;
        await openProjectService.updateWorkPackage(wpUuid, {
          status_id: statusId,
        });
        // Refresh work packages
        const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
        if (wpResponse.success && wpResponse.data) {
          setWorkPackages(wpResponse.data);
        }
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
    setStatusPopoverAnchor(null);
    setSelectedTask(null);
  };

  // Update priority - handles Projects, Work Package Groups, and Tasks
  const handleUpdatePriority = async (priorityId: number, priorityName: string) => {
    if (!selectedTask) return;
    try {
      // Detect entity type similar to handleUpdateOwner
      const projectUuid = (selectedTask as any).project_uuid;
      const groupUuid = (selectedTask as any).group_uuid;
      const wpUuid = (selectedTask as any).wp_uuid;
      
      // Check if this is a Project (has project_uuid but no group_uuid or wp_uuid)
      const isProject = projectUuid && !groupUuid && !wpUuid;
      
      if (isProject) {
        // Projects don't have priority_id field directly, but we can store it
        // For now, we'll just show success since projects may not have this field
        console.log('Priority update for project - feature may not be fully supported');
        // Refresh projects anyway to update UI
        const projectsResponse = await openProjectService.getProjects({ limit: 500, offset: 0 });
        if (projectsResponse.success && projectsResponse.data) {
          setProjects(projectsResponse.data);
        }
      } else if (groupUuid) {
        // This is a Work Package Group - use updateWorkPackageGroup API
        await openProjectService.updateWorkPackageGroup(groupUuid, {
          priority_id: priorityId,
        });
        // Refresh work package groups
        const wpGroupsResponse = await openProjectService.getWorkPackageGroups();
        if (wpGroupsResponse.success && wpGroupsResponse.data) {
          setWorkPackageGroups(wpGroupsResponse.data);
        }
      } else {
        // This is a Task - use updateWorkPackage API
        const taskUuid = wpUuid || (selectedTask as any).uuid;
        await openProjectService.updateWorkPackage(taskUuid, {
          priority_id: priorityId,
        });
        // Refresh work packages
        const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
        if (wpResponse.success && wpResponse.data) {
          setWorkPackages(wpResponse.data);
        }
      }
    } catch (err) {
      console.error('Error updating priority:', err);
    }
    setPriorityPopoverAnchor(null);
    setSelectedTask(null);
  };

  // Update dates - handles Projects, Work Package Groups, and Tasks
  const handleUpdateDates = async () => {
    if (!selectedTask) return;
    try {
      // Detect entity type similar to handleUpdateOwner
      const projectUuid = (selectedTask as any).project_uuid;
      const groupUuid = (selectedTask as any).group_uuid;
      const wpUuid = (selectedTask as any).wp_uuid;
      
      // Check if this is a Project (has project_uuid but no group_uuid or wp_uuid)
      const isProject = projectUuid && !groupUuid && !wpUuid;
      
      if (isProject) {
        // This is a Project - use updateProject API
        await openProjectService.updateProject(projectUuid, {
          start_date: selectedStartDate?.format('YYYY-MM-DD'),
          due_date: selectedDueDate?.format('YYYY-MM-DD'),
        });
        // Refresh projects
        const projectsResponse = await openProjectService.getProjects({ limit: 500, offset: 0 });
        if (projectsResponse.success && projectsResponse.data) {
          setProjects(projectsResponse.data);
        }
      } else if (groupUuid) {
        // This is a Work Package Group - use updateWorkPackageGroup API
        await openProjectService.updateWorkPackageGroup(groupUuid, {
          start_date: selectedStartDate?.format('YYYY-MM-DD'),
          due_date: selectedDueDate?.format('YYYY-MM-DD'),
        });
        // Refresh work package groups
        const wpGroupsResponse = await openProjectService.getWorkPackageGroups();
        if (wpGroupsResponse.success && wpGroupsResponse.data) {
          setWorkPackageGroups(wpGroupsResponse.data);
        }
      } else {
        // This is a Task - use updateWorkPackage API
        const taskUuid = wpUuid || (selectedTask as any).uuid;
        await openProjectService.updateWorkPackage(taskUuid, {
          start_date: selectedStartDate?.format('YYYY-MM-DD'),
          due_date: selectedDueDate?.format('YYYY-MM-DD'),
        });
        // Refresh work packages
        const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
        if (wpResponse.success && wpResponse.data) {
          setWorkPackages(wpResponse.data);
        }
      }
    } catch (err) {
      console.error('Error updating dates:', err);
    }
    setDatePickerAnchor(null);
    setSelectedTask(null);
  };

  const CurvedConnector = ({ isLast, color }: { isLast: boolean; color: string }) => (
    <Box
      sx={{
        position: 'relative',
        width: 32,
        height: '100%',
        minHeight: 44,
        ml: 1,
      }}
    >
      {/* Vertical line from top to curve start */}
      <Box
        sx={{
          position: 'absolute',
          left: 8,
          top: 0,
          width: 2,
          height: 'calc(50% - 8px)',
          bgcolor: color,
        }}
      />
      {/* Curved corner using border-radius */}
      <Box
        sx={{
          position: 'absolute',
          left: 8,
          top: 'calc(50% - 10px)',
          width: 16,
          height: 16,
          borderLeft: `2px solid ${color}`,
          borderBottom: `2px solid ${color}`,
          borderBottomLeftRadius: '12px',
          bgcolor: 'transparent',
        }}
      />
      {/* Horizontal line extending from curve */}
      <Box
        sx={{
          position: 'absolute',
          left: 22,
          top: 'calc(50% + 4px)',
          width: 10,
          height: 2,
          bgcolor: color,
        }}
      />
      {/* Vertical line continuing down (only if not last) */}
      {!isLast && (
        <Box
          sx={{
            position: 'absolute',
            left: 8,
            top: 'calc(50% - 8px)',
            width: 2,
            height: 'calc(50% + 8px)',
            bgcolor: color,
          }}
        />
      )}
    </Box>
  );

  // Column header for Task rows (no Collaborators column - Tasks only have Owner)
  const renderColumnHeader = (isSubitem = false, label = 'Task', groupColor?: string) => (
    <Box
      sx={{
        display: 'grid',
        // Task header has 9 columns (no Collaborators), subitem has 7 columns
        gridTemplateColumns: isSubitem
          ? '24px 32px 1fr 100px 120px 100px 40px'
          : '32px 32px 1fr 100px 120px 100px 160px 100px 40px',
        alignItems: 'center',
        bgcolor: isDark ? '#2c2f33' : '#f5f6f8',
        borderTop: `1px solid ${colors.border}`,
        borderBottom: `1px solid ${colors.border}`,
        py: 1,
        px: 1,
        ml: isSubitem ? 4 : 0,
        position: 'sticky',
        top: 0,
        zIndex: 1,
      }}
    >
      {!isSubitem && <Box />}
      <Box />
      <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, pl: 1 }}>
        {isSubitem ? 'Subitem' : label}
      </Typography>
      <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
        Owner
      </Typography>
      {/* No Collaborators column for Tasks - Tasks only have Owner */}
      <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
        Status
      </Typography>
      {!isSubitem && (
        <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
          Duration
        </Typography>
      )}
      <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
        {isSubitem ? 'Due Date' : 'Timeline'}
      </Typography>
      {!isSubitem && (
        <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
          Priority
        </Typography>
      )}
      <Box />
    </Box>
  );

  // Universal column header for all levels (Project, Work Package, Task, Sub Task)
  // Note: Task and Sub Task levels do NOT have Collaborators column (they only have Owner)
  // Note: Duration column appears for Task and Sub Task levels (not Project or Work Package)
  const renderUniversalColumnHeader = (level: 'project' | 'workpackage' | 'task' | 'subtask', groupColor: string) => {
    const levelLabels = { project: 'Project', workpackage: 'Work Package', task: 'Task', subtask: 'Sub Task' };
    const indentPx = level === 'project' ? 0 : level === 'workpackage' ? 40 : level === 'task' ? 80 : 120;
    // Task and Sub Task levels have 9 columns (no Collaborators, has Duration)
    // Project/WorkPackage levels have 9 columns (has Collaborators, no Duration)
    const gridColumns = (level === 'task' || level === 'subtask')
      ? '32px 32px 1fr 100px 120px 100px 160px 100px 40px'
      : '32px 32px 1fr 100px 120px 120px 160px 100px 40px';
    
    return (
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: gridColumns,
          alignItems: 'center',
          bgcolor: isDark ? '#2c2f33' : '#f5f6f8',
          borderTop: `1px solid ${colors.border}`,
          borderBottom: `1px solid ${colors.border}`,
          borderLeft: `4px solid ${groupColor}`,
          py: 0.75,
          px: 1,
          ml: `${indentPx}px`,
        }}
      >
        <Box />
        <Box />
        <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, pl: 1 }}>
          {levelLabels[level]}
        </Typography>
        <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
          Owner
        </Typography>
        {level !== 'task' && level !== 'subtask' && (
          <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
            Collaborators
          </Typography>
        )}
        <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
          Status
        </Typography>
        {/* Duration column for Task and Sub Task levels */}
        {(level === 'task' || level === 'subtask') && (
          <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
            Duration
          </Typography>
        )}
        <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
          Timeline
        </Typography>
        <Typography sx={{ color: isDark ? '#9fadbc' : '#676879', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
          Priority
        </Typography>
        <Box />
      </Box>
    );
  };

  // Universal row renderer for all 3 levels (Project, Work Package, Task)
  // Columns per level:
  // - Task: Checkbox, Expand, Name, Owner, Status, Duration, Timeline, Priority, More (9 columns)
  // - Project/WorkPackage: Checkbox, Expand, Name, Owner, Collaborators, Status, Timeline, Priority, More (9 columns, no Duration)
  const renderUniversalRow = (
    data: any,
    level: 'project' | 'workpackage' | 'task',
    groupColor: string,
    isExpanded: boolean,
    onToggle: () => void,
    hasChildren: boolean,
    childCount: number,
    isLast: boolean,
    showConnector: boolean,
    projectName?: string
  ) => {
    const id = data.uuid || data.wp_uuid || String(data.id);
    const name = data.name || data.subject || 'Unnamed';
    const ownerName = data.assigned_to_name;
    const ownerPhoto = data.assigned_to_photo;
    const statusName = data.status_name || 'Not Started';
    const priorityName = data.priority_name || 'Normal';
    const estimatedHours = data.estimated_hours;
    const startDate = data.start_date;
    const dueDate = data.due_date;
    
    const indentPx = level === 'project' ? 0 : level === 'workpackage' ? 40 : 80;
    // Use white background for all levels including tasks
    const rowBgColor = colors.rowBg;
    
    return (
      <Box
        key={id}
        sx={{
          display: 'flex',
          alignItems: 'stretch',
          minHeight: level === 'task' ? 38 : 42,
        }}
      >
        {/* Curved Connector for nested levels */}
        {showConnector && (
          <Box sx={{ width: indentPx, display: 'flex', alignItems: 'stretch', flexShrink: 0 }}>
            <Box sx={{ position: 'relative', width: '100%', minHeight: '100%' }}>
              {/* Vertical line */}
              <Box sx={{ 
                position: 'absolute', 
                left: level === 'task' ? 48 : 8, 
                top: 0, 
                width: 2, 
                height: isLast ? '50%' : '100%', 
                bgcolor: groupColor 
              }} />
              {/* Curved corner */}
              <Box sx={{
                position: 'absolute',
                left: level === 'task' ? 48 : 8,
                top: 'calc(50% - 10px)',
                width: 14,
                height: 14,
                borderLeft: `2px solid ${groupColor}`,
                borderBottom: `2px solid ${groupColor}`,
                borderBottomLeftRadius: '10px',
              }} />
              {/* Horizontal line */}
              <Box sx={{
                position: 'absolute',
                left: level === 'task' ? 60 : 20,
                top: 'calc(50% + 2px)',
                width: level === 'task' ? 20 : 20,
                height: 2,
                bgcolor: groupColor,
              }} />
            </Box>
          </Box>
        )}
        
        {/* Row Content */}
        <Box
          sx={{
            display: 'grid',
            // Task level has 9 columns (no Collaborators, has Duration)
            // Project/WorkPackage levels have 9 columns (has Collaborators, no Duration)
            gridTemplateColumns: level === 'task' 
              ? '32px 32px 1fr 100px 120px 100px 160px 100px 40px'
              : '32px 32px 1fr 100px 120px 120px 160px 100px 40px',
            alignItems: 'center',
            bgcolor: rowBgColor,
            borderBottom: `1px solid ${colors.border}`,
            borderLeft: showConnector ? 'none' : `4px solid ${groupColor}`,
            py: 0.5,
            px: 1,
            flex: 1,
            transition: 'background-color 0.15s',
            '&:hover': { bgcolor: colors.rowHover },
          }}
        >
          {/* Checkbox */}
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <input 
              type="checkbox"
              checked={selectedItems.has(id)}
              onChange={() => handleCheckboxToggle(id)}
              onClick={(e) => e.stopPropagation()}
              style={{ width: 16, height: 16, accentColor: '#0073ea', cursor: 'pointer' }}
            />
          </Box>

          {/* Expand/Collapse Arrow - show for all levels including tasks (for sub-tasks) */}
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <IconButton 
              size="small" 
              onClick={(e) => { e.stopPropagation(); onToggle(); }} 
              sx={{ color: colors.textMuted, p: 0.25, '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' } }}
            >
              {isExpanded ? <ExpandMoreIcon sx={{ fontSize: 18 }} /> : <ChevronRightIcon sx={{ fontSize: 18 }} />}
            </IconButton>
          </Box>

          {/* Name with icon and child count */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 1, overflow: 'hidden' }} onClick={hasChildren ? onToggle : undefined}>
            {level === 'project' && <FolderIcon sx={{ fontSize: 18, color: groupColor, flexShrink: 0 }} />}
            {level === 'workpackage' && <Box sx={{ width: 10, height: 10, borderRadius: '2px', bgcolor: groupColor, flexShrink: 0 }} />}
            <Typography
              sx={{
                color: colors.text,
                fontSize: level === 'project' ? '0.9rem' : '0.85rem',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontWeight: level === 'project' ? 600 : level === 'workpackage' ? 500 : 400,
                flex: 1,
                cursor: hasChildren ? 'pointer' : 'default',
              }}
            >
              {name}
            </Typography>
            {hasChildren && childCount > 0 && (
              <Chip
                label={childCount}
                size="small"
                sx={{
                  height: 18,
                  fontSize: '0.65rem',
                  bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                  color: colors.textSecondary,
                  minWidth: 24,
                }}
              />
            )}
            {projectName && (
              <Typography
                sx={{
                  color: colors.textMuted,
                  fontSize: '0.75rem',
                  ml: 1,
                  fontWeight: 400,
                  flexShrink: 0,
                }}
              >
                {projectName}
              </Typography>
            )}
            <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25, flexShrink: 0 }}>
              <ChatIcon sx={{ fontSize: 14 }} />
            </IconButton>
          </Box>

          {/* Owner Column - Clickable for all levels */}
          <Box 
            sx={{ display: 'flex', justifyContent: 'center', cursor: 'pointer' }} 
            onClick={(e) => handleOwnerClick(e, data)}
          >
            {ownerName ? (
              <Tooltip title={`${ownerName} (click to change)`} arrow>
                <Avatar
                  src={getEmployeePhoto(ownerPhoto || ownerName)}
                  sx={{
                    width: 28,
                    height: 28,
                    fontSize: '0.75rem',
                    bgcolor: stringToColor(ownerName),
                    border: `2px solid ${rowBgColor}`,
                    cursor: 'pointer',
                    '&:hover': { boxShadow: '0 0 0 2px #0073ea' },
                  }}
                >
                  {ownerName.charAt(0).toUpperCase()}
                </Avatar>
              </Tooltip>
            ) : (
              <Tooltip title="Assign owner" arrow>
                <Avatar sx={{ 
                  width: 28, 
                  height: 28, 
                  bgcolor: 'transparent', 
                  border: `1px dashed ${colors.textMuted}`, 
                  cursor: 'pointer', 
                  '&:hover': { borderColor: '#0073ea', bgcolor: 'rgba(0,115,234,0.1)' } 
                }}>
                  <AddIcon sx={{ fontSize: 14, color: colors.textMuted }} />
                </Avatar>
              </Tooltip>
            )}
          </Box>

          {/* Collaborators Column - Only for Project and Work Package levels, NOT Task */}
          {level !== 'task' && (() => {
            const membersPreview = (data as any).members_preview || [];
            const membersCount = parseInt((data as any).members_count || '0', 10);
            const displayMembers = membersPreview.slice(0, 2);
            const remainingCount = membersCount - displayMembers.length;
            
            return (
              <Box 
                sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer' }} 
                onClick={(e) => handleCollaboratorClick(e, data)}
              >
                {displayMembers.length > 0 ? (
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', position: 'relative' }}>
                      {displayMembers.map((member: any, idx: number) => {
                        const memberName = member.full_name || member.email || 'Unknown';
                        return (
                          <Tooltip key={member.user_uuid || idx} title={memberName} arrow>
                            <Avatar
                              src={member.photo || getEmployeePhoto(memberName)}
                              sx={{
                                width: 26,
                                height: 26,
                                fontSize: '0.7rem',
                                bgcolor: stringToColor(memberName),
                                border: `2px solid ${rowBgColor}`,
                                ml: idx > 0 ? -1 : 0,
                                zIndex: displayMembers.length - idx,
                                cursor: 'pointer',
                                '&:hover': { zIndex: 10, transform: 'scale(1.1)' },
                                transition: 'transform 0.15s',
                              }}
                            >
                              {memberName.charAt(0).toUpperCase()}
                            </Avatar>
                          </Tooltip>
                        );
                      })}
                    </Box>
                    {remainingCount > 0 && (
                      <Box
                        sx={{
                          ml: 0.5,
                          bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                          color: colors.text,
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          px: 0.75,
                          py: 0.25,
                          borderRadius: '10px',
                          minWidth: 24,
                          textAlign: 'center',
                        }}
                      >
                        +{remainingCount}
                      </Box>
                    )}
                  </Box>
                ) : (
                  <Tooltip title="Add collaborators" arrow>
                    <Avatar sx={{ 
                      width: 28, 
                      height: 28, 
                      bgcolor: 'transparent', 
                      border: `1px dashed ${colors.textMuted}`, 
                      cursor: 'pointer', 
                      '&:hover': { borderColor: '#0073ea', bgcolor: 'rgba(0,115,234,0.1)' } 
                    }}>
                      <AddIcon sx={{ fontSize: 14, color: colors.textMuted }} />
                    </Avatar>
                  </Tooltip>
                )}
              </Box>
            );
          })()}

          {/* Status Column - Clickable for all levels */}
          <Box 
            sx={{ display: 'flex', justifyContent: 'center', px: 0.5, cursor: 'pointer' }} 
            onClick={(e) => handleStatusClick(e, data, level)}
          >
            <Box
              sx={{
                bgcolor: getStatusColor(statusName),
                color: '#ffffff',
                textAlign: 'center',
                py: 0.5,
                px: 1,
                borderRadius: '4px',
                fontSize: '0.7rem',
                fontWeight: 500,
                width: '100%',
                cursor: 'pointer',
                transition: 'all 0.15s',
                '&:hover': { opacity: 0.85 },
              }}
            >
              {statusName}
            </Box>
          </Box>

          {/* Duration Column - Only for Task level (not Project or Work Package) */}
          {level === 'task' && (
            <Box 
              sx={{ display: 'flex', justifyContent: 'center', cursor: 'pointer' }} 
              onClick={(e) => handleDurationClick(e, data)}
            >
              <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', textAlign: 'center', '&:hover': { color: '#0073ea' } }}>
                {estimatedHours ? formatDurationDisplay(estimatedHours) : calculateDuration(startDate, dueDate)}
              </Typography>
            </Box>
          )}

          {/* Timeline Column - Clickable for all levels */}
          <Box 
            sx={{ display: 'flex', justifyContent: 'center', px: 0.5, cursor: 'pointer' }} 
            onClick={(e) => handleTimelineClick(e, data, 'due')}
          >
            {startDate || dueDate ? (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                  px: 1,
                  py: 0.25,
                  borderRadius: '4px',
                  transition: 'all 0.15s',
                  '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' },
                }}
              >
                <Box
                  sx={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    bgcolor: dueDate && new Date(dueDate) < new Date() ? '#e2445c' : '#579bfc',
                  }}
                />
                <Typography sx={{ color: colors.textSecondary, fontSize: '0.65rem' }}>
                  {formatTimeline(startDate, dueDate)}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ px: 1, py: 0.25, borderRadius: '4px', '&:hover': { bgcolor: 'rgba(0,115,234,0.1)' } }}>
                <Typography sx={{ color: colors.textMuted, fontSize: '0.75rem' }}>Set dates</Typography>
              </Box>
            )}
          </Box>

          {/* Priority Column - Clickable for all levels */}
          <Box 
            sx={{ display: 'flex', justifyContent: 'center', px: 0.5, cursor: 'pointer' }} 
            onClick={(e) => handlePriorityClick(e, data)}
          >
            <Box
              sx={{
                bgcolor: getPriorityColor(priorityName),
                color: '#ffffff',
                textAlign: 'center',
                py: 0.5,
                px: 1,
                borderRadius: '4px',
                fontSize: '0.7rem',
                fontWeight: 500,
                width: '100%',
                cursor: 'pointer',
                transition: 'all 0.15s',
                '&:hover': { opacity: 0.85 },
              }}
            >
              {priorityName}
            </Box>
          </Box>

          {/* Empty placeholder for grid alignment (removed more actions) */}
          <Box />
        </Box>
      </Box>
    );
  };

  // Add inline row for creating new items
  const renderAddRow = (level: 'project' | 'workpackage' | 'task', groupColor: string, projectUuid?: string, wpGroupId?: string) => {
    const indentPx = level === 'project' ? 0 : level === 'workpackage' ? 40 : 80;
    const isAdding = level === 'workpackage' ? addingWPInProject === projectUuid : addingTaskInGroup === wpGroupId;
    const labels = { project: 'Add project', workpackage: 'Add work package', task: 'Add task' };
    
    if (!isAdding) {
      return (
        <Box
          onClick={() => {
            if (level === 'workpackage' && projectUuid) handleAddWPClick(projectUuid);
            else if (level === 'task' && wpGroupId) handleAddTaskClick(wpGroupId);
          }}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            ml: `${indentPx}px`,
            py: 0.75,
            px: 2,
            cursor: 'pointer',
            color: colors.textMuted,
            borderLeft: `4px solid ${groupColor}`,
            bgcolor: colors.rowBg,
            borderBottom: `1px solid ${colors.border}`,
            '&:hover': { bgcolor: colors.rowHover, color: '#0073ea' },
          }}
        >
          <AddIcon sx={{ fontSize: 16 }} />
          <Typography sx={{ fontSize: '0.8rem' }}>{labels[level]}</Typography>
        </Box>
      );
    }
    
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          ml: `${indentPx}px`,
          py: 0.5,
          px: 2,
          borderLeft: `4px solid ${groupColor}`,
          bgcolor: colors.rowBg,
          borderBottom: `1px solid ${colors.border}`,
        }}
      >
        <TextField
          autoFocus
          size="small"
          value={level === 'workpackage' ? newWPName : newTaskName}
          onChange={(e) => level === 'workpackage' ? setNewWPName(e.target.value) : setNewTaskName(e.target.value)}
          placeholder={`Enter ${level} name...`}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (level === 'workpackage' && projectUuid) handleCreateWorkPackageGroup(projectUuid);
              else if (level === 'task' && projectUuid) handleCreateTask(projectUuid, wpGroupId);
            }
            if (e.key === 'Escape') {
              if (level === 'workpackage') setAddingWPInProject(null);
              else setAddingTaskInGroup(null);
            }
          }}
          sx={{
            flex: 1,
            '& .MuiOutlinedInput-root': {
              bgcolor: colors.rowBg,
              '& fieldset': { borderColor: colors.border },
            },
            '& .MuiInputBase-input': { color: colors.text, fontSize: '0.85rem', py: 0.75 },
          }}
        />
        <IconButton
          size="small"
          onClick={() => {
            if (level === 'workpackage' && projectUuid) handleCreateWorkPackageGroup(projectUuid);
            else if (level === 'task' && projectUuid) handleCreateTask(projectUuid, wpGroupId);
          }}
          disabled={level === 'workpackage' ? isCreatingWP : isCreatingTask}
          sx={{ color: '#0073ea' }}
        >
          {(level === 'workpackage' ? isCreatingWP : isCreatingTask) ? <CircularProgress size={16} /> : <CheckIcon sx={{ fontSize: 18 }} />}
        </IconButton>
        <IconButton
          size="small"
          onClick={() => {
            if (level === 'workpackage') setAddingWPInProject(null);
            else setAddingTaskInGroup(null);
          }}
          sx={{ color: colors.textMuted }}
        >
          <CloseIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>
    );
  };

  // Render Work Package row (Monday.com's Task row) with all columns
  const renderWorkPackageRow = (wpGroup: any, projectColor: string, isExpanded: boolean, onToggle: () => void) => {
    const wpId = wpGroup.uuid || String(wpGroup.id);
    const taskCount = wpGroup.tasks?.length || 0;
    
    // Get aggregated data for the work package (from first task or defaults)
    const firstTask = wpGroup.tasks?.[0];
    const wpOwner = wpGroup.assigned_to_name || firstTask?.assigned_to_name;
    const wpOwnerPhoto = wpGroup.assigned_to_photo || firstTask?.assigned_to_photo;
    const wpStatus = wpGroup.status_name || 'Not Started';
    const wpPriority = wpGroup.priority_name || 'Normal';
    const wpDuration = wpGroup.estimated_hours || wpGroup.duration;
    const wpStartDate = wpGroup.start_date;
    const wpDueDate = wpGroup.due_date;

    return (
      <Box
        key={wpId}
        sx={{
          display: 'grid',
          // Work Package level: no Duration column (9 columns: Checkbox, Expand, Name, Owner, Collaborators, Status, Timeline, Priority, More)
          gridTemplateColumns: '32px 32px 1fr 100px 120px 120px 160px 100px 40px',
          alignItems: 'center',
          bgcolor: colors.rowBg,
          borderBottom: `1px solid ${colors.border}`,
          borderLeft: `4px solid ${projectColor}`,
          py: 0.75,
          px: 1,
          minHeight: 44,
          transition: 'background-color 0.15s',
          '&:hover': { bgcolor: colors.rowHover },
        }}
      >
        {/* Checkbox */}
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <input 
            type="checkbox"
            checked={selectedItems.has(wpId)}
            onChange={() => handleCheckboxToggle(wpId)}
            onClick={(e) => e.stopPropagation()}
            style={{ width: 16, height: 16, accentColor: '#0073ea', cursor: 'pointer' }}
          />
        </Box>

        {/* Expand/Collapse */}
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <IconButton size="small" onClick={onToggle} sx={{ color: colors.textMuted, p: 0.25 }}>
            {isExpanded ? <ExpandMoreIcon sx={{ fontSize: 18 }} /> : <ChevronRightIcon sx={{ fontSize: 18 }} />}
          </IconButton>
        </Box>

        {/* Work Package Name with task count */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 1, overflow: 'hidden' }} onClick={onToggle}>
          <Box sx={{ width: 10, height: 10, borderRadius: '2px', bgcolor: wpGroup.color || projectColor, flexShrink: 0 }} />
          <Typography
            sx={{
              color: colors.text,
              fontSize: '0.9rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontWeight: 500,
              flex: 1,
              cursor: 'pointer',
            }}
          >
            {wpGroup.name}
          </Typography>
          <Chip
            label={taskCount}
            size="small"
            sx={{
              height: 18,
              fontSize: '0.65rem',
              bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
              color: colors.textSecondary,
              minWidth: 24,
            }}
          />
        </Box>

        {/* Owner Column */}
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          {wpOwner ? (
            <Tooltip title={wpOwner} arrow>
              <Avatar
                src={getEmployeePhoto(wpOwnerPhoto || wpOwner)}
                sx={{
                  width: 28,
                  height: 28,
                  fontSize: '0.75rem',
                  bgcolor: stringToColor(wpOwner),
                  border: `2px solid ${colors.rowBg}`,
                }}
              >
                {wpOwner.charAt(0).toUpperCase()}
              </Avatar>
            </Tooltip>
          ) : (
            <Tooltip title="Assign owner" arrow>
              <Avatar sx={{ width: 28, height: 28, bgcolor: 'transparent', border: `1px dashed ${colors.textMuted}` }}>
                <AddIcon sx={{ fontSize: 14, color: colors.textMuted }} />
              </Avatar>
            </Tooltip>
          )}
        </Box>

        {/* Collaborators Column */}
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Tooltip title="Add collaborators" arrow>
            <Avatar sx={{ width: 28, height: 28, bgcolor: 'transparent', border: `1px dashed ${colors.textMuted}` }}>
              <AddIcon sx={{ fontSize: 14, color: colors.textMuted }} />
            </Avatar>
          </Tooltip>
        </Box>

        {/* Status Column */}
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }}>
          <Box
            sx={{
              bgcolor: getStatusColor(wpStatus),
              color: '#ffffff',
              textAlign: 'center',
              py: 0.5,
              px: 1,
              borderRadius: '4px',
              fontSize: '0.7rem',
              fontWeight: 500,
              width: '100%',
            }}
          >
            {wpStatus}
          </Box>
        </Box>

        {/* Duration Column - REMOVED: Duration only appears for Tasks, not Work Packages */}

        {/* Timeline Column */}
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }}>
          {wpStartDate || wpDueDate ? (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
                borderRadius: '4px',
                px: 1,
                py: 0.25,
              }}
            >
              <Typography sx={{ color: colors.textSecondary, fontSize: '0.7rem' }}>
                {wpStartDate ? formatDate(wpStartDate) : ''} - {wpDueDate ? formatDate(wpDueDate) : ''}
              </Typography>
            </Box>
          ) : (
            <Typography sx={{ color: colors.textMuted, fontSize: '0.75rem' }}>Set dates</Typography>
          )}
        </Box>

        {/* Priority Column */}
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }}>
          <Box
            sx={{
              bgcolor: getPriorityColor(wpPriority),
              color: '#ffffff',
              textAlign: 'center',
              py: 0.5,
              px: 1,
              borderRadius: '4px',
              fontSize: '0.7rem',
              fontWeight: 500,
              width: '100%',
            }}
          >
            {wpPriority}
          </Box>
        </Box>

        {/* Empty placeholder for grid alignment (no more actions for WP groups) */}
        <Box />
      </Box>
    );
  };

  const renderTaskRow = (task: WorkPackage, groupColor: string, hasSubitems = false, subitemCount = 0) => {
    const taskId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
    const isExpanded = expandedWorkPackages.has(taskId);

    return (
      <Box
        key={taskId}
        sx={{
          display: 'grid',
          // Task rows have 9 columns (no Collaborators column - tasks only have Owner)
          gridTemplateColumns: '32px 32px 1fr 100px 120px 100px 160px 100px 40px',
          alignItems: 'center',
          bgcolor: colors.rowBg,
          borderBottom: `1px solid ${colors.border}`,
          borderLeft: `3px solid ${groupColor}`,
          py: 0.75,
          px: 1,
          minHeight: 40,
          transition: 'background-color 0.15s',
          '&:hover': { bgcolor: colors.rowHover },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <input 
            type="checkbox"
            checked={selectedItems.has(taskId)}
            onChange={() => handleCheckboxToggle(taskId)}
            onClick={(e) => e.stopPropagation()}
            style={{ width: 16, height: 16, accentColor: '#0073ea', cursor: 'pointer' }}
          />
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              toggleWorkPackage(taskId);
            }}
            sx={{
              p: 0.25,
              color: colors.textMuted,
              '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' },
            }}
          >
            {isExpanded ? <ExpandMoreIcon sx={{ fontSize: 18 }} /> : <ChevronRightIcon sx={{ fontSize: 18 }} />}
          </IconButton>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 1, overflow: 'hidden' }}>
          <Typography
            sx={{
              color: colors.text,
              fontSize: '0.875rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontWeight: 400,
              flex: 1,
            }}
          >
            {task.subject}
          </Typography>
          {hasSubitems && (
            <Chip
              label={subitemCount}
              size="small"
              sx={{
                height: 18,
                fontSize: '0.7rem',
                bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                color: colors.textSecondary,
              }}
            />
          )}
          <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
            <ChatIcon sx={{ fontSize: 14 }} />
          </IconButton>
        </Box>

        {/* Owner Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center' }} onClick={(e) => handleOwnerClick(e, task)}>
          {task.assigned_to_name ? (
            <Tooltip title={`${task.assigned_to_name} (click to change)`} arrow>
              <Avatar
                src={getEmployeePhoto(task.assigned_to_photo || task.assigned_to_name)}
                sx={{
                  width: 28,
                  height: 28,
                  fontSize: '0.75rem',
                  bgcolor: stringToColor(task.assigned_to_name),
                  border: `2px solid ${colors.rowBg}`,
                  cursor: 'pointer',
                  '&:hover': { boxShadow: '0 0 0 2px #0073ea' },
                }}
              >
                {task.assigned_to_name.charAt(0).toUpperCase()}
              </Avatar>
            </Tooltip>
          ) : (
            <Tooltip title="Assign owner" arrow>
              <Avatar sx={{ width: 28, height: 28, bgcolor: 'transparent', border: `1px dashed ${colors.textMuted}`, cursor: 'pointer', '&:hover': { borderColor: '#0073ea', bgcolor: 'rgba(0,115,234,0.1)' } }}>
                <AddIcon sx={{ fontSize: 14, color: colors.textMuted }} />
              </Avatar>
            </Tooltip>
          )}
        </Box>

        {/* No Collaborators Column for Tasks - Tasks only have Owner */}

        {/* Status Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }} onClick={(e) => handleStatusClick(e, task, 'task')}>
          <Box
            sx={{
              bgcolor: getStatusColor(task.status_name || ''),
              color: '#ffffff',
              textAlign: 'center',
              py: 0.5,
              px: 1,
              borderRadius: '4px',
              fontSize: '0.7rem',
              fontWeight: 500,
              width: '100%',
              cursor: 'pointer',
              transition: 'all 0.15s',
              '&:hover': { opacity: 0.85, transform: 'scale(1.02)' },
            }}
          >
            {task.status_name || 'New'}
          </Box>
        </Box>

        {/* Duration Column - Clickable (Text Field) */}
        <Box sx={{ display: 'flex', justifyContent: 'center', cursor: 'pointer' }} onClick={(e) => handleDurationClick(e, task)}>
          <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', textAlign: 'center', '&:hover': { color: '#0073ea' } }}>
            {task.estimated_hours ? formatDurationDisplay(task.estimated_hours) : calculateDuration(task.start_date, task.due_date)}
          </Typography>
        </Box>

        {/* Timeline Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5, cursor: 'pointer' }} onClick={(e) => handleTimelineClick(e, task, 'due')}>
          {task.start_date || task.due_date ? (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                px: 1,
                py: 0.25,
                borderRadius: '4px',
                transition: 'all 0.15s',
                '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' },
              }}
            >
              <Box
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  bgcolor: task.due_date && new Date(task.due_date) < new Date() ? '#e2445c' : '#579bfc',
                }}
              />
              <Typography sx={{ color: colors.textSecondary, fontSize: '0.65rem' }}>
                {formatTimeline(task.start_date, task.due_date)}
              </Typography>
            </Box>
          ) : (
            <Box sx={{ px: 1, py: 0.25, borderRadius: '4px', '&:hover': { bgcolor: 'rgba(0,115,234,0.1)' } }}>
              <Typography sx={{ color: colors.textMuted, fontSize: '0.75rem' }}>Set dates</Typography>
            </Box>
          )}
        </Box>

        {/* Priority Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }} onClick={(e) => handlePriorityClick(e, task)}>
          <Box
            sx={{
              bgcolor: getPriorityColor(task.priority_name),
              color: '#ffffff',
              textAlign: 'center',
              py: 0.5,
              px: 1,
              borderRadius: '4px',
              fontSize: '0.7rem',
              fontWeight: 500,
              width: '100%',
              cursor: 'pointer',
              transition: 'all 0.15s',
              '&:hover': { opacity: 0.85, transform: 'scale(1.02)' },
            }}
          >
            {task.priority_name || 'Normal'}
          </Box>
        </Box>

        {/* Empty placeholder for grid alignment (removed more actions) */}
        <Box />
      </Box>
    );
  };

  // Sub-task row with ALL Task fields (Owner, Status, Duration, Timeline, Priority) - all clickable
  const renderSubitemRow = (task: WorkPackage, groupColor: string, isLast: boolean) => {
    const subitemId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
    
    return (
      <Box
        key={subitemId}
        sx={{
          display: 'grid',
          // Sub-task has same 9 columns as Task (no Collaborators, has Duration)
          gridTemplateColumns: '32px 32px 1fr 100px 120px 100px 160px 100px 40px',
          alignItems: 'center',
          bgcolor: colors.rowBg,
          borderBottom: `1px solid ${colors.border}`,
          borderLeft: `3px solid ${groupColor}`,
          py: 0.75,
          px: 1,
          minHeight: 38,
          ml: '120px', // Sub-task indent: task indent (80px) + additional (40px)
          transition: 'background-color 0.15s',
          '&:hover': { bgcolor: colors.rowHover },
        }}
      >
        {/* Checkbox Column */}
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <input 
            type="checkbox"
            checked={selectedItems.has(subitemId)}
            onChange={() => handleCheckboxToggle(subitemId)}
            onClick={(e) => e.stopPropagation()}
            style={{ width: 16, height: 16, accentColor: '#0073ea', cursor: 'pointer' }}
          />
        </Box>

        {/* Empty expand column (sub-tasks don't have children) */}
        <Box />

        {/* Name Column */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 1, overflow: 'hidden' }}>
          <Typography
            sx={{
              color: colors.text,
              fontSize: '0.875rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontWeight: 400,
              flex: 1,
            }}
          >
            {task.subject}
          </Typography>
          <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
            <ChatIcon sx={{ fontSize: 14 }} />
          </IconButton>
        </Box>

        {/* Owner Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center' }} onClick={(e) => handleOwnerClick(e, task)}>
          {task.assigned_to_name ? (
            <Tooltip title={`${task.assigned_to_name} (click to change)`} arrow>
              <Avatar
                src={getEmployeePhoto(task.assigned_to_photo || task.assigned_to_name)}
                sx={{
                  width: 28,
                  height: 28,
                  fontSize: '0.75rem',
                  bgcolor: stringToColor(task.assigned_to_name),
                  border: `2px solid ${colors.rowBg}`,
                  cursor: 'pointer',
                  '&:hover': { boxShadow: '0 0 0 2px #0073ea' },
                }}
              >
                {task.assigned_to_name.charAt(0).toUpperCase()}
              </Avatar>
            </Tooltip>
          ) : (
            <Tooltip title="Assign owner" arrow>
              <Avatar sx={{ width: 28, height: 28, bgcolor: 'transparent', border: `1px dashed ${colors.textMuted}`, cursor: 'pointer', '&:hover': { borderColor: '#0073ea', bgcolor: 'rgba(0,115,234,0.1)' } }}>
                <AddIcon sx={{ fontSize: 14, color: colors.textMuted }} />
              </Avatar>
            </Tooltip>
          )}
        </Box>

        {/* Status Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }} onClick={(e) => handleStatusClick(e, task, 'task')}>
          <Box
            sx={{
              bgcolor: getStatusColor(task.status_name || ''),
              color: '#ffffff',
              textAlign: 'center',
              py: 0.5,
              px: 1,
              borderRadius: '4px',
              fontSize: '0.7rem',
              fontWeight: 500,
              width: '100%',
              cursor: 'pointer',
              transition: 'all 0.15s',
              '&:hover': { opacity: 0.85, transform: 'scale(1.02)' },
            }}
          >
            {task.status_name || 'New'}
          </Box>
        </Box>

        {/* Duration Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center', cursor: 'pointer' }} onClick={(e) => handleDurationClick(e, task)}>
          <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', textAlign: 'center', '&:hover': { color: '#0073ea' } }}>
            {task.estimated_hours ? formatDurationDisplay(task.estimated_hours) : calculateDuration(task.start_date, task.due_date)}
          </Typography>
        </Box>

        {/* Timeline Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5, cursor: 'pointer' }} onClick={(e) => handleTimelineClick(e, task, 'due')}>
          {task.start_date || task.due_date ? (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                px: 1,
                py: 0.25,
                borderRadius: '4px',
                transition: 'all 0.15s',
                '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' },
              }}
            >
              <Box
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  bgcolor: task.due_date && new Date(task.due_date) < new Date() ? '#e2445c' : '#579bfc',
                }}
              />
              <Typography sx={{ color: colors.textSecondary, fontSize: '0.65rem' }}>
                {formatTimeline(task.start_date, task.due_date)}
              </Typography>
            </Box>
          ) : (
            <Box sx={{ px: 1, py: 0.25, borderRadius: '4px', '&:hover': { bgcolor: 'rgba(0,115,234,0.1)' } }}>
              <Typography sx={{ color: colors.textMuted, fontSize: '0.75rem' }}>Set dates</Typography>
            </Box>
          )}
        </Box>

        {/* Priority Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }} onClick={(e) => handlePriorityClick(e, task)}>
          <Box
            sx={{
              bgcolor: getPriorityColor(task.priority_name),
              color: '#ffffff',
              textAlign: 'center',
              py: 0.5,
              px: 1,
              borderRadius: '4px',
              fontSize: '0.7rem',
              fontWeight: 500,
              width: '100%',
              cursor: 'pointer',
              transition: 'all 0.15s',
              '&:hover': { opacity: 0.85, transform: 'scale(1.02)' },
            }}
          >
            {task.priority_name || 'Normal'}
          </Box>
        </Box>

        {/* Empty placeholder for grid alignment */}
        <Box />
      </Box>
    );
  };

  const renderAddSubitemRow = (groupColor: string, parentTaskUuid?: string, projectUuid?: string) => {
    const isAdding = addingSubtaskInTask === parentTaskUuid;

    if (isAdding) {
      return (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            bgcolor: colors.rowBg,
            borderLeft: `3px solid ${groupColor}`,
            ml: '120px', // Same indent as sub-task rows
            minHeight: 38,
            py: 0.5,
            px: 1,
            gap: 1,
          }}
        >
          <TextField
            autoFocus
            size="small"
            value={newSubtaskName}
            onChange={(e) => setNewSubtaskName(e.target.value)}
            placeholder="Enter sub-task name..."
            disabled={isCreatingSubtask}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateSubtask();
              if (e.key === 'Escape') {
                setAddingSubtaskInTask(null);
                setAddingSubtaskProjectUuid('');
                setNewSubtaskName('');
              }
            }}
            sx={{
              flex: 1,
              '& .MuiOutlinedInput-root': {
                bgcolor: colors.rowBg,
                '& fieldset': { borderColor: colors.border },
                '&:hover fieldset': { borderColor: '#0073ea' },
                '&.Mui-focused fieldset': { borderColor: '#0073ea' },
              },
              '& .MuiInputBase-input': { color: colors.text, fontSize: '0.875rem', py: 0.75 },
            }}
          />
          <IconButton size="small" onClick={handleCreateSubtask} disabled={isCreatingSubtask || !newSubtaskName.trim()} sx={{ color: '#0073ea' }}>
            <CheckIcon sx={{ fontSize: 18 }} />
          </IconButton>
          <IconButton size="small" onClick={() => { setAddingSubtaskInTask(null); setAddingSubtaskProjectUuid(''); setNewSubtaskName(''); }} sx={{ color: colors.textMuted }}>
            <CloseIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>
      );
    }

    return (
      <Box
        onClick={() => {
          if (parentTaskUuid && projectUuid) {
            setAddingSubtaskInTask(parentTaskUuid);
            setAddingSubtaskProjectUuid(projectUuid);
            setNewSubtaskName('');
          }
        }}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          bgcolor: colors.rowBg,
          borderLeft: `3px solid ${groupColor}`,
          ml: '120px', // Same indent as sub-task rows
          minHeight: 32,
          py: 0.5,
          px: 2,
          cursor: 'pointer',
          transition: 'background-color 0.15s',
          '&:hover': { bgcolor: colors.rowHover },
        }}
      >
        <AddIcon sx={{ color: groupColor || colors.textMuted, fontSize: 14 }} />
        <Typography sx={{ color: colors.textMuted, fontSize: '0.8rem' }}>Add sub-task</Typography>
      </Box>
    );
  };

  const renderAddTaskRow = (groupId: string, groupColor: string, projectUuid: string) => {
    const isAdding = addingTaskInGroup === groupId;
    
    if (isAdding) {
      return (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '32px 32px 1fr 100px 120px 100px 160px 100px 40px',
            alignItems: 'center',
            bgcolor: colors.rowBg,
            borderBottom: `1px solid ${colors.border}`,
            borderLeft: `3px solid ${groupColor}`,
            py: 0.5,
            px: 1,
            minHeight: 40,
          }}
        >
          <Box />
          <Box />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 1 }}>
            <TextField
              autoFocus
              size="small"
              placeholder="Enter task name..."
              value={newTaskName}
              onChange={(e) => setNewTaskName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newTaskName.trim()) {
                  handleCreateTask(projectUuid, groupId);
                } else if (e.key === 'Escape') {
                  setAddingTaskInGroup(null);
                  setNewTaskName('');
                }
              }}
              disabled={isCreatingTask}
              sx={{
                flex: 1,
                '& .MuiInputBase-root': {
                  bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                  border: `1px solid ${isDark ? '#4a4e59' : '#dfe1e6'}`,
                  borderRadius: '4px',
                  fontSize: '0.875rem',
                },
                '& .MuiInputBase-input': {
                  color: colors.text,
                  py: 0.75,
                  px: 1,
                },
              }}
            />
            <IconButton 
              size="small" 
              onClick={() => handleCreateTask(projectUuid, groupId)}
              disabled={!newTaskName.trim() || isCreatingTask}
              sx={{ color: '#00c875', p: 0.5 }}
            >
              {isCreatingTask ? <CircularProgress size={16} /> : <CheckIcon sx={{ fontSize: 18 }} />}
            </IconButton>
            <IconButton 
              size="small" 
              onClick={() => { setAddingTaskInGroup(null); setNewTaskName(''); }}
              sx={{ color: colors.textMuted, p: 0.5 }}
            >
              <CloseIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Box>
          <Box /><Box /><Box /><Box /><Box /><Box /><Box />
        </Box>
      );
    }

    return (
      <Box
        onClick={() => handleAddTaskClick(groupId)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          p: 1.25,
          pl: 2,
          bgcolor: colors.rowBg,
          borderLeft: `3px solid ${groupColor}`,
          cursor: 'pointer',
          transition: 'background-color 0.15s',
          '&:hover': { bgcolor: colors.rowHover },
        }}
      >
        <AddIcon sx={{ color: colors.textMuted, fontSize: 16 }} />
        <Typography sx={{ color: colors.textMuted, fontSize: '0.875rem' }}>Add task</Typography>
      </Box>
    );
  };

  const renderAddWorkPackageRow = (projectUuid: string, projectColor: string) => {
    const isAdding = addingWPInProject === projectUuid;
    
    if (isAdding) {
      return (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            p: 1,
            pl: 4,
            bgcolor: colors.rowBg,
            borderLeft: `4px solid ${projectColor}`,
          }}
        >
          <Box sx={{ width: 12, height: 12, borderRadius: '2px', bgcolor: projectColor }} />
          <TextField
            autoFocus
            size="small"
            placeholder="Enter work package name..."
            value={newWPName}
            onChange={(e) => setNewWPName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newWPName.trim()) {
                handleCreateWorkPackageGroup(projectUuid);
              } else if (e.key === 'Escape') {
                setAddingWPInProject(null);
                setNewWPName('');
              }
            }}
            disabled={isCreatingWP}
            sx={{
              flex: 1,
              maxWidth: 300,
              '& .MuiInputBase-root': {
                bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                border: `1px solid ${isDark ? '#4a4e59' : '#dfe1e6'}`,
                borderRadius: '4px',
                fontSize: '0.875rem',
              },
              '& .MuiInputBase-input': {
                color: colors.text,
                py: 0.5,
                px: 1,
              },
            }}
          />
          <IconButton 
            size="small" 
            onClick={() => handleCreateWorkPackageGroup(projectUuid)}
            disabled={!newWPName.trim() || isCreatingWP}
            sx={{ color: '#00c875', p: 0.5 }}
          >
            {isCreatingWP ? <CircularProgress size={16} /> : <CheckIcon sx={{ fontSize: 18 }} />}
          </IconButton>
          <IconButton 
            size="small" 
            onClick={() => { setAddingWPInProject(null); setNewWPName(''); }}
            sx={{ color: colors.textMuted, p: 0.5 }}
          >
            <CloseIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>
      );
    }

    return (
      <Box
        onClick={() => handleAddWPClick(projectUuid)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          p: 1,
          pl: 4,
          bgcolor: colors.rowBg,
          borderLeft: `4px solid ${projectColor}`,
          cursor: 'pointer',
          transition: 'background-color 0.15s',
          '&:hover': { bgcolor: colors.rowHover },
        }}
      >
        <AddIcon sx={{ color: colors.textMuted, fontSize: 16 }} />
        <Typography sx={{ color: colors.textMuted, fontSize: '0.875rem' }}>Add work package</Typography>
      </Box>
    );
  };

  const renderStatusGroupView = () => {
    const statusMap = new Map<string, WorkPackage[]>();
    filteredWorkPackages.forEach((wp) => {
      const status = wp.status_name || 'New';
      if (!statusMap.has(status)) statusMap.set(status, []);
      statusMap.get(status)!.push(wp);
    });

    const statusOrder = ['Done', 'Assigned', 'In Approval', 'In Progress', 'Not Assigned', 'New', 'Open', 'Stuck'];
    const sortedStatuses = Array.from(statusMap.keys()).sort((a, b) => {
      const aIndex = statusOrder.findIndex((s) => s.toLowerCase() === a.toLowerCase());
      const bIndex = statusOrder.findIndex((s) => s.toLowerCase() === b.toLowerCase());
      if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });

    const getProjectDataForTasks = () => {
      return filteredProjects.map((project, projectIndex) => {
        const projectUuid = (project as any).project_uuid || (project as any).uuid;
        const baseColor = (project as any).color || stringToColor((project as any).name || `Project ${projectIndex}`);
        const colorFamily = getColorFamily(baseColor);
        return {
          ...project,
          uuid: projectUuid,
          colorFamily,
          projectColor: colorFamily.project,
          wpColor: colorFamily.workPackage,
          taskColor: colorFamily.task,
        };
      });
    };

    const projectDataMap = getProjectDataForTasks();

    return sortedStatuses.map((status, statusIndex) => {
      const tasks = statusMap.get(status) || [];
      const isExpanded = expandedStatusGroups.has(status);
      const groupColor = STATUS_COLORS[status.toLowerCase()] || GROUP_COLORS[statusIndex % GROUP_COLORS.length];

      const projectsInStatus = new Map<string, { project: any; wpGroups: Map<string, WorkPackage[]> }>();
      
      tasks.forEach((task) => {
        const projectUuid = task.project_uuid || '';
        const wpGroupId = task.work_package_group_uuid || 'ungrouped';
        
        if (!projectsInStatus.has(projectUuid)) {
          const projectData = projectDataMap.find(p => p.uuid === projectUuid);
          projectsInStatus.set(projectUuid, {
            project: projectData || { uuid: projectUuid, name: task.project_name || 'Unknown Project' },
            wpGroups: new Map(),
          });
        }
        
        const projectEntry = projectsInStatus.get(projectUuid)!;
        if (!projectEntry.wpGroups.has(wpGroupId)) {
          projectEntry.wpGroups.set(wpGroupId, []);
        }
        projectEntry.wpGroups.get(wpGroupId)!.push(task);
      });

      return (
        <Box key={status}>
          <Box
            onClick={() => toggleStatusGroup(status)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              p: 1.25,
              bgcolor: colors.groupHeader,
              cursor: 'pointer',
              borderLeft: `3px solid ${groupColor}`,
              transition: 'background-color 0.15s',
              '&:hover': { bgcolor: colors.groupHeaderHover },
            }}
          >
            <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
              {isExpanded ? <ExpandMoreIcon sx={{ fontSize: 20 }} /> : <ChevronRightIcon sx={{ fontSize: 20 }} />}
            </IconButton>
            <Typography sx={{ color: groupColor, fontWeight: 600, fontSize: '0.95rem' }}>{status}</Typography>
            <Chip
              label={`${tasks.length} ${tasks.length === 1 ? 'Task' : 'Tasks'}`}
              size="small"
              sx={{
                bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                color: colors.textSecondary,
                fontSize: '0.7rem',
                height: 20,
                fontWeight: 500,
              }}
            />
          </Box>

          <Collapse in={isExpanded}>
            {renderUniversalColumnHeader('task', groupColor)}
            {Array.from(projectsInStatus.entries()).map(([projectUuid, projectEntry]) => {
              const projectData = projectEntry.project;
              const taskColor = projectData?.taskColor || groupColor;

              return Array.from(projectEntry.wpGroups.entries()).flatMap(([wpGroupId, wpTasks]) => {
                const wpGroup = workPackageGroups.find((g: any) => (g.group_uuid || g.uuid) === wpGroupId);
                const wpGroupName = wpGroup?.name || (wpGroupId === 'ungrouped' ? null : 'Unknown');
                
                return wpTasks.map((task, taskIdx) => {
                  const taskId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
                  const isLastTask = taskIdx === wpTasks.length - 1;

                  return (
                    <React.Fragment key={taskId}>
                      {renderUniversalRow(
                        task,
                        'task',
                        taskColor,
                        false,
                        () => {},
                        false,
                        0,
                        isLastTask,
                        false,
                        wpGroupName ? `${wpGroupName} • ${projectData?.name || task.project_name}` : (projectData?.name || task.project_name)
                      )}
                    </React.Fragment>
                  );
                });
              });
            })}
            {tasks.length > 0 && renderAddRow('task', groupColor, tasks[0]?.project_uuid || '', tasks[0]?.work_package_group_uuid || '')}
          </Collapse>
        </Box>
      );
    });
  };

  const renderWorkPackageGroupView = () => {
    const wpGroupsWithTasks = workPackageGroups.map((group, index) => {
      const groupUuid = (group as any).group_uuid || (group as any).uuid;
      // Exclude sub-tasks (those with parent_task_uuid) - they only appear under their parent
      const tasks = filteredWorkPackages.filter((wp) => wp.work_package_group_uuid === groupUuid && !wp.parent_task_uuid);
      return {
        ...group,
        uuid: groupUuid,
        tasks,
        color: group.color || GROUP_COLORS[index % GROUP_COLORS.length],
      };
    });

    // Exclude sub-tasks from ungrouped tasks - they only appear under their parent
    const ungroupedTasks = filteredWorkPackages.filter((wp) => !wp.work_package_group_uuid && !wp.parent_task_uuid);

    return (
      <>
        {wpGroupsWithTasks.map((group) => {
          const isExpanded = expandedStatusGroups.has(group.uuid);

          return (
            <Box key={group.uuid}>
              <Box
                onClick={() => toggleStatusGroup(group.uuid)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  p: 1.25,
                  bgcolor: colors.groupHeader,
                  cursor: 'pointer',
                  borderLeft: `3px solid ${group.color}`,
                  transition: 'background-color 0.15s',
                  '&:hover': { bgcolor: colors.groupHeaderHover },
                }}
              >
                <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
                  {isExpanded ? <ExpandMoreIcon sx={{ fontSize: 20 }} /> : <ChevronRightIcon sx={{ fontSize: 20 }} />}
                </IconButton>
                <Typography sx={{ color: group.color, fontWeight: 600, fontSize: '0.95rem' }}>{group.name}</Typography>
                <Chip
                  label={`${group.tasks.length} ${group.tasks.length === 1 ? 'Task' : 'Tasks'}`}
                  size="small"
                  sx={{
                    bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                    color: colors.textSecondary,
                    fontSize: '0.7rem',
                    height: 20,
                    fontWeight: 500,
                  }}
                />
                {group.project_name && (
                  <Typography sx={{ color: colors.textMuted, fontSize: '0.75rem', ml: 1 }}>{group.project_name}</Typography>
                )}
              </Box>

              <Collapse in={isExpanded}>
                {renderColumnHeader()}
                {group.tasks.map((task) => {
                  const taskId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
                  // Filter sub-tasks using parent_task_uuid (sub-tasks link to parent task's wp_uuid)
                  const subTasks = filteredWorkPackages.filter((wp) => wp.parent_task_uuid === taskId);
                  const hasSubitems = subTasks.length > 0;
                  const taskIsExpanded = expandedWorkPackages.has(taskId);

                  return (
                    <React.Fragment key={taskId}>
                      {renderTaskRow(task, group.color, hasSubitems, subTasks.length)}
                      <Collapse in={taskIsExpanded}>
                        {/* Sub Task header - grey background like other layer headers */}
                        {renderUniversalColumnHeader('subtask', group.color)}
                        {subTasks.map((subTask, idx) => renderSubitemRow(subTask, group.color, idx === subTasks.length - 1))}
                        {renderAddSubitemRow(group.color, taskId, group.project_uuid || task.project_uuid)}
                      </Collapse>
                    </React.Fragment>
                  );
                })}
                {renderAddTaskRow(group.uuid, group.color, group.project_uuid || '')}
              </Collapse>
            </Box>
          );
        })}

        {ungroupedTasks.length > 0 && (
          <Box>
            <Box
              onClick={() => toggleStatusGroup('ungrouped')}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                p: 1.25,
                bgcolor: colors.groupHeader,
                cursor: 'pointer',
                borderLeft: `3px solid #757575`,
                transition: 'background-color 0.15s',
                '&:hover': { bgcolor: colors.groupHeaderHover },
              }}
            >
              <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
                {expandedStatusGroups.has('ungrouped') ? <ExpandMoreIcon sx={{ fontSize: 20 }} /> : <ChevronRightIcon sx={{ fontSize: 20 }} />}
              </IconButton>
              <Typography sx={{ color: '#757575', fontWeight: 600, fontSize: '0.95rem' }}>Ungrouped Tasks</Typography>
              <Chip
                label={`${ungroupedTasks.length} ${ungroupedTasks.length === 1 ? 'Task' : 'Tasks'}`}
                size="small"
                sx={{
                  bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                  color: colors.textSecondary,
                  fontSize: '0.7rem',
                  height: 20,
                  fontWeight: 500,
                }}
              />
            </Box>

            <Collapse in={expandedStatusGroups.has('ungrouped')}>
              {renderColumnHeader()}
              {ungroupedTasks.map((task) => {
                const taskId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
                const subTasks = filteredWorkPackages.filter((wp) => wp.parent_task_uuid === taskId);
                const hasSubitems = subTasks.length > 0;
                const taskIsExpanded = expandedWorkPackages.has(taskId);

                return (
                  <React.Fragment key={taskId}>
                    {renderTaskRow(task, '#757575', hasSubitems, subTasks.length)}
                    <Collapse in={taskIsExpanded}>
                      {/* Sub Task header - grey background like other layer headers */}
                      {renderUniversalColumnHeader('subtask', '#757575')}
                      {subTasks.map((subTask, idx) => renderSubitemRow(subTask, '#757575', idx === subTasks.length - 1))}
                      {renderAddSubitemRow('#757575', taskId, task.project_uuid)}
                    </Collapse>
                  </React.Fragment>
                );
              })}
              {renderAddTaskRow('ungrouped', '#757575', ungroupedTasks[0]?.project_uuid || projects[0]?.project_uuid || '')}
            </Collapse>
          </Box>
        )}
      </>
    );
  };

  const renderHierarchyView = (startLevel: EntityLevel) => {
    const projectsWithData = filteredProjects.map((project, projectIndex) => {
      const projectUuid = (project as any).project_uuid || (project as any).uuid;
      const projectTasks = filteredWorkPackages.filter((wp) => wp.project_uuid === projectUuid);
      const baseColor = (project as any).color || stringToColor((project as any).name || `Project ${projectIndex}`);
      const colorFamily = getColorFamily(baseColor);

      const wpGroupMap = new Map<string, { group: WorkPackageGroup | null; tasks: WorkPackage[] }>();

      // First, add all work package groups that belong to this project (even empty ones)
      workPackageGroups.forEach((group: any) => {
        if (group.project_uuid === projectUuid) {
          const groupId = group.group_uuid || group.uuid;
          wpGroupMap.set(groupId, { group, tasks: [] });
        }
      });

      // Then, add tasks to their respective groups (exclude sub-tasks - they only appear under parent)
      projectTasks.forEach((wp) => {
        // Skip sub-tasks - they should only appear when their parent task is expanded
        if (wp.parent_task_uuid) return;
        
        const groupId = wp.work_package_group_uuid || 'ungrouped';
        if (!wpGroupMap.has(groupId)) {
          const group = workPackageGroups.find((g) => {
            const gUuid = (g as any).group_uuid || (g as any).uuid;
            return gUuid === groupId;
          }) || null;
          wpGroupMap.set(groupId, { group, tasks: [] });
        }
        wpGroupMap.get(groupId)!.tasks.push(wp);
      });

      // Map project status to status_name for display
      const projectStatus = (project as any).status || 'active';
      const statusNameMap: Record<string, string> = {
        'active': 'Active',
        'inactive': 'Inactive', 
        'archived': 'Archived',
        'on_hold': 'On Hold',
      };
      const projectStatusName = statusNameMap[projectStatus.toLowerCase()] || 'Active';

      return {
        ...project,
        uuid: projectUuid,
        status_name: projectStatusName,
        colorFamily,
        projectColor: colorFamily.project,
        wpColor: colorFamily.workPackage,
        taskColor: colorFamily.task,
        taskTextColor: colorFamily.taskText,
        wpGroups: Array.from(wpGroupMap.entries()).map(([groupUuidKey, data]) => ({
          ...data.group, // Spread all group fields (group_uuid, status, priority, etc.)
          groupUuidKey, // Store the map key (group_uuid) explicitly to avoid being overwritten by numeric id
          name: data.group?.name || 'Ungrouped',
          tasks: data.tasks,
          projectName: (project as any).name,
        })),
        totalTasks: projectTasks.length,
        hasWpGroups: wpGroupMap.size > 0,
      };
    });

    if (startLevel === 'task') {
      // Filter out sub-tasks - they only appear under their parent
      const topLevelTasks = filteredWorkPackages.filter(wp => !wp.parent_task_uuid);
      
      return (
        <Box>
          {renderUniversalColumnHeader('task', '#0073ea')}
          {topLevelTasks.map((task, taskIdx) => {
            const taskId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
            const projectData = projectsWithData.find(p => p.uuid === task.project_uuid);
            const taskColor = projectData?.taskColor || '#c4c4c4';
            const isTaskExpanded = expandedWorkPackages.has(taskId);
            const subTasks = filteredWorkPackages.filter(wp => wp.parent_task_uuid === taskId);
            const hasSubTasks = subTasks.length > 0;
            
            return (
              <React.Fragment key={taskId}>
                {renderUniversalRow(
                  task,
                  'task',
                  taskColor,
                  isTaskExpanded,
                  () => toggleWorkPackage(taskId),
                  hasSubTasks,
                  subTasks.length,
                  taskIdx === topLevelTasks.length - 1 && !isTaskExpanded,
                  false
                )}
                <Collapse in={isTaskExpanded}>
                  {/* Sub Task header - grey background like other layer headers */}
                  {renderUniversalColumnHeader('subtask', taskColor)}
                  {subTasks.map((subTask, subIdx) => 
                    renderSubitemRow(subTask, taskColor, subIdx === subTasks.length - 1)
                  )}
                  {renderAddSubitemRow(taskColor, taskId, task.project_uuid)}
                </Collapse>
              </React.Fragment>
            );
          })}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              py: 1,
              px: 2,
              cursor: 'pointer',
              color: colors.textMuted,
              bgcolor: colors.rowBg,
              borderBottom: `1px solid ${colors.border}`,
              '&:hover': { bgcolor: colors.rowHover, color: '#0073ea' },
            }}
          >
            <AddIcon sx={{ fontSize: 16 }} />
            <Typography sx={{ fontSize: '0.8rem' }}>Add task</Typography>
          </Box>
        </Box>
      );
    }

    if (startLevel === 'workpackage') {
      const allWpGroups = projectsWithData.flatMap(p => 
        p.wpGroups.map(g => ({ 
          ...g, 
          projectUuid: p.uuid, 
          wpColor: p.wpColor, 
          taskColor: p.taskColor, 
          projectName: p.name,
          uniqueId: `${p.uuid}:${g.groupUuidKey || g.group_uuid}`,
          originalGroupId: g.groupUuidKey || g.group_uuid,
        }))
      );

      return (
        <Box>
          {renderUniversalColumnHeader('workpackage', '#0073ea')}
          {allWpGroups.map((wpGroup: any, wpGroupIdx: number) => {
            const uniqueWpGroupId = wpGroup.uniqueId;
            const originalGroupId = wpGroup.originalGroupId || wpGroup.groupUuidKey || wpGroup.group_uuid;
            const isGroupExpanded = expandedWorkPackages.has(uniqueWpGroupId);
            const taskCount = wpGroup.tasks.length;
            const isLastGroup = wpGroupIdx === allWpGroups.length - 1;
            
            const groupData = {
              uuid: uniqueWpGroupId,
              group_uuid: wpGroup.groupUuidKey || wpGroup.group_uuid || wpGroup.uuid || originalGroupId,
              project_uuid: wpGroup.projectUuid,
              name: wpGroup.name || 'Ungrouped',
              subject: wpGroup.name || 'Ungrouped',
              status_name: wpGroup.status || 'On Track',
              priority_name: wpGroup.priority || 'Normal',
              assigned_to_name: wpGroup.assigned_to_name,
              assigned_to_photo: wpGroup.assigned_to_photo,
              start_date: wpGroup.start_date,
              due_date: wpGroup.due_date,
              estimated_hours: wpGroup.estimated_hours,
            };

            return (
              <React.Fragment key={uniqueWpGroupId}>
                {renderUniversalRow(
                  groupData,
                  'workpackage',
                  wpGroup.wpColor,
                  isGroupExpanded,
                  () => toggleWorkPackage(uniqueWpGroupId),
                  taskCount > 0,
                  taskCount,
                  isLastGroup && !isGroupExpanded,
                  false,
                  wpGroup.projectName
                )}

                <Collapse in={isGroupExpanded}>
                  {taskCount > 0 && renderUniversalColumnHeader('task', wpGroup.taskColor)}
                  
                  {wpGroup.tasks.map((task: WorkPackage, taskIdx: number) => {
                    const taskId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
                    const isLastTask = taskIdx === wpGroup.tasks.length - 1;
                    const isTaskExpanded = expandedWorkPackages.has(taskId);
                    const subTasks = filteredWorkPackages.filter((wp: WorkPackage) => wp.parent_task_uuid === taskId);
                    const hasSubTasks = subTasks.length > 0;

                    return (
                      <React.Fragment key={taskId}>
                        {renderUniversalRow(
                          task,
                          'task',
                          wpGroup.taskColor,
                          isTaskExpanded,
                          () => toggleWorkPackage(taskId),
                          hasSubTasks,
                          subTasks.length,
                          isLastTask && !isTaskExpanded,
                          true
                        )}
                        <Collapse in={isTaskExpanded}>
                          {/* Sub Task header - grey background like other layer headers */}
                          {renderUniversalColumnHeader('subtask', wpGroup.taskColor)}
                          {subTasks.map((subTask: WorkPackage, subIdx: number) => 
                            renderSubitemRow(subTask, wpGroup.taskColor, subIdx === subTasks.length - 1)
                          )}
                          {renderAddSubitemRow(wpGroup.taskColor, taskId, wpGroup.projectUuid || (task as any).project_uuid)}
                        </Collapse>
                      </React.Fragment>
                    );
                  })}
                  
                  {renderAddRow('task', wpGroup.taskColor, wpGroup.projectUuid, originalGroupId !== 'ungrouped' ? originalGroupId : '')}
                </Collapse>
              </React.Fragment>
            );
          })}
          
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              py: 1,
              px: 2,
              cursor: 'pointer',
              color: colors.textMuted,
              bgcolor: colors.rowBg,
              borderBottom: `1px solid ${colors.border}`,
              '&:hover': { bgcolor: colors.rowHover, color: '#0073ea' },
            }}
          >
            <AddIcon sx={{ fontSize: 16 }} />
            <Typography sx={{ fontSize: '0.8rem' }}>Add work package</Typography>
          </Box>
        </Box>
      );
    }

    return (
      <Box>
        {renderUniversalColumnHeader('project', '#0073ea')}
        
        {projectsWithData.map((project, projectIdx) => {
          const isProjectExpanded = expandedProjects.has(project.uuid);
          const wpCount = project.wpGroups.length;

          return (
            <React.Fragment key={project.uuid}>
              {renderUniversalRow(
                project,
                'project',
                project.projectColor,
                isProjectExpanded,
                () => toggleProject(project.uuid),
                wpCount > 0,
                wpCount,
                projectIdx === projectsWithData.length - 1,
                false
              )}

              <Collapse in={isProjectExpanded}>
                {renderUniversalColumnHeader('workpackage', project.wpColor)}
                
                {project.wpGroups.map((wpGroup: any, wpGroupIdx: number) => {
                  const wpGroupId = wpGroup.groupUuidKey || wpGroup.group_uuid || `group-${wpGroupIdx}`;
                  const isGroupExpanded = expandedWorkPackages.has(wpGroupId);
                  const taskCount = wpGroup.tasks.length;
                  const isLastGroup = wpGroupIdx === project.wpGroups.length - 1;
                  
                  const groupData = {
                    uuid: wpGroupId,
                    group_uuid: wpGroup.groupUuidKey || wpGroup.group_uuid || wpGroup.uuid || wpGroupId,
                    project_uuid: project.uuid,
                    name: wpGroup.name || 'Ungrouped',
                    subject: wpGroup.name || 'Ungrouped',
                    status_name: wpGroup.status || 'On Track',
                    priority_name: wpGroup.priority || 'Normal',
                    assigned_to_name: wpGroup.assigned_to_name,
                    assigned_to_photo: wpGroup.assigned_to_photo,
                    start_date: wpGroup.start_date,
                    due_date: wpGroup.due_date,
                    estimated_hours: wpGroup.estimated_hours,
                  };

                  return (
                    <React.Fragment key={wpGroupId}>
                      {renderUniversalRow(
                        groupData,
                        'workpackage',
                        project.wpColor,
                        isGroupExpanded,
                        () => toggleWorkPackage(wpGroupId),
                        taskCount > 0,
                        taskCount,
                        isLastGroup && !isGroupExpanded,
                        true
                      )}

                      <Collapse in={isGroupExpanded}>
                        {taskCount > 0 && renderUniversalColumnHeader('task', project.taskColor)}
                        
                        {wpGroup.tasks.map((task: WorkPackage, taskIdx: number) => {
                          const taskId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
                          const isLastTask = taskIdx === wpGroup.tasks.length - 1;
                          const isTaskExpanded = expandedWorkPackages.has(taskId);
                          const subTasks = filteredWorkPackages.filter((wp: WorkPackage) => wp.parent_task_uuid === taskId);
                          const hasSubTasks = subTasks.length > 0;

                          return (
                            <React.Fragment key={taskId}>
                              {renderUniversalRow(
                                task,
                                'task',
                                project.taskColor,
                                isTaskExpanded,
                                () => toggleWorkPackage(taskId),
                                hasSubTasks,
                                subTasks.length,
                                isLastTask && !isTaskExpanded,
                                true
                              )}
                              <Collapse in={isTaskExpanded}>
                                {/* Sub Task header - grey background like other layer headers */}
                                {renderUniversalColumnHeader('subtask', project.taskColor)}
                                {subTasks.map((subTask: WorkPackage, subIdx: number) => 
                                  renderSubitemRow(subTask, project.taskColor, subIdx === subTasks.length - 1)
                                )}
                                {renderAddSubitemRow(project.taskColor, taskId, project.uuid)}
                              </Collapse>
                            </React.Fragment>
                          );
                        })}
                        
                        {renderAddRow('task', project.taskColor, project.uuid, wpGroupId)}
                      </Collapse>
                    </React.Fragment>
                  );
                })}
                
                {renderAddRow('workpackage', project.wpColor, project.uuid)}
              </Collapse>
            </React.Fragment>
          );
        })}
        
        {/* Add Project Row */}
        {addingProject ? (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              py: 0.75,
              px: 2,
              bgcolor: colors.rowBg,
              borderBottom: `1px solid ${colors.border}`,
            }}
          >
            <TextField
              autoFocus
              size="small"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Enter project name..."
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateProject();
                if (e.key === 'Escape') {
                  setAddingProject(false);
                  setNewProjectName('');
                }
              }}
              sx={{
                flex: 1,
                '& .MuiOutlinedInput-root': {
                  bgcolor: colors.rowBg,
                  '& fieldset': { borderColor: colors.border },
                },
                '& .MuiInputBase-input': { color: colors.text, fontSize: '0.85rem', py: 0.75 },
              }}
            />
            <IconButton
              size="small"
              onClick={handleCreateProject}
              disabled={isCreatingProject || !newProjectName.trim()}
              sx={{ color: '#0073ea' }}
            >
              {isCreatingProject ? <CircularProgress size={16} /> : <CheckIcon sx={{ fontSize: 18 }} />}
            </IconButton>
            <IconButton
              size="small"
              onClick={() => {
                setAddingProject(false);
                setNewProjectName('');
              }}
              sx={{ color: colors.textMuted }}
            >
              <CloseIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Box>
        ) : (
          <Box
            onClick={() => setAddingProject(true)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              py: 1,
              px: 2,
              cursor: 'pointer',
              color: colors.textMuted,
              bgcolor: colors.rowBg,
              borderBottom: `1px solid ${colors.border}`,
              '&:hover': { bgcolor: colors.rowHover, color: '#0073ea' },
            }}
          >
            <AddIcon sx={{ fontSize: 16 }} />
            <Typography sx={{ fontSize: '0.8rem' }}>Add project</Typography>
          </Box>
        )}
      </Box>
    );
  };

  if (loading) {
    return (
      <DashboardContent metaTitle="Main Table">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
          <CircularProgress />
        </Box>
      </DashboardContent>
    );
  }

  if (error) {
    return (
      <DashboardContent metaTitle="Main Table">
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
      </DashboardContent>
    );
  }

  return (
    <DashboardContent metaTitle="Tree View">
      <CustomBreadcrumbs
        heading="Tree View"
        links={[
          { name: 'Dashboard', href: main_app_routes.root },
          { name: 'OpenProjects', href: main_app_routes.app.openProjects.projects.root },
          { name: 'Tree View' },
        ]}
        action={
          <Stack direction="row" spacing={2} alignItems="center">
            <ViewSwitcher currentView="tree" />
            <Button
              variant="contained"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={() => setTaskDialogOpen(true)}
            >
              New Task
            </Button>
          </Stack>
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      {/* Separate Search Fields Row */}
      <Card sx={{ mb: 2, p: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
          {/* Search by Project */}
          <TextField
            size="small"
            label="Search by Project"
            placeholder="Project name..."
            value={searchByProject}
            onChange={(e) => setSearchByProject(e.target.value)}
            sx={{ minWidth: 160, flex: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <FolderIcon sx={{ fontSize: 18, color: colors.textMuted }} />
                </InputAdornment>
              ),
              endAdornment: searchByProject && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearchByProject('')}>
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          
          {/* Search by Work Package */}
          <TextField
            size="small"
            label="Search by Work Package"
            placeholder="WP name..."
            value={searchByWorkPackage}
            onChange={(e) => setSearchByWorkPackage(e.target.value)}
            sx={{ minWidth: 180, flex: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <AssignmentIcon sx={{ fontSize: 18, color: colors.textMuted }} />
                </InputAdornment>
              ),
              endAdornment: searchByWorkPackage && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearchByWorkPackage('')}>
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          
          {/* Search by Task */}
          <TextField
            size="small"
            label="Search by Task"
            placeholder="Task subject..."
            value={searchByTask}
            onChange={(e) => setSearchByTask(e.target.value)}
            sx={{ minWidth: 160, flex: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <CheckIcon sx={{ fontSize: 18, color: colors.textMuted }} />
                </InputAdornment>
              ),
              endAdornment: searchByTask && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearchByTask('')}>
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          
          {/* Search by Sub-Task */}
          <TextField
            size="small"
            label="Search by Sub-Task"
            placeholder="Sub-task subject..."
            value={searchBySubTask}
            onChange={(e) => setSearchBySubTask(e.target.value)}
            sx={{ minWidth: 160, flex: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SubdirectoryArrowRightIcon sx={{ fontSize: 18, color: colors.textMuted }} />
                </InputAdornment>
              ),
              endAdornment: searchBySubTask && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearchBySubTask('')}>
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          
          {/* Status Filter */}
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Status</InputLabel>
            <Select
              label="Status"
              multiple
              value={filterValues.status || []}
              onChange={(e) => setFilterValues({ ...filterValues, status: e.target.value as string[] })}
              renderValue={(selected) => (selected as string[]).join(', ')}
            >
              {['Active', 'On Track', 'At Risk', 'Off Track', 'On Hold', 'Not Assigned', 'Assigned', 'Working On It', 'Done', 'Cancelled'].map((status) => (
                <MenuItem key={status} value={status}>
                  <Checkbox checked={(filterValues.status || []).includes(status)} size="small" />
                  <ListItemText primary={status} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          {/* Filters Button for Advanced Filters */}
          <Button
            size="small"
            startIcon={<FilterListIcon />}
            onClick={() => setFilterValues({ ...filterValues, showAdvanced: !filterValues.showAdvanced })}
            sx={{ textTransform: 'none' }}
          >
            Filters
          </Button>
          
          {/* Refresh Button */}
          <IconButton size="small" onClick={fetchData} disabled={loading}>
            <RefreshIcon sx={{ fontSize: 20 }} />
          </IconButton>
          
          {/* Clear All Filters */}
          {(searchByProject || searchByWorkPackage || searchByTask || searchBySubTask || 
            (filterValues.status && filterValues.status.length > 0) ||
            (filterValues.priority && filterValues.priority.length > 0) ||
            (filterValues.owner && filterValues.owner.length > 0)) && (
            <Tooltip title="Clear All Filters">
              <IconButton
                size="small"
                onClick={() => {
                  setSearchByProject('');
                  setSearchByWorkPackage('');
                  setSearchByTask('');
                  setSearchBySubTask('');
                  setSearchQuery('');
                  setFilterValues({ status: [], priority: [], owner: [], collaborator: [], dateRange: {} });
                }}
                sx={{ border: `1px solid ${colors.border}`, borderRadius: 1 }}
              >
                <CloseIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Card>

      <Card>
        {/* Action Bar */}
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          sx={{ p: 2, flexWrap: 'wrap', borderBottom: `1px solid ${colors.border}` }}
        >
          <Button
            variant="outlined"
            size="small"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => setWorkPackageGroupDialogOpen(true)}
          >
            New Work Package
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => setProjectDialogOpen(true)}
          >
            New Project
          </Button>

          <Box sx={{ flexGrow: 1 }} />

          <Button
            size="small"
            onClick={(e) => setGroupByAnchor(e.currentTarget)}
            startIcon={<GroupByIcon sx={{ fontSize: 18 }} />}
            endIcon={<ArrowDownIcon sx={{ fontSize: 16 }} />}
            sx={{
              textTransform: 'none',
              bgcolor: groupByAnchor ? 'action.selected' : 'transparent',
            }}
          >
            Group by
          </Button>

          <Menu
            anchorEl={groupByAnchor}
            open={Boolean(groupByAnchor)}
            onClose={() => setGroupByAnchor(null)}
          >
            <MenuItem
              onClick={() => { setGroupingMode('project'); setGroupByAnchor(null); }}
              selected={groupingMode === 'project'}
            >
              <FolderIcon sx={{ mr: 1.5, fontSize: 18 }} />
              Project
            </MenuItem>
            <MenuItem
              onClick={() => { setGroupingMode('work_package'); setGroupByAnchor(null); }}
              selected={groupingMode === 'work_package'}
            >
              <AssignmentIcon sx={{ mr: 1.5, fontSize: 18 }} />
              Work Package
            </MenuItem>
            <MenuItem
              onClick={() => { setGroupingMode('task'); setGroupByAnchor(null); }}
              selected={groupingMode === 'task'}
            >
              <CheckIcon sx={{ mr: 1.5, fontSize: 18 }} />
              Task
            </MenuItem>
            <Divider sx={{ my: 0.5 }} />
            <MenuItem
              onClick={() => { setGroupingMode('status'); setGroupByAnchor(null); }}
              selected={groupingMode === 'status'}
            >
              <StatusIcon sx={{ mr: 1.5, fontSize: 18 }} />
              Status
            </MenuItem>
          </Menu>
        </Stack>

        {/* Table Content */}
        <Box sx={{ overflow: 'auto' }}>
          {groupingMode === 'status' && renderStatusGroupView()}
          {groupingMode === 'work_package' && renderHierarchyView('workpackage')}
          {groupingMode === 'task' && renderHierarchyView('task')}
          {groupingMode === 'project' && renderHierarchyView('project')}

          {filteredWorkPackages.length === 0 && (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="h6" color="text.secondary">No tasks found</Typography>
              <Typography variant="body2" color="text.secondary">
                {searchQuery ? 'Try adjusting your search' : 'Create your first task to get started'}
              </Typography>
            </Box>
          )}
        </Box>
      </Card>

      {/* Owner Popover - shows project members if available, otherwise all users */}
      <Popover
        open={Boolean(ownerPopoverAnchor)}
        anchorEl={ownerPopoverAnchor}
        onClose={() => { setOwnerPopoverAnchor(null); setSelectedTask(null); setOwnerSearchQuery(''); setProjectMembers([]); }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        PaperProps={{
          sx: {
            bgcolor: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            width: 280,
            maxHeight: 400,
            boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 20px rgba(0,0,0,0.15)',
          },
        }}
      >
        <Box sx={{ p: 1.5, borderBottom: `1px solid ${colors.border}` }}>
          <Typography sx={{ color: colors.text, fontWeight: 600, fontSize: '0.9rem', mb: 1 }}>Assign Owner</Typography>
          <TextField
            size="small"
            placeholder="Search members..."
            fullWidth
            value={ownerSearchQuery}
            onChange={(e) => setOwnerSearchQuery(e.target.value)}
            sx={{
              '& .MuiInputBase-root': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)', fontSize: '0.875rem' },
              '& .MuiInputBase-input': { color: colors.text, py: 0.75 },
            }}
          />
        </Box>
        <List sx={{ maxHeight: 280, overflow: 'auto', py: 0.5 }}>
          {loadingMembers ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={24} /></Box>
          ) : (projectMembers.length > 0 ? filteredMembers : filteredUsers).length === 0 ? (
            <Typography sx={{ color: colors.textMuted, textAlign: 'center', py: 2, fontSize: '0.875rem' }}>No members found</Typography>
          ) : projectMembers.length > 0 ? (
            filteredMembers.map((member) => (
              <ListItemButton
                key={member.user_uuid}
                onClick={() => handleUpdateOwner(member)}
                sx={{ py: 1, '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' } }}
              >
                <Avatar
                  src={member.photo}
                  sx={{ width: 28, height: 28, mr: 1.5, bgcolor: stringToColor(member.full_name || member.email || '') }}
                >
                  {(member.full_name || member.email || '?').charAt(0).toUpperCase()}
                </Avatar>
                <ListItemText
                  primary={member.full_name || member.email || 'Unknown'}
                  primaryTypographyProps={{ 
                    sx: { 
                      color: colors.text, 
                      fontSize: '0.875rem',
                      fontWeight: 500,
                    } 
                  }}
                  secondary={member.email || ''}
                  secondaryTypographyProps={{
                    sx: { color: colors.textSecondary, fontSize: '0.75rem' }
                  }}
                />
                {selectedTask?.assigned_to_uuid === member.user_uuid && (
                  <CheckIcon sx={{ color: '#00c875', fontSize: 18 }} />
                )}
              </ListItemButton>
            ))
          ) : (
            filteredUsers.map((user) => {
              const userName = user.full_name || user.first_name || user.name || user.email || 'Unknown';
              const userEmail = user.email || '';
              const userUuid = user.user_uuid || user.uuid || user.id;
              return (
                <ListItemButton
                  key={userUuid}
                  onClick={() => handleUpdateOwner({ user_uuid: userUuid, full_name: userName, email: userEmail, photo: user.photo } as ProjectMember)}
                  sx={{ py: 1, '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' } }}
                >
                  <Avatar
                    src={user.photo}
                    sx={{ width: 28, height: 28, mr: 1.5, bgcolor: stringToColor(userName) }}
                  >
                    {userName.charAt(0).toUpperCase()}
                  </Avatar>
                  <ListItemText
                    primary={userName}
                    primaryTypographyProps={{ 
                      sx: { 
                        color: colors.text, 
                        fontSize: '0.875rem',
                        fontWeight: 500,
                      } 
                    }}
                    secondary={userEmail}
                    secondaryTypographyProps={{
                      sx: { color: colors.textSecondary, fontSize: '0.75rem' }
                    }}
                  />
                  {selectedTask?.assigned_to_uuid === userUuid && (
                    <CheckIcon sx={{ color: '#00c875', fontSize: 18 }} />
                  )}
                </ListItemButton>
              );
            })
          )}
        </List>
      </Popover>

      {/* Collaborator Popover - Monday.com style with checkboxes */}
      <Popover
        open={Boolean(collaboratorPopoverAnchor)}
        anchorEl={collaboratorPopoverAnchor}
        onClose={() => { setCollaboratorPopoverAnchor(null); setSelectedTask(null); setUserSearchQuery(''); setProjectMembers([]); }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        PaperProps={{
          sx: {
            bgcolor: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            width: 300,
            maxHeight: 420,
            boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 20px rgba(0,0,0,0.15)',
          },
        }}
      >
        <Box sx={{ p: 1.5, borderBottom: `1px solid ${colors.border}` }}>
          <Typography sx={{ color: colors.text, fontWeight: 600, fontSize: '0.9rem', mb: 1 }}>Manage Collaborators</Typography>
          <TextField
            size="small"
            placeholder="Search users..."
            fullWidth
            value={userSearchQuery}
            onChange={(e) => setUserSearchQuery(e.target.value)}
            sx={{
              '& .MuiInputBase-root': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)', fontSize: '0.875rem' },
              '& .MuiInputBase-input': { color: colors.text, py: 0.75 },
            }}
          />
        </Box>
        <List sx={{ maxHeight: 300, overflow: 'auto', py: 0.5 }}>
          {loadingMembers ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={24} /></Box>
          ) : filteredUsers.length === 0 ? (
            <Typography sx={{ color: colors.textMuted, textAlign: 'center', py: 2, fontSize: '0.875rem' }}>No users found</Typography>
          ) : (
            filteredUsers.map((user) => {
              const userName = user.full_name || user.first_name || user.name || user.email || 'Unknown';
              const userEmail = user.email || '';
              const userUuid = user.user_uuid || user.uuid || user.id;
              const isCurrentMember = projectMembers.some(m => m.user_uuid === userUuid);
              return (
                <ListItemButton
                  key={userUuid}
                  onClick={() => handleToggleCollaborator(user, isCurrentMember)}
                  sx={{ 
                    py: 0.75, 
                    px: 1.5,
                    '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' },
                    bgcolor: isCurrentMember ? (isDark ? 'rgba(0,200,117,0.1)' : 'rgba(0,200,117,0.08)') : 'transparent',
                  }}
                >
                  <Box
                    sx={{
                      width: 20,
                      height: 20,
                      borderRadius: '4px',
                      border: isCurrentMember ? '2px solid #00c875' : `2px solid ${colors.textMuted}`,
                      bgcolor: isCurrentMember ? '#00c875' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mr: 1.5,
                      flexShrink: 0,
                      transition: 'all 0.15s',
                    }}
                  >
                    {isCurrentMember && (
                      <CheckIcon sx={{ color: '#fff', fontSize: 14 }} />
                    )}
                  </Box>
                  <Avatar
                    src={user.photo || getEmployeePhoto(userName)}
                    sx={{ width: 28, height: 28, mr: 1.5, bgcolor: stringToColor(userName), flexShrink: 0 }}
                  >
                    {userName.charAt(0).toUpperCase()}
                  </Avatar>
                  <ListItemText
                    primary={userName}
                    primaryTypographyProps={{ 
                      sx: { 
                        color: colors.text, 
                        fontSize: '0.85rem',
                        fontWeight: isCurrentMember ? 600 : 500,
                      } 
                    }}
                    secondary={userEmail}
                    secondaryTypographyProps={{
                      sx: { 
                        color: colors.textSecondary, 
                        fontSize: '0.7rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }
                    }}
                  />
                </ListItemButton>
              );
            })
          )}
        </List>
      </Popover>

      {/* Status Popover - Layer-specific statuses */}
      <Popover
        open={Boolean(statusPopoverAnchor)}
        anchorEl={statusPopoverAnchor}
        onClose={() => { setStatusPopoverAnchor(null); setSelectedTask(null); }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        PaperProps={{
          sx: {
            bgcolor: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            width: 220,
            boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 20px rgba(0,0,0,0.15)',
          },
        }}
      >
        <Box sx={{ p: 1 }}>
          <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', fontWeight: 500, px: 1, py: 0.5 }}>
            Change {selectedEntityType === 'project' ? 'Project' : selectedEntityType === 'workpackage' ? 'Work Package' : 'Task'} Status
          </Typography>
          <List sx={{ py: 0.5 }}>
            {getStatusesForEntityType(selectedEntityType).map((status) => {
              // Check if current status matches (by name comparison since we use custom statuses)
              const currentStatusName = (selectedTask as any)?.status_name || (selectedTask as any)?.status || '';
              const isSelected = currentStatusName.toLowerCase() === status.name.toLowerCase() || 
                (selectedEntityType === 'project' && 
                  ((status.name === 'Active' && currentStatusName === 'active') ||
                   (status.name === 'Inactive' && currentStatusName === 'inactive') ||
                   (status.name === 'Archived' && currentStatusName === 'archived')));
              
              return (
                <ListItemButton
                  key={status.id}
                  onClick={() => handleUpdateStatus(status.id, status.name)}
                  sx={{ py: 0.75, borderRadius: '4px', '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' } }}
                >
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: status.color || getStatusColor(status.name),
                      mr: 1.5,
                    }}
                  />
                  <ListItemText
                    primary={status.name}
                    primaryTypographyProps={{ sx: { color: colors.text, fontSize: '0.875rem' } }}
                  />
                  {isSelected && (
                    <CheckIcon sx={{ color: '#00c875', fontSize: 16 }} />
                  )}
                </ListItemButton>
              );
            })}
          </List>
        </Box>
      </Popover>

      {/* Priority Popover */}
      <Popover
        open={Boolean(priorityPopoverAnchor)}
        anchorEl={priorityPopoverAnchor}
        onClose={() => { setPriorityPopoverAnchor(null); setSelectedTask(null); }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        PaperProps={{
          sx: {
            bgcolor: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            width: 180,
            boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 20px rgba(0,0,0,0.15)',
          },
        }}
      >
        <Box sx={{ p: 1 }}>
          <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', fontWeight: 500, px: 1, py: 0.5 }}>Change Priority</Typography>
          <List sx={{ py: 0.5 }}>
            {priorities.map((priority) => (
              <ListItemButton
                key={priority.id}
                onClick={() => handleUpdatePriority(priority.id, priority.name)}
                sx={{ py: 0.75, borderRadius: '4px', '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' } }}
              >
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    bgcolor: getPriorityColor(priority.name),
                    mr: 1.5,
                  }}
                />
                <ListItemText
                  primary={priority.name}
                  primaryTypographyProps={{ sx: { color: colors.text, fontSize: '0.875rem' } }}
                />
                {selectedTask?.priority_id === priority.id && (
                  <CheckIcon sx={{ color: '#00c875', fontSize: 16 }} />
                )}
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Popover>

      {/* Date Picker Popover */}
      <Popover
        open={Boolean(datePickerAnchor)}
        anchorEl={datePickerAnchor}
        onClose={() => { setDatePickerAnchor(null); setSelectedTask(null); }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        PaperProps={{
          sx: {
            bgcolor: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            p: 2,
            boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 20px rgba(0,0,0,0.15)',
          },
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography sx={{ color: colors.text, fontWeight: 600, fontSize: '0.9rem' }}>Set Dates</Typography>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Box>
              <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', mb: 0.5 }}>Start Date</Typography>
              <DatePicker
                value={selectedStartDate}
                onChange={(date) => setSelectedStartDate(date)}
                slotProps={{
                  textField: {
                    size: 'small',
                    sx: {
                      width: 140,
                      '& .MuiInputBase-root': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)' },
                      '& .MuiInputBase-input': { color: colors.text, fontSize: '0.8rem' },
                    },
                  },
                }}
              />
            </Box>
            <Box>
              <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', mb: 0.5 }}>Due Date</Typography>
              <DatePicker
                value={selectedDueDate}
                onChange={(date) => setSelectedDueDate(date)}
                slotProps={{
                  textField: {
                    size: 'small',
                    sx: {
                      width: 140,
                      '& .MuiInputBase-root': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)' },
                      '& .MuiInputBase-input': { color: colors.text, fontSize: '0.8rem' },
                    },
                  },
                }}
              />
            </Box>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
            <Button
              size="small"
              onClick={() => { setDatePickerAnchor(null); setSelectedTask(null); }}
              sx={{ color: colors.textSecondary, textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button
              size="small"
              variant="contained"
              onClick={handleUpdateDates}
              sx={{ bgcolor: '#0073ea', textTransform: 'none', '&:hover': { bgcolor: '#0060b9' } }}
            >
              Apply
            </Button>
          </Box>
        </Box>
      </Popover>

      {/* Duration Time Range Popover */}
      <DurationTimeRangePopover
        anchorEl={durationPopoverAnchor}
        onClose={() => { setDurationPopoverAnchor(null); setSelectedTask(null); }}
        taskUuid={(selectedTask as any)?.wp_uuid || (selectedTask as any)?.uuid || ''}
        taskSubject={(selectedTask as any)?.subject || ''}
        assigneeUuid={(selectedTask as any)?.assigned_to_uuid || ''}
        startDate={(selectedTask as any)?.start_date}
        dueDate={(selectedTask as any)?.due_date}
        currentStartTime={(selectedTask as any)?.start_time}
        currentEndTime={(selectedTask as any)?.end_time}
        currentEstimatedHours={(selectedTask as any)?.estimated_hours}
        projectUuid={(selectedTask as any)?.project_uuid}
        onSave={async (data) => {
          if (!selectedTask) return;
          const taskUuid = (selectedTask as any).wp_uuid || (selectedTask as any).uuid;
          await openProjectService.updateWorkPackage(taskUuid, {
            start_time: data.startTime,
            end_time: data.endTime,
            estimated_hours: data.estimatedHours,
          });
          const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
          if (wpResponse.success && wpResponse.data) {
            setWorkPackages(wpResponse.data);
          }
        }}
        onConflictsDetected={(conflicts, freeSlots, summary, pendingData) => {
          setTimeSlotConflicts(conflicts);
          setTimeSlotFreeSlots(freeSlots);
          setTimeSlotSummary(summary);
          setTimeSlotIsDayBlocked(freeSlots.length === 0 && conflicts.length > 0);
          setConflictCheckDate((selectedTask as any)?.start_date || new Date().toISOString().split('T')[0]);
          if (pendingData) {
            setPendingDurationUpdate({
              ...pendingData,
              taskUuid: (selectedTask as any)?.wp_uuid || (selectedTask as any)?.uuid,
              taskSubject: (selectedTask as any)?.subject,
              assigneeName: (selectedTask as any)?.assigned_to_name || (selectedTask as any)?.assigned_to_email || 'Assignee',
            });
          }
          setConflictMode('duration');
          setTimeSlotConflictModalOpen(true);
        }}
      />

      {/* Bulk Actions Bar - Monday.com style bottom bar */}
      {selectedItems.size > 0 && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            bgcolor: isDark ? '#323644' : '#ffffff',
            borderRadius: '12px',
            px: 3,
            py: 1.5,
            boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
            border: `1px solid ${colors.border}`,
            zIndex: 1000,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                bgcolor: '#0073ea',
                color: '#fff',
                borderRadius: '6px',
                px: 1.5,
                py: 0.5,
                fontSize: '0.875rem',
                fontWeight: 600,
              }}
            >
              {selectedItems.size}
            </Box>
            <Typography sx={{ color: colors.text, fontSize: '0.875rem', fontWeight: 500 }}>
              Item{selectedItems.size > 1 ? 's' : ''} selected
            </Typography>
          </Box>

          <Box sx={{ width: 1, height: 24, bgcolor: colors.border }} />

          <Tooltip title="Duplicate" arrow>
            <IconButton
              onClick={handleBulkDuplicate}
              sx={{ 
                color: colors.textSecondary,
                '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', color: '#0073ea' }
              }}
            >
              <DuplicateIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Archive" arrow>
            <IconButton
              onClick={handleBulkArchive}
              sx={{ 
                color: colors.textSecondary,
                '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', color: '#fdab3d' }
              }}
            >
              <ArchiveIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Delete" arrow>
            <IconButton
              onClick={handleBulkDelete}
              sx={{ 
                color: colors.textSecondary,
                '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', color: '#e2445c' }
              }}
            >
              <DeleteIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>

          <Box sx={{ width: 1, height: 24, bgcolor: colors.border }} />

          <Tooltip title="Clear selection" arrow>
            <IconButton
              onClick={handleClearSelection}
              sx={{ 
                color: colors.textSecondary,
                '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }
              }}
            >
              <CloseIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      {/* Create Project Dialog */}
      <ProjectFormDialog
        open={projectDialogOpen}
        onClose={() => setProjectDialogOpen(false)}
        onSuccess={() => {
          setProjectDialogOpen(false);
          fetchData();
        }}
      />

      {/* Create Work Package Group Dialog */}
      <WorkPackageGroupDialog
        open={workPackageGroupDialogOpen}
        onClose={(success) => {
          setWorkPackageGroupDialogOpen(false);
          if (success) fetchData();
        }}
        isGlobalView={true}
        availableProjects={projects}
      />

      {/* Create Task Dialog */}
      <WorkPackageDialog
        open={taskDialogOpen}
        onClose={(success) => {
          setTaskDialogOpen(false);
          if (success) fetchData();
        }}
        isGlobalView={true}
        availableProjects={projects}
      />

      {/* Sub-Task Creation Dialog */}
      <WorkPackageDialog
        open={newTaskDialogOpen}
        onClose={(success) => {
          setNewTaskDialogOpen(false);
          setNewTaskProjectUuid('');
          setNewTaskParentTaskUuid(null);
          if (success) fetchData();
        }}
        projectUuid={newTaskProjectUuid}
        parentTaskUuid={newTaskParentTaskUuid || undefined}
      />

      {/* Time Slot Conflict Modal */}
      <TimeSlotConflictModal
        open={timeSlotConflictModalOpen}
        onClose={handleCancelAssignment}
        conflicts={timeSlotConflicts}
        freeSlots={timeSlotFreeSlots}
        summary={timeSlotSummary}
        isDayBlocked={timeSlotIsDayBlocked}
        assigneeName={conflictMode === 'assignment' 
          ? (pendingAssignment?.member?.full_name || pendingAssignment?.member?.email || 'User')
          : (pendingDurationUpdate?.assigneeName || 'Assignee')}
        date={conflictCheckDate}
        workPackageSubject={conflictMode === 'assignment'
          ? pendingAssignment?.task?.subject
          : pendingDurationUpdate?.taskSubject}
        onAssignAnyway={handleAssignAnyway}
        onCancel={handleCancelAssignment}
        mode={conflictMode}
      />

      {/* Delete Project Confirmation Dialog */}
      <DeleteProjectConfirmation
        open={deleteProjectDialogOpen}
        onClose={() => {
          setDeleteProjectDialogOpen(false);
          setProjectToDelete(null);
        }}
        project={projectToDelete}
        onSuccess={() => {
          setDeleteProjectDialogOpen(false);
          setProjectToDelete(null);
          fetchData();
          handleClearSelection();
        }}
      />

      {/* Delete Work Package Group Confirmation Dialog */}
      <DeleteWorkPackageGroupConfirmation
        open={deleteWPGroupDialogOpen}
        onClose={() => {
          setDeleteWPGroupDialogOpen(false);
          setWPGroupToDelete(null);
        }}
        group={wpGroupToDelete}
        onSuccess={() => {
          setDeleteWPGroupDialogOpen(false);
          setWPGroupToDelete(null);
          fetchData();
          handleClearSelection();
        }}
      />

      {/* Delete Task(s) Confirmation Dialog */}
      <DeleteTaskConfirmation
        open={deleteTaskDialogOpen}
        onClose={() => {
          setDeleteTaskDialogOpen(false);
          setTasksToDelete([]);
          setTaskIdsToDelete([]);
          setTaskNamesToDelete([]);
        }}
        tasks={tasksToDelete.length > 0 ? tasksToDelete : undefined}
        taskIds={taskIdsToDelete.length > 0 ? taskIdsToDelete : undefined}
        taskNames={taskNamesToDelete.length > 0 ? taskNamesToDelete : undefined}
        onSuccess={handleBulkDeleteSuccess}
      />

      {/* Advanced Filters Right Panel Drawer */}
      <Drawer
        anchor="right"
        open={filterValues.showAdvanced === true}
        onClose={() => setFilterValues({ ...filterValues, showAdvanced: false })}
        PaperProps={{
          sx: { width: 320, p: 3 }
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6">Advanced Filters</Typography>
          <IconButton onClick={() => setFilterValues({ ...filterValues, showAdvanced: false })}>
            <CloseIcon />
          </IconButton>
        </Box>
        
        <Divider sx={{ mb: 3 }} />
        
        {/* Priority Filter */}
        <FormControl fullWidth size="small" sx={{ mb: 3 }}>
          <InputLabel>Priority</InputLabel>
          <Select
            label="Priority"
            multiple
            value={filterValues.priority || []}
            onChange={(e) => setFilterValues({ ...filterValues, priority: e.target.value as string[] })}
            renderValue={(selected) => (selected as string[]).join(', ')}
          >
            {['Critical', 'High', 'Normal', 'Low'].map((priority) => (
              <MenuItem key={priority} value={priority}>
                <Checkbox checked={(filterValues.priority || []).includes(priority)} size="small" />
                <ListItemText primary={priority} />
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        
        {/* Owner Filter */}
        <FormControl fullWidth size="small" sx={{ mb: 3 }}>
          <InputLabel>Owner</InputLabel>
          <Select
            label="Owner"
            multiple
            value={filterValues.owner || []}
            onChange={(e) => setFilterValues({ ...filterValues, owner: e.target.value as string[] })}
            renderValue={(selected) => (selected as string[]).join(', ')}
          >
            {allUsers.map((user) => (
              <MenuItem key={user.user_uuid} value={user.user_uuid}>
                <Checkbox checked={(filterValues.owner || []).includes(user.user_uuid)} size="small" />
                <ListItemText primary={`${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email} />
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        
        {/* Collaborator Filter */}
        <FormControl fullWidth size="small" sx={{ mb: 3 }}>
          <InputLabel>Collaborator</InputLabel>
          <Select
            label="Collaborator"
            multiple
            value={filterValues.collaborator || []}
            onChange={(e) => setFilterValues({ ...filterValues, collaborator: e.target.value as string[] })}
            renderValue={(selected) => (selected as string[]).join(', ')}
          >
            {allUsers.map((user) => (
              <MenuItem key={user.user_uuid} value={user.user_uuid}>
                <Checkbox checked={(filterValues.collaborator || []).includes(user.user_uuid)} size="small" />
                <ListItemText primary={`${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email} />
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        
        {/* Timeline Filter */}
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Timeline</Typography>
        <Stack spacing={2} sx={{ mb: 3 }}>
          <DatePicker
            label="Start Date"
            value={filterValues.dateRange?.startDate ? dayjs(filterValues.dateRange.startDate) : null}
            onChange={(date) => setFilterValues({
              ...filterValues,
              dateRange: { ...filterValues.dateRange, startDate: date?.format('YYYY-MM-DD') }
            })}
            slotProps={{ textField: { size: 'small', fullWidth: true } }}
          />
          <DatePicker
            label="End Date"
            value={filterValues.dateRange?.endDate ? dayjs(filterValues.dateRange.endDate) : null}
            onChange={(date) => setFilterValues({
              ...filterValues,
              dateRange: { ...filterValues.dateRange, endDate: date?.format('YYYY-MM-DD') }
            })}
            slotProps={{ textField: { size: 'small', fullWidth: true } }}
          />
        </Stack>
        
        <Divider sx={{ mb: 3 }} />
        
        {/* Clear & Apply Buttons */}
        <Stack direction="row" spacing={2}>
          <Button
            variant="outlined"
            fullWidth
            onClick={() => setFilterValues({
              status: [],
              priority: [],
              owner: [],
              collaborator: [],
              dateRange: {},
              showAdvanced: true
            })}
          >
            Clear All
          </Button>
          <Button
            variant="contained"
            fullWidth
            onClick={() => setFilterValues({ ...filterValues, showAdvanced: false })}
          >
            Apply
          </Button>
        </Stack>
      </Drawer>
    </DashboardContent>
  );
};

export default MainTableView;

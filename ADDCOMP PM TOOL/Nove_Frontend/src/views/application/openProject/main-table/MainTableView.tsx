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
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs, { Dayjs } from 'dayjs';
import {
  Add as AddIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  Sort as SortIcon,
  ExpandMore as ExpandMoreIcon,
  ChevronRight as ChevronRightIcon,
  StarBorder as StarBorderIcon,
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
} from '@mui/icons-material';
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
import '@vibe/core/tokens';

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

type GroupingMode = 'status' | 'work_package' | 'project';

const STATUS_COLORS: Record<string, string> = {
  'to do': '#579bfc',
  'not started': '#c4c4c4',
  new: '#c4c4c4',
  open: '#0086c0',
  'in progress': '#fdab3d',
  'working on it': '#fdab3d',
  in_progress: '#fdab3d',
  done: '#00c875',
  closed: '#00c875',
  completed: '#00c875',
  stuck: '#e2445c',
  blocked: '#e2445c',
  assigned: '#a25ddc',
  'in approval': '#ffc875',
  'not assigned': '#c4c4c4',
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

const GROUP_COLORS = [
  '#00c875',
  '#579bfc',
  '#a25ddc',
  '#fdab3d',
  '#e2445c',
  '#0086c0',
  '#9d50dd',
  '#ff158a',
  '#037f4c',
];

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
  const [groupingMode, setGroupingMode] = useState<GroupingMode>('status');
  const [groupByAnchor, setGroupByAnchor] = useState<null | HTMLElement>(null);
  
  // Inline add task/work package state
  const [addingTaskInGroup, setAddingTaskInGroup] = useState<string | null>(null);
  const [addingWPInProject, setAddingWPInProject] = useState<string | null>(null);
  const [newTaskName, setNewTaskName] = useState('');
  const [newWPName, setNewWPName] = useState('');
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [isCreatingWP, setIsCreatingWP] = useState(false);
  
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
  const [datePickerType, setDatePickerType] = useState<'start' | 'due'>('start');
  const [selectedStartDate, setSelectedStartDate] = useState<Dayjs | null>(null);
  const [selectedDueDate, setSelectedDueDate] = useState<Dayjs | null>(null);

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
        openProjectService.getProjects({ status: 'active', page: 1, per_page: 100 }),
        openProjectService.getWorkPackageGroups({ page: 1, per_page: 100 }),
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
        projectSet.add(p.uuid);
      });
      setExpandedProjects(projectSet);

      const groupSet = new Set<string>();
      (groupsRes.data || []).forEach((g: WorkPackageGroup) => {
        groupSet.add(g.uuid);
      });
      setExpandedProjectWPGroups(groupSet);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filteredWorkPackages = useMemo(() => {
    if (!searchQuery) return workPackages;
    return workPackages.filter(
      (wp) =>
        wp.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        wp.assigned_to_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [workPackages, searchQuery]);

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
      const response = await openProjectService.getUsers?.();
      if (response?.success && response?.data) {
        setAllUsers(response.data);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoadingMembers(false);
    }
  };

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
      await openProjectService.createWorkPackage(projectUuid, {
        subject: newTaskName.trim(),
        type_id: 1, // Default task type
      });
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
      await openProjectService.createWorkPackageGroup({
        project_uuid: projectUuid,
        name: newWPName.trim(),
      });
      // Refresh work package groups
      const wpGroupsResponse = await openProjectService.getWorkPackageGroups();
      if (wpGroupsResponse.success && wpGroupsResponse.data) {
        setWorkPackageGroups(wpGroupsResponse.data);
      }
      setAddingWPInProject(null);
      setNewWPName('');
    } catch (err) {
      console.error('Error creating work package group:', err);
    } finally {
      setIsCreatingWP(false);
    }
  };

  // Handle owner click
  const handleOwnerClick = (event: React.MouseEvent<HTMLElement>, task: WorkPackage) => {
    event.stopPropagation();
    setSelectedTask(task);
    setOwnerPopoverAnchor(event.currentTarget);
    if (task.project_uuid) {
      fetchProjectMembers(task.project_uuid);
    }
  };

  // Handle collaborator click
  const handleCollaboratorClick = (event: React.MouseEvent<HTMLElement>, task: WorkPackage) => {
    event.stopPropagation();
    setSelectedTask(task);
    setCollaboratorPopoverAnchor(event.currentTarget);
    fetchAllUsers();
  };

  // Handle status click
  const handleStatusClick = (event: React.MouseEvent<HTMLElement>, task: WorkPackage) => {
    event.stopPropagation();
    setSelectedTask(task);
    setStatusPopoverAnchor(event.currentTarget);
    if (statuses.length === 0) fetchStatuses();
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

  // Update task owner
  const handleUpdateOwner = async (member: ProjectMember) => {
    if (!selectedTask) return;
    try {
      const wpUuid = (selectedTask as any).wp_uuid || (selectedTask as any).uuid;
      await openProjectService.updateWorkPackage(wpUuid, {
        assigned_to_uuid: member.user_uuid,
      });
      // Refresh data
      const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
      if (wpResponse.success && wpResponse.data) {
        setWorkPackages(wpResponse.data);
      }
    } catch (err) {
      console.error('Error updating owner:', err);
    }
    setOwnerPopoverAnchor(null);
    setSelectedTask(null);
  };

  // Update task status
  const handleUpdateStatus = async (statusId: number, statusName: string) => {
    if (!selectedTask) return;
    try {
      const wpUuid = (selectedTask as any).wp_uuid || (selectedTask as any).uuid;
      await openProjectService.updateWorkPackage(wpUuid, {
        status_id: statusId,
      });
      // Refresh data
      const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
      if (wpResponse.success && wpResponse.data) {
        setWorkPackages(wpResponse.data);
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
    setStatusPopoverAnchor(null);
    setSelectedTask(null);
  };

  // Update task priority
  const handleUpdatePriority = async (priorityId: number, priorityName: string) => {
    if (!selectedTask) return;
    try {
      const wpUuid = (selectedTask as any).wp_uuid || (selectedTask as any).uuid;
      await openProjectService.updateWorkPackage(wpUuid, {
        priority_id: priorityId,
      });
      // Refresh data
      const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
      if (wpResponse.success && wpResponse.data) {
        setWorkPackages(wpResponse.data);
      }
    } catch (err) {
      console.error('Error updating priority:', err);
    }
    setPriorityPopoverAnchor(null);
    setSelectedTask(null);
  };

  // Update task dates
  const handleUpdateDates = async () => {
    if (!selectedTask) return;
    try {
      const wpUuid = (selectedTask as any).wp_uuid || (selectedTask as any).uuid;
      await openProjectService.updateWorkPackage(wpUuid, {
        start_date: selectedStartDate?.format('YYYY-MM-DD'),
        due_date: selectedDueDate?.format('YYYY-MM-DD'),
      });
      // Refresh data
      const wpResponse = await openProjectService.getAllWorkPackages({ limit: 500, offset: 0, view_type: viewType });
      if (wpResponse.success && wpResponse.data) {
        setWorkPackages(wpResponse.data);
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

  const renderColumnHeader = (isSubitem = false) => (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: isSubitem
          ? '24px 32px 1fr 90px 110px 100px 40px'
          : '32px 32px 1fr 90px 100px 110px 90px 140px 90px 40px',
        alignItems: 'center',
        bgcolor: colors.columnHeader,
        borderBottom: `1px solid ${colors.border}`,
        py: 0.75,
        px: 1,
        ml: isSubitem ? 4 : 0,
      }}
    >
      {!isSubitem && <Box />}
      <Box />
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', fontWeight: 500, pl: 1 }}>
        {isSubitem ? 'Subitem' : 'Task'}
      </Typography>
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', fontWeight: 500, textAlign: 'center' }}>
        Owner
      </Typography>
      {!isSubitem && (
        <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', fontWeight: 500, textAlign: 'center' }}>
          Collaborators
        </Typography>
      )}
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', fontWeight: 500, textAlign: 'center' }}>
        Status
      </Typography>
      {!isSubitem && (
        <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', fontWeight: 500, textAlign: 'center' }}>
          Duration
        </Typography>
      )}
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', fontWeight: 500, textAlign: 'center' }}>
        {isSubitem ? 'Due Date' : 'Timeline'}
      </Typography>
      {!isSubitem && (
        <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', fontWeight: 500, textAlign: 'center' }}>
          Priority
        </Typography>
      )}
      <Box />
    </Box>
  );

  const renderTaskRow = (task: WorkPackage, groupColor: string, hasSubitems = false, subitemCount = 0) => {
    const taskId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
    const isExpanded = expandedWorkPackages.has(taskId);

    return (
      <Box
        key={taskId}
        sx={{
          display: 'grid',
          gridTemplateColumns: '32px 32px 1fr 90px 100px 110px 90px 140px 90px 40px',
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
          <input type="checkbox" style={{ width: 16, height: 16, accentColor: '#0073ea', cursor: 'pointer' }} />
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          {hasSubitems ? (
            <IconButton size="small" onClick={() => toggleWorkPackage(taskId)} sx={{ color: colors.textMuted, p: 0.25 }}>
              {isExpanded ? <ExpandMoreIcon sx={{ fontSize: 18 }} /> : <ChevronRightIcon sx={{ fontSize: 18 }} />}
            </IconButton>
          ) : (
            <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
              <StarBorderIcon sx={{ fontSize: 16 }} />
            </IconButton>
          )}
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

        {/* Collaborators Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center' }} onClick={(e) => handleCollaboratorClick(e, task)}>
          <Tooltip title="Add collaborators" arrow>
            <Avatar sx={{ width: 28, height: 28, bgcolor: 'transparent', border: `1px dashed ${colors.textMuted}`, cursor: 'pointer', '&:hover': { borderColor: '#0073ea', bgcolor: 'rgba(0,115,234,0.1)' } }}>
              <AddIcon sx={{ fontSize: 14, color: colors.textMuted }} />
            </Avatar>
          </Tooltip>
        </Box>

        {/* Status Column - Clickable */}
        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }} onClick={(e) => handleStatusClick(e, task)}>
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
        <Box sx={{ display: 'flex', justifyContent: 'center', cursor: 'pointer' }} onClick={(e) => handleTimelineClick(e, task, 'start')}>
          <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', textAlign: 'center', '&:hover': { color: '#0073ea' } }}>
            {calculateDuration(task.start_date, task.due_date)}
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

        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
            <MoreHorizIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>
      </Box>
    );
  };

  const renderSubitemRow = (task: WorkPackage, groupColor: string, isLast: boolean) => {
    const subitemId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
    return (
    <Box
      key={subitemId}
      sx={{
        display: 'flex',
        alignItems: 'stretch',
        bgcolor: colors.subitemBg,
        borderBottom: `1px solid ${colors.subitemBorder}`,
        ml: 4,
        minHeight: 36,
      }}
    >
      <CurvedConnector isLast={isLast} color={groupColor || colors.connectorLine} />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '32px 1fr 90px 110px 100px 40px',
          alignItems: 'center',
          flex: 1,
          py: 0.5,
          px: 1,
          transition: 'background-color 0.15s',
          '&:hover': { bgcolor: colors.rowHover },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <input type="checkbox" style={{ width: 14, height: 14, accentColor: '#0073ea', cursor: 'pointer' }} />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 1, overflow: 'hidden' }}>
          <Typography
            sx={{
              color: colors.text,
              fontSize: '0.8rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontWeight: 400,
              flex: 1,
            }}
          >
            {task.subject}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          {task.assigned_to_name ? (
            <Tooltip title={task.assigned_to_name} arrow>
              <Avatar
                src={getEmployeePhoto(task.assigned_to_photo || task.assigned_to_name)}
                sx={{
                  width: 24,
                  height: 24,
                  fontSize: '0.65rem',
                  bgcolor: stringToColor(task.assigned_to_name),
                }}
              >
                {task.assigned_to_name.charAt(0).toUpperCase()}
              </Avatar>
            </Tooltip>
          ) : (
            <Avatar sx={{ width: 24, height: 24, bgcolor: 'transparent', border: `1px dashed ${colors.textMuted}` }}>
              <AddIcon sx={{ fontSize: 12, color: colors.textMuted }} />
            </Avatar>
          )}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }}>
          <Box
            sx={{
              bgcolor: getStatusColor(task.status_name || ''),
              color: '#ffffff',
              textAlign: 'center',
              py: 0.25,
              px: 0.75,
              borderRadius: '4px',
              fontSize: '0.65rem',
              fontWeight: 500,
              width: '100%',
            }}
          >
            {task.status_name || 'New'}
          </Box>
        </Box>

        <Typography sx={{ color: colors.textSecondary, fontSize: '0.7rem', textAlign: 'center' }}>
          {task.due_date ? formatDate(task.due_date) : '-'}
        </Typography>

        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
            <MoreHorizIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
      </Box>
    </Box>
  );
  };

  const renderAddSubitemRow = (groupColor: string) => (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'stretch',
        bgcolor: colors.subitemBg,
        ml: 4,
        minHeight: 32,
      }}
    >
      {/* End cap of the connector line */}
      <Box sx={{ width: 32, ml: 1, display: 'flex', alignItems: 'center', position: 'relative' }}>
        <Box 
          sx={{ 
            position: 'absolute',
            left: 8,
            top: 0,
            width: 2, 
            height: 'calc(50% + 1px)', 
            bgcolor: groupColor || colors.connectorLine,
          }} 
        />
        <Box 
          sx={{ 
            position: 'absolute',
            left: 8,
            top: 'calc(50% - 1px)',
            width: 16,
            height: 2, 
            bgcolor: groupColor || colors.connectorLine,
            borderBottomLeftRadius: '8px',
          }} 
        />
      </Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          p: 1,
          cursor: 'pointer',
          transition: 'background-color 0.15s',
          '&:hover': { bgcolor: colors.rowHover },
        }}
      >
        <AddIcon sx={{ color: groupColor || colors.textMuted, fontSize: 14 }} />
        <Typography sx={{ color: colors.textMuted, fontSize: '0.8rem' }}>Add subitem</Typography>
      </Box>
    </Box>
  );

  const renderAddTaskRow = (groupId: string, groupColor: string, projectUuid: string) => {
    const isAdding = addingTaskInGroup === groupId;
    
    if (isAdding) {
      return (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '32px 32px 1fr 90px 100px 110px 90px 140px 90px 40px',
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

    return sortedStatuses.map((status, statusIndex) => {
      const tasks = statusMap.get(status) || [];
      const isExpanded = expandedStatusGroups.has(status);
      const groupColor = STATUS_COLORS[status.toLowerCase()] || GROUP_COLORS[statusIndex % GROUP_COLORS.length];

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
            {renderColumnHeader()}
            {tasks.map((task) => renderTaskRow(task, groupColor))}
            {renderAddTaskRow(`status-${status}`, groupColor, tasks[0]?.project_uuid || projects[0]?.project_uuid || '')}
          </Collapse>
        </Box>
      );
    });
  };

  const renderWorkPackageGroupView = () => {
    const wpGroupsWithTasks = workPackageGroups.map((group, index) => {
      const groupUuid = (group as any).group_uuid || (group as any).uuid;
      const tasks = filteredWorkPackages.filter((wp) => wp.work_package_group_uuid === groupUuid);
      return {
        ...group,
        uuid: groupUuid,
        tasks,
        color: group.color || GROUP_COLORS[index % GROUP_COLORS.length],
      };
    });

    const ungroupedTasks = filteredWorkPackages.filter((wp) => !wp.work_package_group_uuid);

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
                  const subTasks = filteredWorkPackages.filter((wp) => wp.parent_id === task.id);
                  const hasSubitems = subTasks.length > 0;
                  const taskIsExpanded = expandedWorkPackages.has(taskId);

                  return (
                    <React.Fragment key={taskId}>
                      {renderTaskRow(task, group.color, hasSubitems, subTasks.length)}
                      {hasSubitems && (
                        <Collapse in={taskIsExpanded}>
                          {subTasks.map((subTask, idx) => renderSubitemRow(subTask, group.color, idx === subTasks.length - 1))}
                          {renderAddSubitemRow(group.color)}
                        </Collapse>
                      )}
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
              {ungroupedTasks.map((task) => renderTaskRow(task, '#757575'))}
              {renderAddTaskRow('ungrouped', '#757575', ungroupedTasks[0]?.project_uuid || projects[0]?.project_uuid || '')}
            </Collapse>
          </Box>
        )}
      </>
    );
  };

  const renderProjectHierarchyView = () => {
    const projectsWithData = projects.map((project, projectIndex) => {
      const projectUuid = (project as any).project_uuid || (project as any).uuid;
      const projectTasks = filteredWorkPackages.filter((wp) => wp.project_uuid === projectUuid);
      const projectColor = GROUP_COLORS[projectIndex % GROUP_COLORS.length];

      const wpGroupMap = new Map<string, { group: WorkPackageGroup | null; tasks: WorkPackage[] }>();

      projectTasks.forEach((wp) => {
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

      return {
        ...project,
        uuid: projectUuid,
        color: projectColor,
        wpGroups: Array.from(wpGroupMap.entries()).map(([id, data], idx) => ({
          id,
          name: data.group?.name || 'Ungrouped',
          color: data.group?.color || GROUP_COLORS[(idx + 2) % GROUP_COLORS.length],
          tasks: data.tasks,
        })),
        totalTasks: projectTasks.length,
      };
    }).filter((p) => p.totalTasks > 0);

    return projectsWithData.map((project) => {
      const isProjectExpanded = expandedProjects.has(project.uuid);

      return (
        <Box key={project.uuid}>
          <Box
            onClick={() => toggleProject(project.uuid)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              p: 1.25,
              bgcolor: colors.groupHeader,
              cursor: 'pointer',
              borderLeft: `4px solid ${project.color}`,
              transition: 'background-color 0.15s',
              '&:hover': { bgcolor: colors.groupHeaderHover },
            }}
          >
            <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
              {isProjectExpanded ? <ExpandMoreIcon sx={{ fontSize: 20 }} /> : <ChevronRightIcon sx={{ fontSize: 20 }} />}
            </IconButton>
            <FolderIcon sx={{ color: project.color, fontSize: 20 }} />
            <Typography sx={{ color: project.color, fontWeight: 600, fontSize: '1rem' }}>{project.name}</Typography>
            <Chip
              label={`${project.totalTasks} ${project.totalTasks === 1 ? 'Task' : 'Tasks'}`}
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

          <Collapse in={isProjectExpanded}>
            {project.wpGroups.map((wpGroup) => {
              const isWPGroupExpanded = expandedProjectWPGroups.has(wpGroup.id);

              return (
                <Box key={wpGroup.id}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      p: 1,
                      pl: 2,
                      bgcolor: colors.rowBg,
                      borderLeft: `4px solid ${project.color}`,
                      cursor: 'pointer',
                      transition: 'background-color 0.15s',
                      '&:hover': { bgcolor: colors.rowHover },
                    }}
                  >
                    {/* Checkbox for Work Package */}
                    <input 
                      type="checkbox" 
                      onClick={(e) => e.stopPropagation()}
                      style={{ width: 14, height: 14, accentColor: '#0073ea', cursor: 'pointer' }} 
                    />
                    <IconButton 
                      size="small" 
                      onClick={() => toggleProjectWPGroup(wpGroup.id)}
                      sx={{ color: colors.textMuted, p: 0.25 }}
                    >
                      {isWPGroupExpanded ? <ExpandMoreIcon sx={{ fontSize: 18 }} /> : <ChevronRightIcon sx={{ fontSize: 18 }} />}
                    </IconButton>
                    <Box 
                      sx={{ width: 12, height: 12, borderRadius: '2px', bgcolor: wpGroup.color }} 
                      onClick={() => toggleProjectWPGroup(wpGroup.id)}
                    />
                    <Typography 
                      onClick={() => toggleProjectWPGroup(wpGroup.id)}
                      sx={{ color: colors.text, fontSize: '0.9rem', fontWeight: 500 }}
                    >
                      {wpGroup.name}
                    </Typography>
                    <Chip
                      label={wpGroup.tasks.length}
                      size="small"
                      onClick={() => toggleProjectWPGroup(wpGroup.id)}
                      sx={{
                        bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                        color: colors.textSecondary,
                        fontSize: '0.65rem',
                        height: 18,
                        minWidth: 24,
                      }}
                    />
                  </Box>

                  <Collapse in={isWPGroupExpanded}>
                    <Box sx={{ ml: 4, borderLeft: `4px solid ${project.color}` }}>
                      {renderColumnHeader()}
                      {wpGroup.tasks.map((task, taskIdx) => {
                        const taskId = (task as any).wp_uuid || (task as any).uuid || String(task.id);
                        const subTasks = filteredWorkPackages.filter((wp) => wp.parent_id === task.id);
                        const hasSubitems = subTasks.length > 0;
                        const taskIsExpanded = expandedWorkPackages.has(taskId);

                        return (
                          <React.Fragment key={taskId}>
                            {renderTaskRow(task, wpGroup.color, hasSubitems, subTasks.length)}
                            {hasSubitems && (
                              <Collapse in={taskIsExpanded}>
                                {subTasks.map((subTask, idx) => renderSubitemRow(subTask, wpGroup.color, idx === subTasks.length - 1))}
                                {renderAddSubitemRow(wpGroup.color)}
                              </Collapse>
                            )}
                          </React.Fragment>
                        );
                      })}
                      {renderAddTaskRow(wpGroup.id, wpGroup.color, project.uuid)}
                    </Box>
                  </Collapse>
                </Box>
              );
            })}
            {/* Add Work Package button */}
            {renderAddWorkPackageRow(project.uuid, project.color)}
          </Collapse>
        </Box>
      );
    });
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', bgcolor: colors.background }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3, bgcolor: colors.background }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, bgcolor: colors.background, minHeight: '100vh' }}>
      <CustomBreadcrumbs
        heading="Main Table"
        links={[
          { name: 'Dashboard', href: main_app_routes.root },
          { name: 'OpenProjects', href: main_app_routes.app.openProjects.projects.root },
          { name: 'Main Table' },
        ]}
        sx={{
          mb: 3,
          '& .MuiBreadcrumbs-root': { color: colors.textSecondary },
          '& .MuiTypography-h4': { color: colors.text },
        }}
      />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3, flexWrap: 'wrap' }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          sx={{
            bgcolor: colors.buttonBg,
            '&:hover': { bgcolor: colors.buttonHover },
            textTransform: 'none',
            fontWeight: 600,
            px: 2,
            py: 0.75,
            fontSize: '0.875rem',
            borderRadius: '4px',
          }}
        >
          New task
        </Button>

        <TextField
          size="small"
          placeholder="Search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: colors.textMuted, fontSize: 20 }} />
              </InputAdornment>
            ),
          }}
          sx={{
            minWidth: 200,
            '& .MuiOutlinedInput-root': {
              bgcolor: colors.searchBg,
              color: colors.text,
              fontSize: '0.875rem',
              '& fieldset': { borderColor: colors.border },
              '&:hover fieldset': { borderColor: colors.buttonBg },
              '&.Mui-focused fieldset': { borderColor: colors.buttonBg },
            },
            '& input::placeholder': { color: colors.textMuted, opacity: 1 },
          }}
        />

        <Button startIcon={<PersonIcon sx={{ fontSize: 18 }} />} sx={{ color: colors.textSecondary, textTransform: 'none', fontSize: '0.875rem' }}>
          Person
        </Button>

        <Button
          startIcon={<FilterIcon sx={{ fontSize: 18 }} />}
          endIcon={<ArrowDownIcon sx={{ fontSize: 16 }} />}
          sx={{ color: colors.textSecondary, textTransform: 'none', fontSize: '0.875rem' }}
        >
          Filter
        </Button>

        <Button startIcon={<SortIcon sx={{ fontSize: 18 }} />} sx={{ color: colors.textSecondary, textTransform: 'none', fontSize: '0.875rem' }}>
          Sort
        </Button>

        <Button
          onClick={(e) => setGroupByAnchor(e.currentTarget)}
          startIcon={<GroupByIcon sx={{ fontSize: 18 }} />}
          endIcon={<ArrowDownIcon sx={{ fontSize: 16 }} />}
          sx={{
            color: colors.textSecondary,
            textTransform: 'none',
            fontSize: '0.875rem',
            bgcolor: groupByAnchor ? (isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)') : 'transparent',
          }}
        >
          Group by
        </Button>

        <Menu
          anchorEl={groupByAnchor}
          open={Boolean(groupByAnchor)}
          onClose={() => setGroupByAnchor(null)}
          PaperProps={{
            sx: {
              bgcolor: colors.surface,
              border: `1px solid ${colors.border}`,
              boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.3)' : '0 4px 12px rgba(0,0,0,0.1)',
              minWidth: 180,
            },
          }}
        >
          <MenuItem
            onClick={() => { setGroupingMode('status'); setGroupByAnchor(null); }}
            selected={groupingMode === 'status'}
            sx={{ color: colors.text, fontSize: '0.875rem' }}
          >
            <StatusIcon sx={{ mr: 1.5, fontSize: 18, color: colors.textSecondary }} />
            Task Status
          </MenuItem>
          <MenuItem
            onClick={() => { setGroupingMode('work_package'); setGroupByAnchor(null); }}
            selected={groupingMode === 'work_package'}
            sx={{ color: colors.text, fontSize: '0.875rem' }}
          >
            <AssignmentIcon sx={{ mr: 1.5, fontSize: 18, color: colors.textSecondary }} />
            Work Package
          </MenuItem>
          <MenuItem
            onClick={() => { setGroupingMode('project'); setGroupByAnchor(null); }}
            selected={groupingMode === 'project'}
            sx={{ color: colors.text, fontSize: '0.875rem' }}
          >
            <FolderIcon sx={{ mr: 1.5, fontSize: 18, color: colors.textSecondary }} />
            Project
          </MenuItem>
        </Menu>
      </Box>

      <Box
        sx={{
          bgcolor: colors.surface,
          borderRadius: '8px',
          overflow: 'hidden',
          border: `1px solid ${colors.border}`,
        }}
      >
        {groupingMode === 'status' && renderStatusGroupView()}
        {groupingMode === 'work_package' && renderWorkPackageGroupView()}
        {groupingMode === 'project' && renderProjectHierarchyView()}
      </Box>

      {filteredWorkPackages.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 8, color: colors.textSecondary }}>
          <Typography variant="h6">No tasks found</Typography>
          <Typography variant="body2">{searchQuery ? 'Try adjusting your search' : 'Create your first task to get started'}</Typography>
        </Box>
      )}

      {/* Owner Popover */}
      <Popover
        open={Boolean(ownerPopoverAnchor)}
        anchorEl={ownerPopoverAnchor}
        onClose={() => { setOwnerPopoverAnchor(null); setSelectedTask(null); }}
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
            sx={{
              '& .MuiInputBase-root': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)', fontSize: '0.875rem' },
              '& .MuiInputBase-input': { color: colors.text, py: 0.75 },
            }}
          />
        </Box>
        <List sx={{ maxHeight: 280, overflow: 'auto', py: 0.5 }}>
          {loadingMembers ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={24} /></Box>
          ) : projectMembers.length === 0 ? (
            <Typography sx={{ color: colors.textMuted, textAlign: 'center', py: 2, fontSize: '0.875rem' }}>No members found</Typography>
          ) : (
            projectMembers.map((member) => (
              <ListItemButton
                key={member.user_uuid}
                onClick={() => handleUpdateOwner(member)}
                sx={{ py: 1, '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' } }}
              >
                <Avatar
                  src={member.photo}
                  sx={{ width: 28, height: 28, mr: 1.5, bgcolor: stringToColor(member.user_name || '') }}
                >
                  {(member.user_name || '?').charAt(0).toUpperCase()}
                </Avatar>
                <ListItemText
                  primary={member.user_name}
                  primaryTypographyProps={{ sx: { color: colors.text, fontSize: '0.875rem' } }}
                />
                {selectedTask?.assigned_to_uuid === member.user_uuid && (
                  <CheckIcon sx={{ color: '#00c875', fontSize: 18 }} />
                )}
              </ListItemButton>
            ))
          )}
        </List>
      </Popover>

      {/* Collaborator Popover */}
      <Popover
        open={Boolean(collaboratorPopoverAnchor)}
        anchorEl={collaboratorPopoverAnchor}
        onClose={() => { setCollaboratorPopoverAnchor(null); setSelectedTask(null); }}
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
          <Typography sx={{ color: colors.text, fontWeight: 600, fontSize: '0.9rem', mb: 1 }}>Add Collaborators</Typography>
          <TextField
            size="small"
            placeholder="Search users..."
            fullWidth
            sx={{
              '& .MuiInputBase-root': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)', fontSize: '0.875rem' },
              '& .MuiInputBase-input': { color: colors.text, py: 0.75 },
            }}
          />
        </Box>
        <List sx={{ maxHeight: 280, overflow: 'auto', py: 0.5 }}>
          {loadingMembers ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={24} /></Box>
          ) : (
            <Typography sx={{ color: colors.textMuted, textAlign: 'center', py: 2, fontSize: '0.875rem' }}>Select users to add as collaborators</Typography>
          )}
        </List>
      </Popover>

      {/* Status Popover */}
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
          <Typography sx={{ color: colors.textSecondary, fontSize: '0.75rem', fontWeight: 500, px: 1, py: 0.5 }}>Change Status</Typography>
          <List sx={{ py: 0.5 }}>
            {statuses.map((status) => (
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
                    bgcolor: getStatusColor(status.name),
                    mr: 1.5,
                  }}
                />
                <ListItemText
                  primary={status.name}
                  primaryTypographyProps={{ sx: { color: colors.text, fontSize: '0.875rem' } }}
                />
                {selectedTask?.status_id === status.id && (
                  <CheckIcon sx={{ color: '#00c875', fontSize: 16 }} />
                )}
              </ListItemButton>
            ))}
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
    </Box>
  );
};

export default MainTableView;

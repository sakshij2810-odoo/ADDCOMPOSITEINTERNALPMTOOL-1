import React, { useEffect, useState, useMemo } from 'react';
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
} from '@mui/material';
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
} from '@mui/icons-material';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import {
  openProjectService,
  WorkPackage,
  Project,
  WorkPackageGroup,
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

  const CurvedConnector = ({ isLast, color }: { isLast: boolean; color: string }) => (
    <Box
      sx={{
        position: 'relative',
        width: 24,
        height: '100%',
        minHeight: 40,
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: 11,
          top: 0,
          width: 2,
          height: isLast ? '50%' : '100%',
          bgcolor: color,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          left: 11,
          top: '50%',
          width: 12,
          height: 2,
          bgcolor: color,
          transform: 'translateY(-50%)',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          left: 7,
          top: 'calc(50% - 4px)',
          width: 8,
          height: 8,
          borderRadius: '50%',
          bgcolor: color,
          border: `2px solid ${colors.rowBg}`,
        }}
      />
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

        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          {task.assigned_to_name ? (
            <Tooltip title={task.assigned_to_name} arrow>
              <Avatar
                src={getEmployeePhoto(task.assigned_to_photo || task.assigned_to_name)}
                sx={{
                  width: 28,
                  height: 28,
                  fontSize: '0.75rem',
                  bgcolor: stringToColor(task.assigned_to_name),
                  border: `2px solid ${colors.rowBg}`,
                }}
              >
                {task.assigned_to_name.charAt(0).toUpperCase()}
              </Avatar>
            </Tooltip>
          ) : (
            <Tooltip title="Assign owner" arrow>
              <Avatar sx={{ width: 28, height: 28, bgcolor: 'transparent', border: `1px dashed ${colors.textMuted}`, cursor: 'pointer' }}>
                <AddIcon sx={{ fontSize: 14, color: colors.textMuted }} />
              </Avatar>
            </Tooltip>
          )}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Tooltip title="Add collaborators" arrow>
            <Avatar sx={{ width: 28, height: 28, bgcolor: 'transparent', border: `1px dashed ${colors.textMuted}`, cursor: 'pointer' }}>
              <AddIcon sx={{ fontSize: 14, color: colors.textMuted }} />
            </Avatar>
          </Tooltip>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }}>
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
              transition: 'opacity 0.15s',
              '&:hover': { opacity: 0.85 },
            }}
          >
            {task.status_name || 'New'}
          </Box>
        </Box>

        <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', textAlign: 'center' }}>
          {calculateDuration(task.start_date, task.due_date)}
        </Typography>

        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }}>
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
            <Typography sx={{ color: colors.textMuted, fontSize: '0.75rem' }}>-</Typography>
          )}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center', px: 0.5 }}>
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
              transition: 'opacity 0.15s',
              '&:hover': { opacity: 0.85 },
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
      <CurvedConnector isLast={isLast} color={colors.connectorLine} />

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
      <Box sx={{ width: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Box sx={{ width: 2, height: '50%', bgcolor: colors.connectorLine }} />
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
        <AddIcon sx={{ color: colors.textMuted, fontSize: 14 }} />
        <Typography sx={{ color: colors.textMuted, fontSize: '0.8rem' }}>Add subitem</Typography>
      </Box>
    </Box>
  );

  const renderAddTaskRow = (groupColor: string) => (
    <Box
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
            {renderAddTaskRow(groupColor)}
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
                {renderAddTaskRow(group.color)}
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
              {renderAddTaskRow('#757575')}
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
                    onClick={() => toggleProjectWPGroup(wpGroup.id)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      p: 1,
                      pl: 4,
                      bgcolor: colors.rowBg,
                      borderLeft: `4px solid ${project.color}`,
                      cursor: 'pointer',
                      transition: 'background-color 0.15s',
                      '&:hover': { bgcolor: colors.rowHover },
                    }}
                  >
                    <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
                      {isWPGroupExpanded ? <ExpandMoreIcon sx={{ fontSize: 18 }} /> : <ChevronRightIcon sx={{ fontSize: 18 }} />}
                    </IconButton>
                    <Box sx={{ width: 12, height: 12, borderRadius: '2px', bgcolor: wpGroup.color }} />
                    <Typography sx={{ color: colors.text, fontSize: '0.9rem', fontWeight: 500 }}>{wpGroup.name}</Typography>
                    <Chip
                      label={wpGroup.tasks.length}
                      size="small"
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
                      {renderAddTaskRow(wpGroup.color)}
                    </Box>
                  </Collapse>
                </Box>
              );
            })}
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
    </Box>
  );
};

export default MainTableView;

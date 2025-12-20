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
};

const PRIORITY_COLORS: Record<string, string> = {
  low: '#579bfc',
  medium: '#fdab3d',
  high: '#e2445c',
  critical: '#333333',
  '1': '#579bfc',
  '2': '#fdab3d',
  '3': '#e2445c',
};

const GROUP_COLORS = [
  '#579bfc',
  '#00c875',
  '#fdab3d',
  '#e2445c',
  '#0086c0',
  '#9d50dd',
  '#ff158a',
  '#037f4c',
];

interface GroupedItem {
  id: string;
  name: string;
  color: string;
  tasks: WorkPackage[];
  isExpanded: boolean;
  projectName?: string;
  workPackageGroups?: Array<{
    id: string;
    name: string;
    color: string;
    tasks: WorkPackage[];
    isExpanded: boolean;
  }>;
}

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
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [expandedSubGroups, setExpandedSubGroups] = useState<Set<string>>(new Set());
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
        openProjectService.getWorkPackages({
          page: 1,
          per_page: 500,
          filters: { status: 'open' },
        }),
      ]);

      setProjects(projectsRes.data || []);
      setWorkPackageGroups(groupsRes.data || []);
      setWorkPackages(wpRes.data || []);

      const statusSet = new Set<string>();
      (wpRes.data || []).forEach((wp: WorkPackage) => {
        statusSet.add(wp.status_name || 'New');
      });
      setExpandedGroups(statusSet);

      const groupSet = new Set<string>();
      (groupsRes.data || []).forEach((g: WorkPackageGroup) => {
        groupSet.add(g.uuid);
      });
      setExpandedSubGroups(groupSet);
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

  const groupedData = useMemo((): GroupedItem[] => {
    const groups: GroupedItem[] = [];

    if (groupingMode === 'status') {
      const statusMap = new Map<string, WorkPackage[]>();

      filteredWorkPackages.forEach((wp) => {
        const status = wp.status_name || 'New';
        if (!statusMap.has(status)) {
          statusMap.set(status, []);
        }
        statusMap.get(status)!.push(wp);
      });

      const statusOrder = ['To do', 'Not Started', 'New', 'Open', 'In Progress', 'Working on it', 'Done', 'Closed', 'Stuck'];
      const sortedStatuses = Array.from(statusMap.keys()).sort((a, b) => {
        const aIndex = statusOrder.findIndex(s => s.toLowerCase() === a.toLowerCase());
        const bIndex = statusOrder.findIndex(s => s.toLowerCase() === b.toLowerCase());
        if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;
        return aIndex - bIndex;
      });

      sortedStatuses.forEach((status, index) => {
        const tasks = statusMap.get(status) || [];
        groups.push({
          id: status,
          name: status,
          color: STATUS_COLORS[status.toLowerCase()] || GROUP_COLORS[index % GROUP_COLORS.length],
          tasks,
          isExpanded: expandedGroups.has(status),
        });
      });
    } else if (groupingMode === 'work_package') {
      workPackageGroups.forEach((group, index) => {
        const groupTasks = filteredWorkPackages.filter(
          (wp) => wp.work_package_group_uuid === group.uuid
        );

        if (groupTasks.length > 0 || !searchQuery) {
          groups.push({
            id: group.uuid,
            name: group.name,
            color: group.color || GROUP_COLORS[index % GROUP_COLORS.length],
            tasks: groupTasks,
            isExpanded: expandedGroups.has(group.uuid),
            projectName: group.project_name,
          });
        }
      });

      const ungroupedTasks = filteredWorkPackages.filter(
        (wp) => !wp.work_package_group_uuid
      );
      if (ungroupedTasks.length > 0) {
        groups.push({
          id: 'ungrouped',
          name: 'Ungrouped Tasks',
          color: '#757575',
          tasks: ungroupedTasks,
          isExpanded: expandedGroups.has('ungrouped'),
        });
      }
    } else if (groupingMode === 'project') {
      const projectMap = new Map<string, { project: Project; wpGroups: Map<string, WorkPackage[]> }>();

      projects.forEach((project) => {
        projectMap.set(project.uuid, { project, wpGroups: new Map() });
      });

      filteredWorkPackages.forEach((wp) => {
        if (wp.project_uuid && projectMap.has(wp.project_uuid)) {
          const projectData = projectMap.get(wp.project_uuid)!;
          const groupId = wp.work_package_group_uuid || 'ungrouped';
          if (!projectData.wpGroups.has(groupId)) {
            projectData.wpGroups.set(groupId, []);
          }
          projectData.wpGroups.get(groupId)!.push(wp);
        }
      });

      projectMap.forEach((data, projectUuid) => {
        if (data.wpGroups.size > 0) {
          const subGroups: GroupedItem['workPackageGroups'] = [];
          
          data.wpGroups.forEach((tasks, groupId) => {
            const wpGroup = workPackageGroups.find(g => g.uuid === groupId);
            subGroups.push({
              id: groupId,
              name: wpGroup?.name || 'Ungrouped Tasks',
              color: wpGroup?.color || '#757575',
              tasks,
              isExpanded: expandedSubGroups.has(groupId),
            });
          });

          groups.push({
            id: projectUuid,
            name: data.project.name,
            color: GROUP_COLORS[groups.length % GROUP_COLORS.length],
            tasks: [],
            isExpanded: expandedGroups.has(projectUuid),
            workPackageGroups: subGroups,
          });
        }
      });
    }

    return groups;
  }, [filteredWorkPackages, workPackageGroups, projects, expandedGroups, expandedSubGroups, groupingMode, searchQuery]);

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

  const toggleSubGroup = (groupId: string) => {
    setExpandedSubGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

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

  const renderColumnHeader = () => (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '32px 32px 1fr 90px 100px 110px 90px 140px 90px 40px',
        alignItems: 'center',
        bgcolor: colors.columnHeader,
        borderBottom: `1px solid ${colors.border}`,
        py: 1,
        px: 1,
        position: 'sticky',
        top: 0,
        zIndex: 1,
      }}
    >
      <Box />
      <Box />
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', fontWeight: 500, pl: 1 }}>
        Task
      </Typography>
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', fontWeight: 500, textAlign: 'center' }}>
        Owner
      </Typography>
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', fontWeight: 500, textAlign: 'center' }}>
        Collaborators
      </Typography>
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', fontWeight: 500, textAlign: 'center' }}>
        Status
      </Typography>
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', fontWeight: 500, textAlign: 'center' }}>
        Duration
      </Typography>
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', fontWeight: 500, textAlign: 'center' }}>
        Timeline
      </Typography>
      <Typography sx={{ color: colors.textSecondary, fontSize: '0.8rem', fontWeight: 500, textAlign: 'center' }}>
        Priority
      </Typography>
      <Box />
    </Box>
  );

  const renderTaskRow = (task: WorkPackage, groupColor: string, isSubItem = false) => (
    <Box
      key={task.uuid}
      sx={{
        display: 'grid',
        gridTemplateColumns: '32px 32px 1fr 90px 100px 110px 90px 140px 90px 40px',
        alignItems: 'center',
        bgcolor: colors.rowBg,
        borderBottom: `1px solid ${colors.border}`,
        borderLeft: isSubItem ? 'none' : `3px solid ${groupColor}`,
        ml: isSubItem ? 4 : 0,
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
          style={{
            width: 16,
            height: 16,
            accentColor: '#0073ea',
            cursor: 'pointer',
          }}
        />
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
          <StarBorderIcon sx={{ fontSize: 16 }} />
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
                border: `2px solid ${isDark ? '#30323e' : '#ffffff'}`,
              }}
            >
              {task.assigned_to_name.charAt(0).toUpperCase()}
            </Avatar>
          </Tooltip>
        ) : (
          <Tooltip title="Assign owner" arrow>
            <Avatar
              sx={{
                width: 28,
                height: 28,
                bgcolor: 'transparent',
                border: `1px dashed ${colors.textMuted}`,
                cursor: 'pointer',
              }}
            >
              <AddIcon sx={{ fontSize: 14, color: colors.textMuted }} />
            </Avatar>
          </Tooltip>
        )}
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <Tooltip title="Add collaborators" arrow>
          <Avatar
            sx={{
              width: 28,
              height: 28,
              bgcolor: 'transparent',
              border: `1px dashed ${colors.textMuted}`,
              cursor: 'pointer',
            }}
          >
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
            fontSize: '0.75rem',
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

      <Typography
        sx={{
          color: colors.textSecondary,
          fontSize: '0.8rem',
          textAlign: 'center',
        }}
      >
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
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: task.due_date && new Date(task.due_date) < new Date() ? '#e2445c' : '#579bfc',
              }}
            />
            <Typography sx={{ color: colors.textSecondary, fontSize: '0.7rem' }}>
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
            fontSize: '0.75rem',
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

  const renderAddTaskRow = (groupColor: string, isSubGroup = false) => (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        p: 1.25,
        pl: isSubGroup ? 6 : 2,
        bgcolor: colors.rowBg,
        borderLeft: `3px solid ${groupColor}`,
        cursor: 'pointer',
        transition: 'background-color 0.15s',
        '&:hover': { bgcolor: colors.rowHover },
      }}
    >
      <AddIcon sx={{ color: colors.textMuted, fontSize: 16 }} />
      <Typography sx={{ color: colors.textMuted, fontSize: '0.875rem' }}>
        Add task
      </Typography>
    </Box>
  );

  const renderGroupHeader = (group: GroupedItem, taskCount: number) => (
    <Box
      onClick={() => toggleGroup(group.id)}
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
        {group.isExpanded ? (
          <ExpandMoreIcon sx={{ fontSize: 20 }} />
        ) : (
          <ChevronRightIcon sx={{ fontSize: 20 }} />
        )}
      </IconButton>

      <Typography
        sx={{
          color: group.color,
          fontWeight: 600,
          fontSize: '0.95rem',
        }}
      >
        {group.name}
      </Typography>

      <Chip
        label={`${taskCount} ${taskCount === 1 ? 'Task' : 'Tasks'}`}
        size="small"
        sx={{
          bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
          color: colors.textSecondary,
          fontSize: '0.7rem',
          height: 20,
          fontWeight: 500,
        }}
      />

      {group.projectName && (
        <Typography
          sx={{
            color: colors.textMuted,
            fontSize: '0.75rem',
            ml: 1,
          }}
        >
          {group.projectName}
        </Typography>
      )}
    </Box>
  );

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

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          mb: 3,
          flexWrap: 'wrap',
        }}
      >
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

        <Button
          startIcon={<PersonIcon sx={{ fontSize: 18 }} />}
          sx={{ color: colors.textSecondary, textTransform: 'none', fontSize: '0.875rem' }}
        >
          Person
        </Button>

        <Button
          startIcon={<FilterIcon sx={{ fontSize: 18 }} />}
          endIcon={<ArrowDownIcon sx={{ fontSize: 16 }} />}
          sx={{ color: colors.textSecondary, textTransform: 'none', fontSize: '0.875rem' }}
        >
          Filter
        </Button>

        <Button
          startIcon={<SortIcon sx={{ fontSize: 18 }} />}
          sx={{ color: colors.textSecondary, textTransform: 'none', fontSize: '0.875rem' }}
        >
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
        {groupedData.map((group) => (
          <Box key={group.id}>
            {renderGroupHeader(
              group,
              groupingMode === 'project'
                ? group.workPackageGroups?.reduce((sum, g) => sum + g.tasks.length, 0) || 0
                : group.tasks.length
            )}

            <Collapse in={group.isExpanded}>
              {renderColumnHeader()}

              {groupingMode === 'project' && group.workPackageGroups ? (
                group.workPackageGroups.map((subGroup) => (
                  <Box key={subGroup.id}>
                    <Box
                      onClick={() => toggleSubGroup(subGroup.id)}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        p: 1,
                        pl: 4,
                        bgcolor: colors.rowBg,
                        borderLeft: `3px solid ${group.color}`,
                        cursor: 'pointer',
                        transition: 'background-color 0.15s',
                        '&:hover': { bgcolor: colors.rowHover },
                      }}
                    >
                      <IconButton size="small" sx={{ color: colors.textMuted, p: 0.25 }}>
                        {subGroup.isExpanded ? (
                          <ExpandMoreIcon sx={{ fontSize: 18 }} />
                        ) : (
                          <ChevronRightIcon sx={{ fontSize: 18 }} />
                        )}
                      </IconButton>
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: '2px',
                          bgcolor: subGroup.color,
                        }}
                      />
                      <Typography sx={{ color: colors.text, fontSize: '0.85rem', fontWeight: 500 }}>
                        {subGroup.name}
                      </Typography>
                      <Chip
                        label={subGroup.tasks.length}
                        size="small"
                        sx={{
                          bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                          color: colors.textSecondary,
                          fontSize: '0.7rem',
                          height: 18,
                          minWidth: 24,
                        }}
                      />
                    </Box>

                    <Collapse in={subGroup.isExpanded}>
                      {subGroup.tasks.map((task) => renderTaskRow(task, group.color, true))}
                      {renderAddTaskRow(group.color, true)}
                    </Collapse>
                  </Box>
                ))
              ) : (
                <>
                  {group.tasks.map((task) => renderTaskRow(task, group.color))}
                  {renderAddTaskRow(group.color)}
                </>
              )}
            </Collapse>
          </Box>
        ))}
      </Box>

      {groupedData.length === 0 && (
        <Box
          sx={{
            textAlign: 'center',
            py: 8,
            color: colors.textSecondary,
          }}
        >
          <Typography variant="h6">No tasks found</Typography>
          <Typography variant="body2">
            {searchQuery ? 'Try adjusting your search' : 'Create your first task to get started'}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default MainTableView;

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
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  Sort as SortIcon,
  ExpandMore as ExpandMoreIcon,
  ChevronRight as ChevronRightIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  Chat as ChatIcon,
  MoreHoriz as MoreHorizIcon,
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

const GROUP_COLORS = [
  '#00c875',
  '#fdab3d',
  '#e2445c',
  '#0086c0',
  '#9d50dd',
  '#ff158a',
  '#037f4c',
  '#579bfc',
];

interface GroupedData {
  group: WorkPackageGroup;
  tasks: WorkPackage[];
  isExpanded: boolean;
}

interface MainTableViewProps {
  viewType?: 'all_open' | 'my_tasks' | 'assigned_to_me';
}

export const MainTableView: React.FC<MainTableViewProps> = ({ viewType = 'all_open' }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [workPackageGroups, setWorkPackageGroups] = useState<WorkPackageGroup[]>([]);
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');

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

      const initialExpanded = new Set<string>();
      (groupsRes.data || []).forEach((g: WorkPackageGroup) => {
        initialExpanded.add(g.uuid);
      });
      setExpandedGroups(initialExpanded);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const groupedData = useMemo(() => {
    const groups: GroupedData[] = [];

    workPackageGroups.forEach((group, index) => {
      const groupTasks = workPackages.filter(
        (wp) => wp.work_package_group_uuid === group.uuid
      );

      if (searchQuery) {
        const filteredTasks = groupTasks.filter(
          (task) =>
            task.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
            task.assigned_to_name?.toLowerCase().includes(searchQuery.toLowerCase())
        );
        if (filteredTasks.length > 0) {
          groups.push({
            group,
            tasks: filteredTasks,
            isExpanded: expandedGroups.has(group.uuid),
          });
        }
      } else {
        groups.push({
          group,
          tasks: groupTasks,
          isExpanded: expandedGroups.has(group.uuid),
        });
      }
    });

    const ungroupedTasks = workPackages.filter(
      (wp) => !wp.work_package_group_uuid
    );

    if (ungroupedTasks.length > 0) {
      const filteredUngrouped = searchQuery
        ? ungroupedTasks.filter(
            (task) =>
              task.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
              task.assigned_to_name?.toLowerCase().includes(searchQuery.toLowerCase())
          )
        : ungroupedTasks;

      if (filteredUngrouped.length > 0) {
        groups.push({
          group: {
            uuid: 'ungrouped',
            name: 'Ungrouped Tasks',
            project_uuid: '',
            project_name: '',
            color: '#757575',
            position: 999,
            task_count: filteredUngrouped.length,
            created_at: '',
            updated_at: '',
          } as WorkPackageGroup,
          tasks: filteredUngrouped,
          isExpanded: expandedGroups.has('ungrouped'),
        });
      }
    }

    return groups;
  }, [workPackageGroups, workPackages, expandedGroups, searchQuery]);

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

  const getStatusColor = (status: string) => {
    const statusColors: Record<string, string> = {
      new: '#c4c4c4',
      open: '#0086c0',
      in_progress: '#fdab3d',
      working_on_it: '#fdab3d',
      done: '#00c875',
      closed: '#00c875',
      not_started: '#c4c4c4',
      stuck: '#e2445c',
    };
    return statusColors[status?.toLowerCase()] || '#c4c4c4';
  };

  const getPriorityColor = (priority: string | number | undefined) => {
    if (!priority) return '#c4c4c4';
    const p = typeof priority === 'string' ? priority.toLowerCase() : priority;
    const priorityColors: Record<string, string> = {
      low: '#579bfc',
      medium: '#fdab3d',
      high: '#e2445c',
      critical: '#333333',
      1: '#579bfc',
      2: '#fdab3d',
      3: '#e2445c',
    };
    return priorityColors[p] || '#c4c4c4';
  };

  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, bgcolor: '#1a1d21', minHeight: '100vh' }}>
      <CustomBreadcrumbs
        heading="Main Table"
        links={[
          { name: 'Dashboard', href: main_app_routes.root },
          { name: 'OpenProjects', href: main_app_routes.app.openProjects.projects.root },
          { name: 'Main Table' },
        ]}
        sx={{
          mb: 3,
          '& .MuiBreadcrumbs-root': { color: '#9699a6' },
          '& .MuiTypography-h4': { color: '#ffffff' },
        }}
      />

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          mb: 3,
          flexWrap: 'wrap',
        }}
      >
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          sx={{
            bgcolor: '#0073ea',
            '&:hover': { bgcolor: '#0060b9' },
            textTransform: 'none',
            fontWeight: 600,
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
                <SearchIcon sx={{ color: '#9699a6' }} />
              </InputAdornment>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              bgcolor: '#30323e',
              color: '#ffffff',
              '& fieldset': { borderColor: '#404348' },
              '&:hover fieldset': { borderColor: '#0073ea' },
            },
            '& input::placeholder': { color: '#9699a6' },
          }}
        />

        <Button
          startIcon={<FilterIcon />}
          sx={{ color: '#9699a6', textTransform: 'none' }}
        >
          Filter
        </Button>

        <Button
          startIcon={<SortIcon />}
          sx={{ color: '#9699a6', textTransform: 'none' }}
        >
          Sort
        </Button>
      </Box>

      <Box sx={{ bgcolor: '#30323e', borderRadius: 2, overflow: 'hidden' }}>
        {groupedData.map((groupData, groupIndex) => (
          <Box key={groupData.group.uuid} sx={{ mb: 0 }}>
            <Box
              onClick={() => toggleGroup(groupData.group.uuid)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                p: 1.5,
                bgcolor: '#262931',
                cursor: 'pointer',
                borderLeft: `4px solid ${GROUP_COLORS[groupIndex % GROUP_COLORS.length]}`,
                '&:hover': { bgcolor: '#2d3038' },
              }}
            >
              <IconButton size="small" sx={{ color: '#9699a6' }}>
                {groupData.isExpanded ? <ExpandMoreIcon /> : <ChevronRightIcon />}
              </IconButton>

              <Typography
                sx={{
                  color: GROUP_COLORS[groupIndex % GROUP_COLORS.length],
                  fontWeight: 600,
                  fontSize: '0.95rem',
                }}
              >
                {groupData.group.name}
              </Typography>

              <Chip
                label={`${groupData.tasks.length} Tasks`}
                size="small"
                sx={{
                  bgcolor: 'rgba(255,255,255,0.1)',
                  color: '#9699a6',
                  fontSize: '0.75rem',
                  height: 22,
                }}
              />
            </Box>

            <Collapse in={groupData.isExpanded}>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '40px 40px 1fr 120px 120px 100px 100px 120px 100px 40px',
                  alignItems: 'center',
                  bgcolor: '#1a1d21',
                  borderBottom: '1px solid #404348',
                  py: 1,
                  px: 1,
                }}
              >
                <Box />
                <Box />
                <Typography sx={{ color: '#9699a6', fontSize: '0.75rem', fontWeight: 600 }}>
                  Task
                </Typography>
                <Typography sx={{ color: '#9699a6', fontSize: '0.75rem', fontWeight: 600 }}>
                  Owner
                </Typography>
                <Typography sx={{ color: '#9699a6', fontSize: '0.75rem', fontWeight: 600 }}>
                  Collaborators
                </Typography>
                <Typography sx={{ color: '#9699a6', fontSize: '0.75rem', fontWeight: 600 }}>
                  Status
                </Typography>
                <Typography sx={{ color: '#9699a6', fontSize: '0.75rem', fontWeight: 600 }}>
                  Duration
                </Typography>
                <Typography sx={{ color: '#9699a6', fontSize: '0.75rem', fontWeight: 600 }}>
                  Timeline
                </Typography>
                <Typography sx={{ color: '#9699a6', fontSize: '0.75rem', fontWeight: 600 }}>
                  Priority
                </Typography>
                <Box />
              </Box>

              {groupData.tasks.map((task) => (
                <Box
                  key={task.uuid}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '40px 40px 1fr 120px 120px 100px 100px 120px 100px 40px',
                    alignItems: 'center',
                    bgcolor: '#262931',
                    borderBottom: '1px solid #30323e',
                    py: 1,
                    px: 1,
                    '&:hover': { bgcolor: '#2d3038' },
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                    <input type="checkbox" style={{ accentColor: '#0073ea' }} />
                  </Box>

                  <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                    <IconButton size="small" sx={{ color: '#9699a6', p: 0.5 }}>
                      <StarBorderIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography
                      sx={{
                        color: '#ffffff',
                        fontSize: '0.875rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {task.subject}
                    </Typography>
                    <IconButton size="small" sx={{ color: '#9699a6', p: 0.25 }}>
                      <ChatIcon sx={{ fontSize: 14 }} />
                    </IconButton>
                  </Box>

                  <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                    {task.assigned_to_name ? (
                      <Tooltip title={task.assigned_to_name}>
                        <Avatar
                          src={getEmployeePhoto(task.assigned_to_photo || task.assigned_to_name)}
                          sx={{
                            width: 28,
                            height: 28,
                            fontSize: '0.75rem',
                            bgcolor: stringToColor(task.assigned_to_name),
                          }}
                        >
                          {task.assigned_to_name.charAt(0)}
                        </Avatar>
                      </Tooltip>
                    ) : (
                      <Avatar sx={{ width: 28, height: 28, bgcolor: '#404348' }}>?</Avatar>
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                    <Avatar sx={{ width: 28, height: 28, bgcolor: '#404348', fontSize: '0.75rem' }}>
                      +
                    </Avatar>
                  </Box>

                  <Box
                    sx={{
                      bgcolor: getStatusColor(task.status_name || ''),
                      color: '#ffffff',
                      textAlign: 'center',
                      py: 0.5,
                      borderRadius: 0.5,
                      fontSize: '0.75rem',
                      fontWeight: 500,
                    }}
                  >
                    {task.status_name || 'New'}
                  </Box>

                  <Typography
                    sx={{
                      color: '#9699a6',
                      fontSize: '0.8rem',
                      textAlign: 'center',
                    }}
                  >
                    {task.estimated_time ? `${task.estimated_time}h` : '-'}
                  </Typography>

                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 0.5,
                    }}
                  >
                    <Typography sx={{ color: '#9699a6', fontSize: '0.75rem' }}>
                      {formatDate(task.start_date)} - {formatDate(task.due_date)}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      bgcolor: getPriorityColor(task.priority_name),
                      color: '#ffffff',
                      textAlign: 'center',
                      py: 0.5,
                      borderRadius: 0.5,
                      fontSize: '0.75rem',
                      fontWeight: 500,
                    }}
                  >
                    {task.priority_name || 'Normal'}
                  </Box>

                  <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                    <IconButton size="small" sx={{ color: '#9699a6' }}>
                      <MoreHorizIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Box>
                </Box>
              ))}

              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  p: 1.5,
                  bgcolor: '#262931',
                  cursor: 'pointer',
                  '&:hover': { bgcolor: '#2d3038' },
                }}
              >
                <AddIcon sx={{ color: '#9699a6', fontSize: 18, ml: 5 }} />
                <Typography sx={{ color: '#9699a6', fontSize: '0.875rem' }}>
                  + Add task
                </Typography>
              </Box>
            </Collapse>
          </Box>
        ))}
      </Box>

      {groupedData.length === 0 && (
        <Box
          sx={{
            textAlign: 'center',
            py: 8,
            color: '#9699a6',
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

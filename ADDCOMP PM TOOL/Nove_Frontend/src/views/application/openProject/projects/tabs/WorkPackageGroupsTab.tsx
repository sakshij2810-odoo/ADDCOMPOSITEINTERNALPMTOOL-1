import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  LinearProgress,
  Typography,
  Stack,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Assignment as TaskIcon,
} from '@mui/icons-material';
import { openProjectService, Project, WorkPackageGroup } from 'src/services/openProjectService';
import { WorkPackageGroupDialog } from '../../work-package-groups/WorkPackageGroupDialog';
import { useNavigate } from 'react-router-dom';
import { formatDate } from 'src/helpers';

interface WorkPackageGroupsTabProps {
  project?: Project;
}

const STATUS_COLORS: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'success'> = {
  open: 'primary',
  in_progress: 'warning',
  completed: 'success',
  on_hold: 'secondary',
  cancelled: 'error',
};

export const WorkPackageGroupsTab: React.FC<WorkPackageGroupsTabProps> = ({ project }) => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<WorkPackageGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<WorkPackageGroup | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (project?.project_uuid) {
      fetchGroups();
    }
  }, [project?.project_uuid]);

  const fetchGroups = async () => {
    if (!project?.project_uuid) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await openProjectService.getWorkPackageGroups({ project_uuid: project.project_uuid });
      if (response.success) {
        setGroups(response.data || []);
      } else {
        setError('Failed to fetch work package groups');
      }
    } catch (err: any) {
      console.error('Error fetching work package groups:', err);
      setError(err.response?.data?.message || 'Failed to fetch work package groups');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedGroup(null);
    setDialogOpen(true);
  };

  const handleEdit = (group: WorkPackageGroup) => {
    setSelectedGroup(group);
    setDialogOpen(true);
  };

  const handleDelete = async (group: WorkPackageGroup) => {
    if (!window.confirm(`Are you sure you want to delete "${group.name}"? Tasks in this group will be unassigned.`)) {
      return;
    }

    try {
      await openProjectService.deleteWorkPackageGroup(group.group_uuid);
      fetchGroups();
    } catch (err: any) {
      console.error('Error deleting work package group:', err);
      setError(err.response?.data?.message || 'Failed to delete work package group');
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedGroup(null);
  };

  const handleDialogSuccess = () => {
    handleDialogClose();
    fetchGroups();
  };

  const toggleExpand = (groupId: number) => {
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

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">Work Package Groups</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreate}>
          New Group
        </Button>
      </Box>

      {error && (
        <Box sx={{ mb: 2, p: 2, bgcolor: 'error.lighter', borderRadius: 1 }}>
          <Typography color="error">{error}</Typography>
        </Box>
      )}

      {groups.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            No work package groups found for this project.
          </Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={handleCreate}>
            Create First Group
          </Button>
        </Card>
      ) : (
        <Stack spacing={2}>
          {groups.map((group) => (
            <Card key={group.id} sx={{ overflow: 'hidden' }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  p: 2,
                  borderLeft: 4,
                  borderColor: group.color || 'primary.main',
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
                onClick={() => toggleExpand(group.id)}
              >
                <IconButton size="small" sx={{ mr: 1 }}>
                  {expandedGroups.has(group.id) ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                </IconButton>

                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                    <Typography variant="subtitle1" fontWeight={600}>
                      {group.name}
                    </Typography>
                    <Chip
                      label={group.status}
                      size="small"
                      color={STATUS_COLORS[group.status] || 'default'}
                    />
                    {group.task_count !== undefined && (
                      <Chip
                        icon={<TaskIcon sx={{ fontSize: 16 }} />}
                        label={`${group.task_count} tasks`}
                        size="small"
                        variant="outlined"
                      />
                    )}
                  </Box>
                  {group.description && (
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {group.description}
                    </Typography>
                  )}
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mr: 2 }}>
                  {group.start_date && (
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography variant="caption" color="text.secondary">
                        Start
                      </Typography>
                      <Typography variant="body2">{formatDate(group.start_date)}</Typography>
                    </Box>
                  )}
                  {group.due_date && (
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography variant="caption" color="text.secondary">
                        Due
                      </Typography>
                      <Typography variant="body2">{formatDate(group.due_date)}</Typography>
                    </Box>
                  )}
                  {group.progress !== undefined && (
                    <Box sx={{ textAlign: 'center', minWidth: 60 }}>
                      <Typography variant="caption" color="text.secondary">
                        Progress
                      </Typography>
                      <Typography variant="body2">{group.progress}%</Typography>
                    </Box>
                  )}
                </Box>

                <Box sx={{ display: 'flex', gap: 0.5 }} onClick={(e) => e.stopPropagation()}>
                  <Tooltip title="Edit">
                    <IconButton size="small" onClick={() => handleEdit(group)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton size="small" color="error" onClick={() => handleDelete(group)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>

              {expandedGroups.has(group.id) && (
                <Box sx={{ p: 2, bgcolor: 'background.default', borderTop: 1, borderColor: 'divider' }}>
                  {group.tasks && group.tasks.length > 0 ? (
                    <Stack spacing={1}>
                      {group.tasks.map((task: any) => (
                        <Box
                          key={task.id}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            p: 1.5,
                            bgcolor: 'background.paper',
                            borderRadius: 1,
                            cursor: 'pointer',
                            '&:hover': { bgcolor: 'action.hover' },
                          }}
                          onClick={() => navigate(`/openProjects/${project?.project_uuid}/work-packages/${task.wp_uuid}`)}
                        >
                          <TaskIcon sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} />
                          <Typography variant="body2" sx={{ flex: 1 }}>
                            {task.subject}
                          </Typography>
                          {task.status_name && (
                            <Chip
                              label={task.status_name}
                              size="small"
                              sx={{ bgcolor: task.status_color, color: 'white' }}
                            />
                          )}
                        </Box>
                      ))}
                    </Stack>
                  ) : (
                    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                      No tasks in this work package yet.
                    </Typography>
                  )}
                </Box>
              )}
            </Card>
          ))}
        </Stack>
      )}

      <WorkPackageGroupDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        onSuccess={handleDialogSuccess}
        projectUuid={project?.project_uuid}
        group={selectedGroup}
      />
    </Box>
  );
};

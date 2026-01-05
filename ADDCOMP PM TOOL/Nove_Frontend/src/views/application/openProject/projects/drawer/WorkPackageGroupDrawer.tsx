import React from 'react';
import {
  Drawer,
  Box,
  Stack,
  Typography,
  Chip,
  IconButton,
  Tooltip,
  Divider,
  LinearProgress,
} from '@mui/material';
import {
  Close as CloseIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  FolderOpen as GroupIcon,
} from '@mui/icons-material';
import type { WorkPackageGroup } from 'src/services/openProjectService';
import { formatDate } from 'src/helpers';

interface WorkPackageGroupDrawerProps {
  open: boolean;
  onClose: () => void;
  group: WorkPackageGroup | null;
  onEdit?: () => void;
  onDelete?: () => void;
}

const STATUS_COLORS: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'success'> = {
  open: 'primary',
  in_progress: 'warning',
  completed: 'success',
  on_hold: 'secondary',
  cancelled: 'error',
  on_track: 'success',
};

const STATUS_LABELS: Record<string, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  completed: 'Completed',
  on_hold: 'On Hold',
  cancelled: 'Cancelled',
  on_track: 'On Track',
};

export const WorkPackageGroupDrawer: React.FC<WorkPackageGroupDrawerProps> = ({
  open,
  onClose,
  group,
  onEdit,
  onDelete,
}) => {
  if (!group) return null;

  const progress = group.progress || 0;
  const taskCount = group.task_count || 0;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        '& .MuiDrawer-paper': {
          width: '50%',
          maxWidth: '700px',
          minWidth: '400px',
        },
      }}
    >
      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box
          sx={{
            p: 2,
            borderBottom: 1,
            borderColor: 'divider',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
            <GroupIcon color="primary" />
            <Typography variant="h6">{group.name}</Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            {onEdit && (
              <Tooltip title="Edit">
                <IconButton onClick={onEdit} size="small">
                  <EditIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            {onDelete && (
              <Tooltip title="Delete">
                <IconButton onClick={onDelete} size="small" color="error">
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            <Tooltip title="Close">
              <IconButton onClick={onClose} size="small">
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Box>

        <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
          <Stack spacing={3}>
            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Status
              </Typography>
              <Chip
                label={STATUS_LABELS[group.status] || group.status}
                color={STATUS_COLORS[group.status] || 'default'}
                size="small"
              />
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Progress
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <LinearProgress
                  variant="determinate"
                  value={progress}
                  sx={{ flex: 1, height: 8, borderRadius: 4 }}
                />
                <Typography variant="body2" color="text.secondary">
                  {progress}%
                </Typography>
              </Box>
            </Box>

            <Divider />

            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Tasks
              </Typography>
              <Typography variant="body1">{taskCount} task(s)</Typography>
            </Box>

            {group.description && (
              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Description
                </Typography>
                <Typography variant="body1">{group.description}</Typography>
              </Box>
            )}

            <Divider />

            <Stack direction="row" spacing={4}>
              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Start Date
                </Typography>
                <Typography variant="body1">
                  {group.start_date ? formatDate(group.start_date) : '-'}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Due Date
                </Typography>
                <Typography variant="body1">
                  {group.due_date ? formatDate(group.due_date) : '-'}
                </Typography>
              </Box>
            </Stack>

            {group.project_name && (
              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Project
                </Typography>
                <Typography variant="body1">{group.project_name}</Typography>
              </Box>
            )}
          </Stack>
        </Box>
      </Box>
    </Drawer>
  );
};

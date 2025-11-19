import React from 'react';
import {
  Box,
  Card,
  Typography,
  Stack,
  Chip,
  alpha,
} from '@mui/material';
import {
  Timeline as GanttIcon,
  Info as InfoIcon,
} from '@mui/icons-material';

interface GanttTabProps {
  project: any;
}

export const GanttTab: React.FC<GanttTabProps> = ({ project }) => {
  if (!project) {
    return null;
  }

  return (
    <Box sx={{ p: 3 }}>
      <Card sx={{ p: 4 }}>
        <Stack spacing={3} alignItems="center" sx={{ textAlign: 'center', maxWidth: 600, mx: 'auto' }}>
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              bgcolor: (theme) => alpha(theme.palette.success.main, 0.1),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <GanttIcon sx={{ fontSize: 40, color: 'success.main' }} />
          </Box>

          <Typography variant="h5" fontWeight={600}>
            Gantt Chart
          </Typography>

          <Chip
            label="Phase 2 - Coming Soon"
            color="info"
            size="small"
            icon={<InfoIcon />}
          />

          <Typography variant="body1" color="text.secondary">
            The Gantt chart provides a visual timeline of your project's work packages, showing dependencies, milestones, and progress over time.
          </Typography>

          <Box
            sx={{
              p: 3,
              bgcolor: (theme) => alpha(theme.palette.grey[500], 0.04),
              borderRadius: 2,
              width: '100%',
            }}
          >
            <Typography variant="subtitle2" gutterBottom>
              Project: <strong>{project?.name || 'Unknown'}</strong>
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Timeline: {project?.start_date && project?.due_date ? (
                <>
                  {new Date(project.start_date).toLocaleDateString()} - {new Date(project.due_date).toLocaleDateString()}
                </>
              ) : (
                'Not configured'
              )}
            </Typography>
          </Box>

          <Typography variant="body2" color="text.secondary">
            This feature will be available in Phase 2 with interactive timeline editing, drag-and-drop scheduling, dependency management, and critical path analysis.
          </Typography>
        </Stack>
      </Card>
    </Box>
  );
};

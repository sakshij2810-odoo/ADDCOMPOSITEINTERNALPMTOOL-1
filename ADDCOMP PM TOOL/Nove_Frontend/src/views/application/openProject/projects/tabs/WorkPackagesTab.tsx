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
  Assignment as WorkPackageIcon,
  Info as InfoIcon,
} from '@mui/icons-material';

interface WorkPackagesTabProps {
  project: any;
}

export const WorkPackagesTab: React.FC<WorkPackagesTabProps> = ({ project }) => {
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
              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <WorkPackageIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          </Box>

          <Typography variant="h5" fontWeight={600}>
            Work Packages
          </Typography>

          <Chip
            label="Phase 2 - Coming Soon"
            color="info"
            size="small"
            icon={<InfoIcon />}
          />

          <Typography variant="body1" color="text.secondary">
            Work packages are the core units of work in OpenProject. They represent tasks, features, bugs, or any type of work item that needs to be tracked and completed.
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
              Project: <strong>{project.name}</strong>
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Work packages for this project: <strong>0</strong>
            </Typography>
          </Box>

          <Typography variant="body2" color="text.secondary">
            This feature will be available in Phase 2 of the OpenProject module implementation.
            Work packages will support custom types, statuses, priorities, assignments, time tracking, and more.
          </Typography>
        </Stack>
      </Card>
    </Box>
  );
};

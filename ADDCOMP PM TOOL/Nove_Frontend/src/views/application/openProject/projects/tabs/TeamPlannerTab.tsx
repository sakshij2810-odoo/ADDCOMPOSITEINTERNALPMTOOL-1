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
  Groups as TeamIcon,
  Info as InfoIcon,
} from '@mui/icons-material';

interface TeamPlannerTabProps {
  project: any;
}

export const TeamPlannerTab: React.FC<TeamPlannerTabProps> = ({ project }) => {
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
              bgcolor: (theme) => alpha(theme.palette.secondary.main, 0.1),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TeamIcon sx={{ fontSize: 40, color: 'secondary.main' }} />
          </Box>

          <Typography variant="h5" fontWeight={600}>
            Team Planner
          </Typography>

          <Chip
            label="Phase 2 - Coming Soon"
            color="info"
            size="small"
            icon={<InfoIcon />}
          />

          <Typography variant="body1" color="text.secondary">
            The team planner helps you manage team capacity, assignments, and workload distribution across your project members.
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
              Team members: <strong>0</strong>
            </Typography>
          </Box>

          <Typography variant="body2" color="text.secondary">
            This feature will be available in Phase 2 with resource allocation, capacity planning, workload visualization, and team availability tracking.
          </Typography>
        </Stack>
      </Card>
    </Box>
  );
};

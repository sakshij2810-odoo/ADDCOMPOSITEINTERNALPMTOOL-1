import React from 'react';
import {
  Box,
  Card,
  Typography,
  Container,
  Stack,
  Alert
} from '@mui/material';
import { Group as TeamIcon } from '@mui/icons-material';

export const TeamPlannerView: React.FC = () => {
  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <TeamIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Team Planner
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Plan and visualize team capacity and assignments
            </Typography>
          </Box>
        </Box>

        <Alert severity="info">
          <Typography variant="body2">
            <strong>Phase 4 - Coming Soon</strong>
            <br />
            This module will allow you to:
          </Typography>
          <ul style={{ marginTop: 8, marginBottom: 0 }}>
            <li>View team member availability</li>
            <li>Assign work packages to team members</li>
            <li>Visualize workload distribution</li>
            <li>Identify resource conflicts</li>
            <li>Plan sprints and iterations</li>
          </ul>
        </Alert>

        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            Team Planner Module
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This feature will be available in a future phase
          </Typography>
        </Card>
      </Stack>
    </Container>
  );
};

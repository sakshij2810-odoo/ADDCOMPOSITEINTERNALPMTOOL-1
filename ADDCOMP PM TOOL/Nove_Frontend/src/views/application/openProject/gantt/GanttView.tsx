import React from 'react';
import {
  Box,
  Card,
  Typography,
  Container,
  Stack,
  Alert
} from '@mui/material';
import { Timeline as GanttIcon } from '@mui/icons-material';

export const GanttView: React.FC = () => {
  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <GanttIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Gantt Charts
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Visualize project timelines and dependencies
            </Typography>
          </Box>
        </Box>

        <Alert severity="info">
          <Typography variant="body2">
            <strong>Phase 3 - Coming Soon</strong>
            <br />
            This module will allow you to:
          </Typography>
          <ul style={{ marginTop: 8, marginBottom: 0 }}>
            <li>View project timelines in Gantt chart format</li>
            <li>Visualize task dependencies</li>
            <li>Drag and drop to reschedule tasks</li>
            <li>Identify critical path</li>
            <li>Export timeline views</li>
          </ul>
        </Alert>

        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            Gantt Charts Module
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This feature will be available after Work Packages module is complete
          </Typography>
        </Card>
      </Stack>
    </Container>
  );
};

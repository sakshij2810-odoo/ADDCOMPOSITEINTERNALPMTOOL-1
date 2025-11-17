import React from 'react';
import {
  Box,
  Card,
  Typography,
  Container,
  Stack,
  Alert
} from '@mui/material';
import { Assignment as WorkPackagesIcon } from '@mui/icons-material';

export const WorkPackagesView: React.FC = () => {
  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <WorkPackagesIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Work Packages
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Tasks, bugs, features, and milestones
            </Typography>
          </Box>
        </Box>

        <Alert severity="info">
          <Typography variant="body2">
            <strong>Phase 2 - In Development Queue</strong>
            <br />
            This module will allow you to:
          </Typography>
          <ul style={{ marginTop: 8, marginBottom: 0 }}>
            <li>Create and manage tasks, bugs, and features</li>
            <li>Assign work packages to team members</li>
            <li>Track status, priority, and progress</li>
            <li>Link related work packages</li>
            <li>Add attachments and comments</li>
            <li>Set due dates and estimates</li>
          </ul>
        </Alert>

        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            Work Packages Module
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Estimated to be available in Phase 2 (5 weeks)
          </Typography>
        </Card>
      </Stack>
    </Container>
  );
};

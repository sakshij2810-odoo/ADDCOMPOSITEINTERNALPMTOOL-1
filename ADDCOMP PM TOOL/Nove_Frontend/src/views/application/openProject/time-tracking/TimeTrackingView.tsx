import React from 'react';
import {
  Box,
  Card,
  Typography,
  Container,
  Stack,
  Alert
} from '@mui/material';
import { AccessTime as TimeIcon } from '@mui/icons-material';

export const TimeTrackingView: React.FC = () => {
  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <TimeIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              My Time Tracking
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track time spent on work packages and projects
            </Typography>
          </Box>
        </Box>

        <Alert severity="info">
          <Typography variant="body2">
            <strong>Phase 2 - Coming Soon</strong>
            <br />
            This module will allow you to:
          </Typography>
          <ul style={{ marginTop: 8, marginBottom: 0 }}>
            <li>Log time entries for work packages</li>
            <li>View and edit your time logs</li>
            <li>Generate time reports</li>
            <li>Track billable vs non-billable hours</li>
          </ul>
        </Alert>

        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            Time Tracking Module
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This feature will be available after Phase 2 (Work Packages) is complete
          </Typography>
        </Card>
      </Stack>
    </Container>
  );
};

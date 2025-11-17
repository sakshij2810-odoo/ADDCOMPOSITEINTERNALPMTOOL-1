import React from 'react';
import {
  Box,
  Card,
  Typography,
  Container,
  Stack,
  Alert
} from '@mui/material';
import { Event as MeetingsIcon } from '@mui/icons-material';

export const MeetingsView: React.FC = () => {
  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <MeetingsIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Meetings
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Schedule and manage project meetings
            </Typography>
          </Box>
        </Box>

        <Alert severity="info">
          <Typography variant="body2">
            <strong>Phase 6 - Coming Soon</strong>
            <br />
            This module will allow you to:
          </Typography>
          <ul style={{ marginTop: 8, marginBottom: 0 }}>
            <li>Schedule project meetings</li>
            <li>Create meeting agendas</li>
            <li>Take meeting notes and minutes</li>
            <li>Track action items from meetings</li>
            <li>Integration with Google Calendar and Meet</li>
          </ul>
        </Alert>

        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            Meetings Module
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This feature will be available in a future phase
          </Typography>
        </Card>
      </Stack>
    </Container>
  );
};

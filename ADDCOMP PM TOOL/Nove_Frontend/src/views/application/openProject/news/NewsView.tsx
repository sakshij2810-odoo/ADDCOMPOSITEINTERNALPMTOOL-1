import React from 'react';
import {
  Box,
  Card,
  Typography,
  Container,
  Stack,
  Alert
} from '@mui/material';
import { Article as NewsIcon } from '@mui/icons-material';

export const NewsView: React.FC = () => {
  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <NewsIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              News
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Project announcements and updates
            </Typography>
          </Box>
        </Box>

        <Alert severity="info">
          <Typography variant="body2">
            <strong>Phase 7 - Coming Soon</strong>
            <br />
            This module will allow you to:
          </Typography>
          <ul style={{ marginTop: 8, marginBottom: 0 }}>
            <li>Post project announcements</li>
            <li>Share updates with team members</li>
            <li>Comment on news items</li>
            <li>Subscribe to project news</li>
            <li>Archive important announcements</li>
          </ul>
        </Alert>

        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            News Module
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This feature will be available in a future phase
          </Typography>
        </Card>
      </Stack>
    </Container>
  );
};

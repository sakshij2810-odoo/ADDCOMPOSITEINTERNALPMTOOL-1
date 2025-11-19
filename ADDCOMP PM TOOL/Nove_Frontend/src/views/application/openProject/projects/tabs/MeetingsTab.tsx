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
  EventNote as MeetingIcon,
  Info as InfoIcon,
} from '@mui/icons-material';

interface MeetingsTabProps {
  project: any;
}

export const MeetingsTab: React.FC<MeetingsTabProps> = ({ project }) => {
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
              bgcolor: (theme) => alpha(theme.palette.info.main, 0.1),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MeetingIcon sx={{ fontSize: 40, color: 'info.main' }} />
          </Box>

          <Typography variant="h5" fontWeight={600}>
            Meetings
          </Typography>

          <Chip
            label="Phase 2 - Coming Soon"
            color="info"
            size="small"
            icon={<InfoIcon />}
          />

          <Typography variant="body1" color="text.secondary">
            Track and manage project meetings with agendas, participants, notes, and action items integrated with Google Calendar and Meet.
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
              Upcoming meetings: <strong>0</strong>
            </Typography>
          </Box>

          <Typography variant="body2" color="text.secondary">
            This feature will be available in Phase 2 with Google Calendar integration, meeting templates, automated scheduling, and action item tracking.
          </Typography>
        </Stack>
      </Card>
    </Box>
  );
};

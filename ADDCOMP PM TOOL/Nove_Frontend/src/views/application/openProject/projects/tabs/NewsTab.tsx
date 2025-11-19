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
  Campaign as NewsIcon,
  Info as InfoIcon,
} from '@mui/icons-material';

interface NewsTabProps {
  project: any;
}

export const NewsTab: React.FC<NewsTabProps> = ({ project }) => {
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
              bgcolor: (theme) => alpha(theme.palette.error.main, 0.1),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <NewsIcon sx={{ fontSize: 40, color: 'error.main' }} />
          </Box>

          <Typography variant="h5" fontWeight={600}>
            News
          </Typography>

          <Chip
            label="Phase 2 - Coming Soon"
            color="info"
            size="small"
            icon={<InfoIcon />}
          />

          <Typography variant="body1" color="text.secondary">
            Share project updates, announcements, and important information with your team through news posts and notifications.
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
              News posts: <strong>0</strong>
            </Typography>
          </Box>

          <Typography variant="body2" color="text.secondary">
            This feature will be available in Phase 2 with rich text editor, comments, attachments, and integration with Google Chat for notifications.
          </Typography>
        </Stack>
      </Card>
    </Box>
  );
};

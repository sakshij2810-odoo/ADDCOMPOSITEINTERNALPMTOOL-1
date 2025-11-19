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
  ViewKanban as BoardIcon,
  Info as InfoIcon,
} from '@mui/icons-material';

interface BoardTabProps {
  project: any;
}

export const BoardTab: React.FC<BoardTabProps> = ({ project }) => {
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
              bgcolor: (theme) => alpha(theme.palette.warning.main, 0.1),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <BoardIcon sx={{ fontSize: 40, color: 'warning.main' }} />
          </Box>

          <Typography variant="h5" fontWeight={600}>
            Board View
          </Typography>

          <Chip
            label="Phase 2 - Coming Soon"
            color="info"
            size="small"
            icon={<InfoIcon />}
          />

          <Typography variant="body1" color="text.secondary">
            The board view provides a Kanban-style interface for managing work packages across customizable columns, perfect for agile workflows.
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
              Status: {project?.status || 'Unknown'}
            </Typography>
          </Box>

          <Typography variant="body2" color="text.secondary">
            This feature will be available in Phase 2 with drag-and-drop cards, customizable swim lanes, WIP limits, and multiple board configurations.
          </Typography>
        </Stack>
      </Card>
    </Box>
  );
};

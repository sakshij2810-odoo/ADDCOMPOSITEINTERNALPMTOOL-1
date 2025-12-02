import React from 'react';
import { Box, Typography, Container, Stack, Alert } from '@mui/material';
import { ViewKanban as BoardsIcon } from '@mui/icons-material';
import { Board } from './Board/Board';

export const BoardsView: React.FC = () => {
  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <BoardsIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Boards
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Kanban-style boards for agile project management
            </Typography>
          </Box>
        </Box>

        <Alert severity="info" sx={{ mb: 2 }}>
          Viewing work packages from all projects. To add new work packages, navigate to a specific project's board view.
        </Alert>

        <Board isGlobalView={true} />
      </Stack>
    </Container>
  );
};

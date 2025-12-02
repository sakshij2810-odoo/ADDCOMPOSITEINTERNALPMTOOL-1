import React from 'react';
import { Box, Card, Typography, Container, Stack, Alert } from '@mui/material';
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

        <Alert severity="info">
          <Typography variant="body2">
            <strong>Phase 5 - Coming Soon</strong>
            <br />
            This module will allow you to:
          </Typography>
          <ul style={{ marginTop: 8, marginBottom: 0 }}>
            <li>Create customizable Kanban boards</li>
            <li>Drag and drop work packages between columns</li>
            <li>Define custom workflows and statuses</li>
            <li>Filter and group cards</li>
            <li>Multiple board views per project</li>
          </ul>
        </Alert>

        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            Boards Module
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This feature will be available in a future phase
          </Typography>
        </Card>
      </Stack>

      <Board />
    </Container>
  );
};

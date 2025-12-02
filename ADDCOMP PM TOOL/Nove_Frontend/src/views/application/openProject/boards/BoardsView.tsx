import React from 'react';
import { Box, Typography, Container, Stack } from '@mui/material';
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

        <Board isGlobalView={true} />
      </Stack>
    </Container>
  );
};

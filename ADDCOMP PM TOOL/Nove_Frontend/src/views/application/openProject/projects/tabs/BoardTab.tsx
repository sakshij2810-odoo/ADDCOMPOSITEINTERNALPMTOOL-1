import React from 'react';
import { Box } from '@mui/material';
import { Board } from '../../boards/Board/Board';

interface BoardTabProps {
  project: any;
}

export const BoardTab: React.FC<BoardTabProps> = ({ project }) => {
  if (!project) {
    return null;
  }

  return (
    <Box sx={{ p: 2 }}>
      <Board projectUuid={project.project_uuid || project.uuid} isGlobalView={false} />
    </Box>
  );
};

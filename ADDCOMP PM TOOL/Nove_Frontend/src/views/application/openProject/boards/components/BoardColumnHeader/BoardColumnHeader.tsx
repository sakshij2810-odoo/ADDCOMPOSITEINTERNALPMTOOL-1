import React from 'react';
import { Box, Typography, IconButton, Chip } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';

export interface BoardColumnHeaderProps {
  title: string;
  color?: string;
  count: number;
  onAddClick?: () => void;
}

export const BoardColumnHeader: React.FC<BoardColumnHeaderProps> = ({
  title,
  color,
  count,
  onAddClick,
}) => {
  return (
    <Box
      className="board-column-header"
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        mb: 1.5,
        pb: 1,
        borderBottom: '2px solid',
        borderColor: color || 'primary.main',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="subtitle1" fontWeight={600} color="text.primary">
          {title}
        </Typography>
        <Chip
          label={count}
          size="small"
          sx={{
            height: 22,
            minWidth: 24,
            fontSize: '0.8rem',
            fontWeight: 600,
            bgcolor: 'grey.200',
            color: 'text.primary',
            '& .MuiChip-label': {
              px: 1,
            },
          }}
        />
      </Box>
      {onAddClick && (
        <IconButton
          size="small"
          onClick={onAddClick}
          sx={{
            bgcolor: 'primary.main',
            color: 'white',
            '&:hover': {
              bgcolor: 'primary.dark',
            },
            width: 24,
            height: 24,
          }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      )}
    </Box>
  );
};

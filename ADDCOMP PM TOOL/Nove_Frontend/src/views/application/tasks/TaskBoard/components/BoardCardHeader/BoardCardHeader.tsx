import { AddCircleOutlineOutlined } from '@mui/icons-material';
import { Box, Chip, Stack, Typography } from '@mui/material';
import React from 'react';
import { ITaskBoardItem } from 'src/redux/child-reducers/taskBoard/taskBoard.types';
import { AddTodoTask } from '../../AddTodoTask/AddTodoTask';
import { useTaskStatuses } from 'src/hooks';

export interface IBoardCardHeader {
  varaint: 'TODO' | 'PROGRESS' | 'HOLD' | 'COMPLETED';
  title: string;
  onAddClick?: (newTask: ITaskBoardItem) => void;
  count: number;
}

const defaultDotColors = {
  TODO: '#2196f3',
  PROGRESS: '#ff9800',
  HOLD: '#9c27b0',
  COMPLETED: '#4caf50',
};

export const BoardCardHeader: React.FC<IBoardCardHeader> = (props) => {
  const { title, varaint, count } = props;
  const { statusMap } = useTaskStatuses();

  const dotColor = statusMap[varaint]?.color || defaultDotColors[varaint] || '#2196f3';

  const [openAdd, setOpenAdd] = React.useState(false);

  const toggleAdd = () => {
    setOpenAdd(!openAdd);
  };

  const handleAdd = (newTask: ITaskBoardItem) => {
    if (props.onAddClick) {
      props.onAddClick(newTask);
      toggleAdd();
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        mb: 1,
      }}
    >
      <Stack direction={'row'} spacing={1} alignItems={'center'}>
        <Box
          sx={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            bgcolor: dotColor,
          }}
        />
        <Typography 
          fontWeight={600} 
          sx={{ 
            fontSize: '0.9rem',
            color: 'text.primary',
          }}
        >
          {title}
        </Typography>
        <Chip
          label={count}
          size="small"
          sx={{
            bgcolor: 'rgba(0, 0, 0, 0.08)',
            color: 'text.primary',
            fontWeight: 700,
            borderRadius: '12px',
            height: '22px',
            minWidth: '22px',
            fontSize: '0.75rem',
          }}
        />
      </Stack>

      {openAdd && <AddTodoTask open={openAdd} onClose={toggleAdd} onAdd={handleAdd} />}
    </Box>
  );
};

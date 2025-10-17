import { AddCircleOutlineOutlined } from '@mui/icons-material';
import { alpha, Box, Chip, Stack, Typography } from '@mui/material';
import React from 'react';
import { ITaskBoardItem } from 'src/redux/child-reducers/taskBoard/taskBoard.types';
import { AddTodoTask } from '../../AddTodoTask/AddTodoTask';

export interface IBoardCardHeader {
  varaint: 'TODO' | 'PROGRESS' | 'HOLD' | 'COMPLETED';
  title: string;
  onAddClick?: (newTask: ITaskBoardItem) => void;
  count: number;
}

const colors = {
  TODO: '#2196f3',
  PROGRESS: '#ff9800',
  HOLD: '#9c27b0',
  COMPLETED: '#4caf50',
};

export const BoardCardHeader: React.FC<IBoardCardHeader> = (props) => {
  const { title, varaint, count } = props;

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
        background: colors[varaint],
        borderRadius: 1,
        padding: 1.5,
        paddingLeft: 2,
        paddingRight: 2,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <Stack direction={'row'} spacing={1} alignItems={'center'}>
        <Box
          sx={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            bgcolor: 'white',
          }}
        />
        <Typography fontWeight={600} color={'#fff'} sx={{ fontSize: '0.95rem' }}>
          {title}
        </Typography>
        <Chip
          label={count}
          size="small"
          sx={{
            textAlign: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.2)',
            color: 'white',
            fontWeight: 700,
            borderRadius: '12px',
            height: '24px',
            minWidth: '24px',
          }}
        />
      </Stack>
      <AddCircleOutlineOutlined
        sx={{ color: '#fff', cursor: 'pointer' }}
        fontSize="small"
        onClick={toggleAdd}
      />

      {openAdd && <AddTodoTask open={openAdd} onClose={toggleAdd} onAdd={handleAdd} />}
    </Box>
  );
};

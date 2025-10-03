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
  TODO: '#fb9678',
  PROGRESS: '#ffc90f',
  HOLD: '#fd4b6c',
  COMPLETED: '#01c293',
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
        padding: 1,
        paddingLeft: 2,
        paddingRight: 2,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <Stack direction={'row'} spacing={1} alignItems={'center'}>
        <Typography fontWeight={600} color={'#fff'}>
          {title}
        </Typography>
        <Chip
          label={count}
          size="small"
          sx={{
            textAlign: 'center',
            backgroundColor: alpha('#000', 0.1),
            color: 'white',
            fontWeight: 800,
            borderRadius: '4px',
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

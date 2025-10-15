import { Comment, DeleteOutlineOutlined, SortOutlined } from '@mui/icons-material';
import { Box, Stack, Theme, Tooltip, Typography } from '@mui/material';
import React from 'react';

import moment from 'moment';
import { TaskStatusRenderer } from 'src/mui-components/ActiveInActiveStatus/ActiveInActiveStatus';
import { useDispatchWrapper } from 'src/hooks';
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import { ITaskBoardItem } from 'src/redux/child-reducers/taskBoard/taskBoard.types';
import { editTaskboardAsync } from 'src/redux/child-reducers/taskBoard/taskBoard.actions';
import { TaskCategoryDetailsDialog } from '../../../TaskCategoryDetails/TaskCategoryDetails';
import { AddTodoTask } from '../../AddTodoTask/AddTodoTask';
import { CommentFieldRightPanel } from 'src/views/application/Comments';

export interface IBoardCard {
  varaint: 'TODO' | 'PROGRESS' | 'HOLD' | 'COMPLETED';
  task: ITaskBoardItem;
  onDeleteClick?: () => void;
  onFileChange?: (file: any, actiontype: 'add' | 'delete') => void;
}

const colors = {
  TODO: '#ecf2ff',
  PROGRESS: '#fef5e4',
  HOLD: '#fcede8',
  COMPLETED: '#e6fffb',
};

export const BoardCard: React.FC<IBoardCard> = (props) => {
  const { task, varaint } = props;
  const [openEdit, setOpenEdit] = React.useState<ITaskBoardItem | null>(null);
  const [openTimeTaken, setOpenTimeTaken] = React.useState<boolean>(
    task.time_taken === null && varaint === 'COMPLETED'
  );
  const [timeTakenValue, setTimeTakenValue] = React.useState<string>('');
  const [openCommentDialog, setOpenCommentDialog] = React.useState<{
    moduleUUID: string;
    contentName: string;
  } | null>(null);
  const [openTaskCategoryDetailsDialog, setOpenTaskCategoryDetailsDialog] = React.useState<
    string | null
  >(null);
  const dispatch = useDispatchWrapper();
  const due_date = taskDue(task.due_date, varaint);

  const handleDelete = () => {
    if (props.onDeleteClick) {
      props.onDeleteClick();
    }
  };

  const handleEdit = (updatedTask: ITaskBoardItem) => {
    dispatch(
      editTaskboardAsync({
        task: updatedTask,
        key: varaint,
      })
    ).then(() => {
      dispatch(
        showMessage({
          displayAs: 'snackbar',
          message: 'Task updated successfully.',
          type: 'success',
        })
      );
      setOpenEdit(null);
    });
  };
  console.log('task', task);
  return (
    <Box
      sx={{
        background: colors[varaint],
        borderRadius: 1,
        padding: 1,
        paddingLeft: 2,
        paddingRight: 2,
        mt: 2,
        minHeight: '100px',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
      }}
      onClick={() => setOpenEdit(task)}
    >
      <Box>
        <Typography
          fontWeight={600}
          component={'a'}
          href="#"
          variant="h6"
          sx={{
            textDecoration: 'none',
            color: '#000',
            ':hover': { color: 'primary.main' },
          }}
        >
          {task.title}
        </Typography>
        <Typography sx={(theme: Theme) => ({ fontSize: '0.8rem', color: '#000' })}>
          {task.description && task.description.length > 50
            ? task.description.slice(0, 50) + '...'
            : task.description}
        </Typography>
      </Box>
      <Box display={'flex'} alignItems={'center'} marginTop={2}>
        <Typography fontWeight={'bold'} sx={{ mr: 1 }}>
          Project Name :
        </Typography>
        <Typography component={'span'} sx={{ fontSize: '0.75rem' }}>
          {task.type_name}
        </Typography>
      </Box>
      <Box display={'flex'} alignItems={'center'} marginTop={2}>
        <Typography fontWeight={'bold'} sx={{ mr: 1 }}>
          Task Category :
        </Typography>
        <Typography component={'span'} sx={{ fontSize: '0.75rem' }}>
          {task.category_name}
        </Typography>
      </Box>
      <Box display={'flex'} alignItems={'center'} marginTop={1}>
        <Typography fontWeight={'bold'} sx={{ mr: 1 }}>
          Project Manager :
        </Typography>
        <Typography component={'span'} sx={{ fontSize: '0.75rem' }}>
          {task.project_manager}
        </Typography>
      </Box>
      <Box display={'flex'} alignItems={'center'} marginTop={1}>
        <Typography fontWeight={'bold'} sx={{ mr: 1 }}>
          Assign To :
        </Typography>
        <Typography component={'span'} sx={{ fontSize: '0.75rem' }}>
          <Typography component="span" sx={{ fontSize: '0.75rem' }}>
            {Array.isArray(task.assignee) && task.assignee.length > 0
              ? task.assignee.map((a) => a.assignee_name).join(', ')
              : ''}
          </Typography>
        </Typography>
      </Box>
      <Box display={'flex'} alignItems={'center'} marginTop={1}>
        <Box display={'flex'}>
          <Typography fontWeight={'bold'} sx={{ mr: 1 }}>
            Due Date :
          </Typography>
          <Typography component={'span'} sx={{ fontSize: '0.75rem' }}>
            {`${moment(task.due_date).format('YYYY-MM-DD')}`}
            {/* .format("YYYY-MM-DD")} - ${moment(task.timeInHrs).format("hh:mm A")}`} */}
          </Typography>
        </Box>
        <Box
          display={'flex'}
          justifyContent={'flex-end'}
          marginBottom={1}
          position={'absolute'}
          right={10}
        >
          {due_date && (
            <BoardLabel
              label={due_date}
              bgColor={due_date === 'Due-Soon' ? 'warning.main' : 'error.main'}
            />
          )}
        </Box>
      </Box>

      <Box display={'flex'} marginTop={1} justifyContent={'space-between'}>
        <Tooltip title="Task created date">
          <Box display={'flex'} alignItems={'center'}>
            <Typography fontWeight={'bold'} sx={{ mr: 1 }}>
              Created Date :
            </Typography>
            <Typography
              component={'span'}
              sx={{ fontSize: '0.75rem' }}
            >{`${moment(task.insert_ts).format('YYYY-MM-DD')}`}</Typography>
          </Box>
        </Tooltip>
      </Box>
      <Stack direction={'row'} spacing={2} marginTop={2} justifyContent={'space-between'}>
        <Stack direction={'row'} spacing={2}>
          <Tooltip title="Delete the task">
            <DeleteOutlineOutlined
              sx={{ cursor: 'pointer' }}
              onClick={(e) => {
                e.stopPropagation();
                handleDelete();
              }}
              fontSize="small"
              color="error"
            />
          </Tooltip>
          <Tooltip title="View Comments">
            <Comment
              sx={{ cursor: 'pointer' }}
              onClick={(e) => {
                e.stopPropagation();
                setOpenCommentDialog({
                  moduleUUID: task.task_uuid as string,
                  contentName: task.title as string,
                });
              }}
              fontSize="small"
              color="primary"
            />
          </Tooltip>
          <Tooltip title="View Details">
            <SortOutlined
              color="primary"
              onClick={(e) => {
                e.stopPropagation();
                setOpenTaskCategoryDetailsDialog(task.category_uuid ? task.category_uuid : 'N/A');
              }}
            />
          </Tooltip>
        </Stack>

        <Tooltip title="Priority">
          <TaskStatusRenderer status={task.priority} />
        </Tooltip>
      </Stack>
      {openEdit && (
        <Box onClick={(e) => e.stopPropagation()}>
          <AddTodoTask
            open={true}
            task={openEdit}
            onAdd={handleEdit}
            onClose={() => setOpenEdit(null)}
          />
        </Box>
      )}
      {openCommentDialog && (
        <Box onClick={(e) => e.stopPropagation()}>
          <CommentFieldRightPanel
            open={true}
            moduleUUID={openCommentDialog.moduleUUID}
            contentName={openCommentDialog.contentName}
            moduleName="TASK"
            onClose={() => setOpenCommentDialog(null)}
          />
        </Box>
      )}
      {openTaskCategoryDetailsDialog && (
        <Box onClick={(e) => e.stopPropagation()}>
          <TaskCategoryDetailsDialog
            open={true}
            categoryUUID={openTaskCategoryDetailsDialog}
            onClose={() => setOpenTaskCategoryDetailsDialog(null)}
          />
        </Box>
      )}
    </Box>
  );
};

const BoardLabel = (props: { label: string; bgColor?: string }) => {
  const { label, bgColor = 'error.main' } = props;

  return (
    <Box
      sx={{
        borderRadius: 1,
        backgroundColor: bgColor,
        padding: '3px 10px',
      }}
      width={'fit-content'}
    >
      <Typography color="#fff" variant="caption" fontWeight={600}>
        {label}
      </Typography>
    </Box>
  );
};

const taskDue = (due_date: string, varaint: string) => {
  if (varaint === 'completed') {
    return null;
  }
  const finaldue_date = moment(due_date, 'YYYY-MM-DD');
  const currentDate = moment();
  if (finaldue_date.isBefore(currentDate, 'day')) {
    return 'Overdue';
  } else if (finaldue_date.isSameOrBefore(currentDate.clone().add(3, 'days'), 'day')) {
    return 'Due-Soon';
  }
  return null;
};

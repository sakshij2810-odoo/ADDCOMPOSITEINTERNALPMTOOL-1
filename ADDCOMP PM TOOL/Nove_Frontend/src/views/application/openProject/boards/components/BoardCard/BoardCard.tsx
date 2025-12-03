import { Folder, MoreVert } from '@mui/icons-material';
import {
  Box,
  Card,
  CardContent,
  Chip,
  IconButton,
  Typography,
  Tooltip,
  Divider,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
} from '@mui/material';
import React from 'react';
import moment from 'moment';
import { useDispatchWrapper } from 'src/hooks';
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import { ITaskBoardItem } from 'src/redux/child-reducers/taskBoard/taskBoard.types';
import { editTaskboardAsync } from 'src/redux/child-reducers/taskBoard/taskBoard.actions';
import { AddTodoTask } from '../../AddTodoTask/AddTodoTask';
import { CommentFieldRightPanel } from 'src/views/application/Comments';

const TaskCategoryDetailsDialog: React.FC<{ open: boolean; onClose: () => void; taskCategoryUuid: string | null }> = ({ open, onClose, taskCategoryUuid }) => (
  <Dialog open={open} onClose={onClose}>
    <DialogTitle>Task Category Details</DialogTitle>
    <DialogContent>
      <Typography>Task Category: {taskCategoryUuid}</Typography>
    </DialogContent>
  </Dialog>
);

export interface IBoardCard {
  varaint: 'TODO' | 'PROGRESS' | 'HOLD' | 'COMPLETED';
  task: ITaskBoardItem;
  onDeleteClick?: () => void;
  onFileChange?: (file: any, actiontype: 'add' | 'delete') => void;
}

const priorityColors = {
  HIGH: '#f44336',
  MEDIUM: '#ff9800',
  LOW: '#4caf50',
};

const statusColors = {
  Overdue: '#f44336',
  'Due-Soon': '#ff9800',
};

export const BoardCard: React.FC<IBoardCard> = (props) => {
  const { task, varaint } = props;
  const [openEdit, setOpenEdit] = React.useState<ITaskBoardItem | null>(null);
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

  return (
    <>
      <Card
        elevation={1}
        sx={{
          mt: 1.5,
          cursor: 'pointer',
          bgcolor: '#fff',
          borderRadius: 1,
          '&:hover': {
            boxShadow: 3,
          },
        }}
        onClick={() => setOpenEdit(task)}
      >
        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
            <Chip
              label={task.priority || 'MEDIUM'}
              size="small"
              sx={{
                bgcolor:
                  priorityColors[task.priority as keyof typeof priorityColors] ||
                  priorityColors.MEDIUM,
                color: 'white',
                fontWeight: 600,
                fontSize: '0.7rem',
                height: '22px',
              }}
            />
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
              }}
              sx={{ padding: 0 }}
            >
              <MoreVert fontSize="small" />
            </IconButton>
          </Box>

          <Typography
            variant="subtitle2"
            fontWeight={600}
            sx={{
              mb: 1.5,
              color: '#000',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {task.title}
          </Typography>

          {task.description && (
            <Typography
              variant="caption"
              sx={{
                mb: 1.5,
                color: 'text.secondary',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
              }}
            >
              {task.description}
            </Typography>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
            <Folder sx={{ fontSize: '0.9rem', color: 'text.primary' }} />
            <Typography variant="caption" sx={{ color: 'text.primary', fontWeight: 500 }}>
              {task.type_name || 'No Project'}
            </Typography>
          </Box>

          <Divider sx={{ my: 1 }} />

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mt: 1,
            }}
          >
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              {task.assignee && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>a</Avatar>
                </Box>
              )}
            </Box>
            {task.due_date && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {moment(task.due_date).format('MM/DD/YYYY')}
                </Typography>
                {due_date && (
                  <Chip
                    label={due_date}
                    size="small"
                    sx={{
                      bgcolor:
                        statusColors[due_date as keyof typeof statusColors] || statusColors['Due-Soon'],
                      color: 'white',
                      fontWeight: 600,
                      fontSize: '0.65rem',
                      height: '20px',
                    }}
                  />
                )}
              </Box>
            )}
          </Box>
        </CardContent>
      </Card>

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
            taskCategoryUuid={openTaskCategoryDetailsDialog}
            onClose={() => setOpenTaskCategoryDetailsDialog(null)}
          />
        </Box>
      )}
    </>
  );
};

const taskDue = (due_date: string, varaint: string) => {
  if (varaint === 'COMPLETED') {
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

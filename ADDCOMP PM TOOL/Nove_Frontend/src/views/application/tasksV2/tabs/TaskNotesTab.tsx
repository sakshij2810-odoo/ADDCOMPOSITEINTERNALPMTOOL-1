import React from 'react';
import { Box, Card, CardContent, Typography, TextField, Button, Stack } from '@mui/material';
import type { IDailyTask } from 'src/redux/child-reducers/tasks';
import { useAppDispatch } from 'src/redux';
import { updateDailyTask } from 'src/redux/child-reducers/tasks';

interface ITaskNotesTabProps {
  task: IDailyTask;
}

export const TaskNotesTab: React.FC<ITaskNotesTabProps> = ({ task }) => {
  const dispatch = useAppDispatch();
  const [notes, setNotes] = React.useState(task.notes || '');
  const [isEditing, setIsEditing] = React.useState(false);

  const handleSave = () => {
    dispatch(
      updateDailyTask(task.id, { notes }, () => {
        setIsEditing(false);
      })
    );
  };

  const handleCancel = () => {
    setNotes(task.notes || '');
    setIsEditing(false);
  };

  return (
    <Box>
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6">Notes</Typography>
              {!isEditing && (
                <Button variant="outlined" size="small" onClick={() => setIsEditing(true)}>
                  Edit Notes
                </Button>
              )}
            </Box>

            {isEditing ? (
              <>
                <TextField
                  fullWidth
                  multiline
                  rows={8}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add your notes here..."
                />
                <Stack direction="row" spacing={2} justifyContent="flex-end">
                  <Button variant="outlined" onClick={handleCancel}>
                    Cancel
                  </Button>
                  <Button variant="contained" onClick={handleSave}>
                    Save Notes
                  </Button>
                </Stack>
              </>
            ) : (
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                {task.notes || 'No notes added yet'}
              </Typography>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

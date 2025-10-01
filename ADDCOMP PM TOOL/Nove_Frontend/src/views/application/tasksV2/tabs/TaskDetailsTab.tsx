import React from 'react';
import { Box, Card, CardContent, Grid, Typography, Divider } from '@mui/material';
import type { IDailyTask } from 'src/redux/child-reducers/tasks';
import moment from 'moment';

interface ITaskDetailsTabProps {
  task: IDailyTask;
}

export const TaskDetailsTab: React.FC<ITaskDetailsTabProps> = ({ task }) => {
  return (
    <Box>
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Task Information
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Typography variant="subtitle2" color="text.secondary">
                Description
              </Typography>
              <Typography variant="body1">
                {task.task?.description || 'No description provided'}
              </Typography>
            </Grid>

            {task.task?.dueDate && (
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Due Date
                </Typography>
                <Typography variant="body1">
                  {moment(task.task.dueDate).format('MMMM DD, YYYY')}
                </Typography>
              </Grid>
            )}

            {task.task?.assignedTo && (
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Assigned To
                </Typography>
                <Typography variant="body1">{task.task.assignedTo}</Typography>
              </Grid>
            )}

            {task.task?.project && (
              <>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Project Name
                  </Typography>
                  <Typography variant="body1">{task.task.project.name}</Typography>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Project Status
                  </Typography>
                  <Typography variant="body1">{task.task.project.status}</Typography>
                </Grid>
              </>
            )}

            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" color="text.secondary">
                Created At
              </Typography>
              <Typography variant="body1">
                {task.createdAt
                  ? moment(task.createdAt).format('MMMM DD, YYYY h:mm A')
                  : '-'}
              </Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" color="text.secondary">
                Last Updated
              </Typography>
              <Typography variant="body1">
                {task.updatedAt
                  ? moment(task.updatedAt).format('MMMM DD, YYYY h:mm A')
                  : '-'}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
};

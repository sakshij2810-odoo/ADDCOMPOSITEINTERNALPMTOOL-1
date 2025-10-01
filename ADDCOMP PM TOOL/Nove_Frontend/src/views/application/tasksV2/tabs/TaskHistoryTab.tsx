import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
} from '@mui/material';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
} from '@mui/lab';
import { CheckCircle, PlayArrow, Cancel, Event } from '@mui/icons-material';
import type { IDailyTask } from 'src/redux/child-reducers/tasks';
import { DailyTaskStatus } from 'src/redux/child-reducers/tasks';
import moment from 'moment';

interface ITaskHistoryTabProps {
  task: IDailyTask;
}

export const TaskHistoryTab: React.FC<ITaskHistoryTabProps> = ({ task }) => {
  const getTimelineEvents = () => {
    const events: Array<{
      label: string;
      timestamp: string | null;
      icon: React.ReactNode;
      color: 'primary' | 'success' | 'error' | 'grey';
    }> = [];

    if (task.createdAt) {
      events.push({
        label: 'Task Created',
        timestamp: task.createdAt,
        icon: <Event />,
        color: 'grey',
      });
    }

    if (task.startedAt) {
      events.push({
        label: 'Task Started',
        timestamp: task.startedAt,
        icon: <PlayArrow />,
        color: 'primary',
      });
    }

    if (task.completedAt) {
      events.push({
        label: 'Task Completed',
        timestamp: task.completedAt,
        icon: <CheckCircle />,
        color: 'success',
      });
    }

    if (task.status === DailyTaskStatus.CANCELLED && task.updatedAt) {
      events.push({
        label: 'Task Cancelled',
        timestamp: task.updatedAt,
        icon: <Cancel />,
        color: 'error',
      });
    }

    return events.sort((a, b) => {
      if (!a.timestamp) return 1;
      if (!b.timestamp) return -1;
      return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
    });
  };

  const events = getTimelineEvents();

  return (
    <Box>
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Task History
          </Typography>

          {events.length > 0 ? (
            <Timeline>
              {events.map((event, index) => (
                <TimelineItem key={index}>
                  <TimelineSeparator>
                    <TimelineDot color={event.color}>{event.icon}</TimelineDot>
                    {index < events.length - 1 && <TimelineConnector />}
                  </TimelineSeparator>
                  <TimelineContent>
                    <Stack spacing={0.5}>
                      <Typography variant="subtitle2">{event.label}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {event.timestamp
                          ? moment(event.timestamp).format('MMMM DD, YYYY h:mm A')
                          : 'N/A'}
                      </Typography>
                    </Stack>
                  </TimelineContent>
                </TimelineItem>
              ))}
            </Timeline>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No history available for this task yet.
            </Typography>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

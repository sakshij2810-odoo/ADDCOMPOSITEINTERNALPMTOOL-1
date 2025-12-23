import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Alert,
  CircularProgress,
  Chip,
  Divider,
} from '@mui/material';
import {
  Warning as WarningIcon,
  Schedule as TimeIcon,
  Block as BlockIcon,
  AccessTime as AccessTimeIcon,
  CheckCircle as AvailableIcon,
} from '@mui/icons-material';

export interface TimeSlotConflict {
  type: 'time_overlap' | 'full_day_task' | 'outside_working_hours';
  wpUuid?: string;
  wpSubject?: string;
  statusName?: string;
  message: string;
  startTime?: string;
  endTime?: string;
  dateSpan?: {
    startDate: string;
    endDate: string;
    isMultiDay: boolean;
  };
}

export interface FreeSlot {
  start: string;
  end: string;
}

export interface WorkingHoursSummary {
  workingHours?: { start: string; end: string };
  workingHoursStart?: string;
  workingHoursEnd?: string;
  totalWorkingHours?: number | string;
  bookedHours?: number | string;
  scheduledHours?: number | string;
  availableHours?: number | string;
}

export type ConflictMode = 'assignment' | 'duration';

interface TimeSlotConflictModalProps {
  open: boolean;
  onClose: () => void;
  conflicts: TimeSlotConflict[];
  freeSlots: FreeSlot[];
  summary: WorkingHoursSummary | null;
  isDayBlocked: boolean;
  assigneeName: string;
  date: string;
  workPackageSubject?: string;
  onAssignAnyway: () => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
  mode?: ConflictMode;
}

const conflictIcons: Record<string, React.ReactNode> = {
  time_overlap: <TimeIcon color="warning" />,
  full_day_task: <BlockIcon color="error" />,
  outside_working_hours: <AccessTimeIcon color="info" />,
};

const conflictColors: Record<string, 'default' | 'warning' | 'error' | 'info'> = {
  time_overlap: 'warning',
  full_day_task: 'error',
  outside_working_hours: 'info',
};

const conflictLabels: Record<string, string> = {
  time_overlap: 'Time Overlap',
  full_day_task: 'Full Day Blocked',
  outside_working_hours: 'Outside Working Hours',
};

export const TimeSlotConflictModal: React.FC<TimeSlotConflictModalProps> = ({
  open,
  onClose,
  conflicts,
  freeSlots,
  summary,
  isDayBlocked,
  assigneeName,
  date,
  workPackageSubject,
  onAssignAnyway,
  onCancel,
  loading = false,
  mode = 'assignment',
}) => {
  const [actionLoading, setActionLoading] = useState(false);

  const isAssignment = mode === 'assignment';
  const actionLabel = isAssignment ? 'Assign Anyway' : 'Save Anyway';
  const dialogTitle = isAssignment ? 'Assignment Conflict' : 'Time Slot Conflict';

  const handleAssignAnyway = async () => {
    setActionLoading(true);
    try {
      await onAssignAnyway();
      onClose();
    } catch (error) {
      console.error('Failed to proceed:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'Unknown Date';
    try {
      const dateValue = new Date(dateStr + 'T00:00:00');
      if (isNaN(dateValue.getTime())) return dateStr;
      return dateValue.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const formatTime = (time: string) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    const h = parseInt(hours, 10);
    const period = h >= 12 ? 'PM' : 'AM';
    const displayHour = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${displayHour}:${minutes} ${period}`;
  };

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningIcon color="warning" />
          <Typography variant="h6">{dialogTitle}</Typography>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Alert severity={isDayBlocked ? 'error' : 'warning'} sx={{ mb: 2 }}>
          <strong>{assigneeName}</strong> has scheduling conflicts on {formatDate(date)}.
          {workPackageSubject && (
            <Box component="span" sx={{ display: 'block', mt: 0.5, fontSize: '0.875rem' }}>
              Task: {workPackageSubject}
            </Box>
          )}
        </Alert>

        {summary && (
          <Box sx={{ mb: 2, p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
            <Typography variant="subtitle2" gutterBottom>
              Working Hours Summary
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Chip
                size="small"
                label={`${formatTime(summary.workingHours?.start || summary.workingHoursStart || '')} - ${formatTime(summary.workingHours?.end || summary.workingHoursEnd || '')}`}
                icon={<AccessTimeIcon />}
              />
              <Chip
                size="small"
                label={`${summary.scheduledHours || summary.bookedHours || 0}h booked`}
                color="warning"
              />
              <Chip
                size="small"
                label={`${summary.availableHours || 0}h available`}
                color={parseFloat(String(summary.availableHours || 0)) > 0 ? 'success' : 'error'}
              />
            </Box>
          </Box>
        )}

        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Conflicts found ({conflicts.length}):
        </Typography>

        <List dense sx={{ maxHeight: 150, overflow: 'auto', mb: 2 }}>
          {conflicts.map((conflict, index) => (
            <ListItem key={index} sx={{ py: 0.5 }}>
              <ListItemIcon sx={{ minWidth: 36 }}>
                {conflictIcons[conflict.type] || <WarningIcon />}
              </ListItemIcon>
              <ListItemText
                primary={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Chip
                      label={conflictLabels[conflict.type] || conflict.type}
                      size="small"
                      color={conflictColors[conflict.type]}
                      sx={{ height: 20, fontSize: '0.7rem' }}
                    />
                    {conflict.startTime && conflict.endTime && (
                      <Typography variant="caption" color="text.secondary">
                        {formatTime(conflict.startTime)} - {formatTime(conflict.endTime)}
                      </Typography>
                    )}
                  </Box>
                }
                secondary={
                  <>
                    {conflict.message}
                    {conflict.dateSpan?.isMultiDay && (
                      <Typography variant="caption" display="block" color="info.main">
                        Multi-day task: {formatDate(conflict.dateSpan.startDate)} - {formatDate(conflict.dateSpan.endDate)}
                      </Typography>
                    )}
                  </>
                }
                secondaryTypographyProps={{ fontSize: '0.75rem' }}
              />
            </ListItem>
          ))}
        </List>

        {!isDayBlocked && freeSlots.length > 0 && (
          <>
            <Divider sx={{ my: 1 }} />
            <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <AvailableIcon color="success" fontSize="small" />
              Available Time Slots:
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {freeSlots.map((slot, index) => (
                <Chip
                  key={index}
                  size="small"
                  color="success"
                  variant="outlined"
                  label={`${formatTime(slot.start)} - ${formatTime(slot.end)}`}
                />
              ))}
            </Box>
            <Alert severity="info" sx={{ mt: 2 }}>
              Consider adjusting the task time to one of the available slots above.
            </Alert>
          </>
        )}

        {isDayBlocked && (
          <Alert severity="error" sx={{ mt: 2 }}>
            The entire day is blocked. Consider assigning to a different day or person.
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel} disabled={actionLoading} color="inherit">
          Cancel
        </Button>
        {mode === 'assignment' && (
          <Button
            onClick={handleAssignAnyway}
            disabled={actionLoading}
            variant="outlined"
            color="warning"
            startIcon={actionLoading ? <CircularProgress size={16} /> : null}
          >
            {actionLabel}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default TimeSlotConflictModal;

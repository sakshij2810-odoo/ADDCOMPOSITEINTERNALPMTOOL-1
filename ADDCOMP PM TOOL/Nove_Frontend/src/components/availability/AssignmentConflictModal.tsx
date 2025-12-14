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
} from '@mui/material';
import {
  Warning as WarningIcon,
  WeekendOutlined as WeekendIcon,
  BeachAccess as HolidayIcon,
  EventBusy as LeaveIcon,
} from '@mui/icons-material';

export interface ConflictItem {
  date: string;
  type: 'weekend' | 'holiday' | 'leave' | 'existing_task';
  reason: string;
}

interface AssignmentConflictModalProps {
  open: boolean;
  onClose: () => void;
  conflicts: ConflictItem[];
  assigneeName: string;
  workPackageSubject?: string;
  onAssignAnyway: () => Promise<void>;
  onRequestApproval: () => Promise<void>;
  loading?: boolean;
}

const conflictIcons: Record<string, React.ReactNode> = {
  weekend: <WeekendIcon color="action" />,
  holiday: <HolidayIcon color="secondary" />,
  leave: <LeaveIcon color="error" />,
  existing_task: <LeaveIcon color="warning" />,
};

const conflictColors: Record<string, 'default' | 'warning' | 'error' | 'secondary'> = {
  weekend: 'default',
  holiday: 'secondary',
  leave: 'error',
  existing_task: 'warning',
};

export const AssignmentConflictModal: React.FC<AssignmentConflictModalProps> = ({
  open,
  onClose,
  conflicts,
  assigneeName,
  workPackageSubject,
  onAssignAnyway,
  onRequestApproval,
  loading = false,
}) => {
  const [actionLoading, setActionLoading] = useState<'assign' | 'approval' | null>(null);

  const handleAssignAnyway = async () => {
    setActionLoading('assign');
    try {
      await onAssignAnyway();
      onClose();
    } catch (error) {
      console.error('Failed to assign:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRequestApproval = async () => {
    setActionLoading('approval');
    try {
      await onRequestApproval();
      onClose();
    } catch (error) {
      console.error('Failed to request approval:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const hasLeaveConflicts = conflicts.some((c) => c.type === 'leave');
  const hasHolidayConflicts = conflicts.some((c) => c.type === 'holiday');

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'Unknown Date';
    
    try {
      let dateValue: Date;
      
      if (dateStr.includes('T')) {
        dateValue = new Date(dateStr);
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        const [year, month, day] = dateStr.split('-').map(Number);
        dateValue = new Date(year, month - 1, day);
      } else {
        dateValue = new Date(dateStr);
      }
      
      if (isNaN(dateValue.getTime())) {
        return dateStr;
      }
      
      return dateValue.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr || 'Unknown Date';
    }
  };

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningIcon color="warning" />
          <Typography variant="h6">Assignment Conflict Detected</Typography>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>
          <strong>{assigneeName}</strong> may not be available during the task period.
          {workPackageSubject && (
            <Box component="span" sx={{ display: 'block', mt: 0.5, fontSize: '0.875rem' }}>
              Task: {workPackageSubject}
            </Box>
          )}
        </Alert>

        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Conflicts found ({conflicts.length}):
        </Typography>

        <List dense sx={{ maxHeight: 200, overflow: 'auto' }}>
          {conflicts.map((conflict, index) => (
            <ListItem key={index} sx={{ py: 0.5 }}>
              <ListItemIcon sx={{ minWidth: 36 }}>
                {conflictIcons[conflict.type] || <WarningIcon />}
              </ListItemIcon>
              <ListItemText
                primary={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="body2">{formatDate(conflict.date)}</Typography>
                    <Chip
                      label={conflict.type.charAt(0).toUpperCase() + conflict.type.slice(1)}
                      size="small"
                      color={conflictColors[conflict.type]}
                      sx={{ height: 20, fontSize: '0.7rem' }}
                    />
                  </Box>
                }
                secondary={conflict.reason}
                secondaryTypographyProps={{ fontSize: '0.75rem' }}
              />
            </ListItem>
          ))}
        </List>

        {(hasLeaveConflicts || hasHolidayConflicts) && (
          <Alert severity="info" sx={{ mt: 2 }}>
            Since there are {hasLeaveConflicts ? 'leave' : 'holiday'} conflicts, the assignee will be
            notified and asked to approve this assignment.
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={!!actionLoading} color="inherit">
          Cancel
        </Button>
        <Button
          onClick={handleAssignAnyway}
          disabled={!!actionLoading || hasLeaveConflicts}
          variant="outlined"
          color="warning"
          startIcon={actionLoading === 'assign' ? <CircularProgress size={16} /> : null}
        >
          Assign Anyway
        </Button>
        <Button
          onClick={handleRequestApproval}
          disabled={!!actionLoading}
          variant="contained"
          color="primary"
          startIcon={actionLoading === 'approval' ? <CircularProgress size={16} /> : null}
        >
          Request Approval
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AssignmentConflictModal;

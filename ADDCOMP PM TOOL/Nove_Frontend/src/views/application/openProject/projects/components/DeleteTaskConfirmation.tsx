import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  CircularProgress,
  Alert,
  Box,
  Typography,
} from '@mui/material';
import { Delete as DeleteIcon } from '@mui/icons-material';
import openProjectService, { WorkPackage } from 'src/services/openProjectService';

interface DeleteTaskConfirmationProps {
  open: boolean;
  onClose: () => void;
  task?: WorkPackage | null;
  tasks?: WorkPackage[];
  taskIds?: string[];
  taskNames?: string[];
  onSuccess?: () => void;
}

export const DeleteTaskConfirmation: React.FC<DeleteTaskConfirmationProps> = ({
  open,
  onClose,
  task,
  tasks,
  taskIds,
  taskNames,
  onSuccess,
}) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isBulkDelete = (tasks && tasks.length > 0) || (taskIds && taskIds.length > 0);
  const itemCount = tasks?.length || taskIds?.length || (task ? 1 : 0);
  const displayNames = tasks?.map(t => t.subject) || taskNames || (task ? [task.subject] : []);

  const handleClose = () => {
    if (!deleting) {
      setError(null);
      onClose();
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      if (isBulkDelete) {
        const idsToDelete = tasks?.map(t => (t as any).wp_uuid || (t as any).uuid) || taskIds || [];
        const deletePromises = idsToDelete.map(id => openProjectService.deleteWorkPackage(id));
        await Promise.all(deletePromises);
      } else if (task) {
        const taskUuid = (task as any).wp_uuid || (task as any).uuid;
        if (taskUuid) {
          await openProjectService.deleteWorkPackage(taskUuid);
        }
      }
      handleClose();
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      console.error('Error deleting task(s):', err);
      setError(err.response?.data?.error?.message || 'Failed to delete task(s)');
    } finally {
      setDeleting(false);
    }
  };

  if (!task && !isBulkDelete) return null;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ color: 'error.main' }}>
        Delete {isBulkDelete ? `${itemCount} Tasks` : 'Task'}
      </DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>
          This action cannot be undone. {isBulkDelete ? 'These tasks' : 'This task'} will be permanently deleted.
        </Alert>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {isBulkDelete ? (
          <Box>
            <Typography variant="body2" sx={{ mb: 1 }}>
              The following {itemCount} task(s) will be deleted:
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2, maxHeight: 150, overflow: 'auto' }}>
              {displayNames.slice(0, 10).map((name, idx) => (
                <li key={idx}>
                  <Typography variant="body2">{name}</Typography>
                </li>
              ))}
              {displayNames.length > 10 && (
                <li>
                  <Typography variant="body2" color="text.secondary">
                    ...and {displayNames.length - 10} more
                  </Typography>
                </li>
              )}
            </Box>
          </Box>
        ) : (
          <DialogContentText>
            Are you sure you want to delete "{task?.subject}"?
          </DialogContentText>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={deleting}>
          Cancel
        </Button>
        <Button
          onClick={handleConfirmDelete}
          color="error"
          variant="contained"
          disabled={deleting}
          startIcon={deleting ? <CircularProgress size={20} /> : <DeleteIcon />}
        >
          {deleting ? 'Deleting...' : `Delete ${isBulkDelete ? `${itemCount} Tasks` : 'Task'}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  CircularProgress,
  Box,
  Alert,
  Typography,
} from '@mui/material';
import { Delete as DeleteIcon } from '@mui/icons-material';
import openProjectService, { WorkPackageGroup } from 'src/services/openProjectService';

interface DeleteWorkPackageGroupConfirmationProps {
  open: boolean;
  onClose: () => void;
  group: WorkPackageGroup | null;
  onSuccess?: () => void;
}

export const DeleteWorkPackageGroupConfirmation: React.FC<DeleteWorkPackageGroupConfirmationProps> = ({
  open,
  onClose,
  group,
  onSuccess,
}) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tasksCount, setTasksCount] = useState<number>(0);

  useEffect(() => {
    if (open && group?.group_uuid) {
      fetchDeletionPreview();
    }
  }, [open, group?.group_uuid]);

  const fetchDeletionPreview = async () => {
    if (!group?.group_uuid) return;
    
    setLoading(true);
    try {
      const response = await openProjectService.getWorkPackageGroupDeletionPreview(group.group_uuid);
      if (response.success && response.data) {
        setTasksCount(response.data.tasks_count || 0);
      }
    } catch (err) {
      console.error('Error fetching deletion preview:', err);
      setTasksCount(0);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!deleting) {
      setError(null);
      setTasksCount(0);
      onClose();
    }
  };

  const handleConfirmDelete = async () => {
    if (!group?.group_uuid) return;

    setDeleting(true);
    setError(null);
    try {
      await openProjectService.deleteWorkPackageGroup(group.group_uuid);
      handleClose();
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      console.error('Error deleting work package group:', err);
      setError(err.response?.data?.error?.message || 'Failed to delete work package group');
    } finally {
      setDeleting(false);
    }
  };

  if (!group) return null;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ color: 'error.main' }}>Delete Work Package</DialogTitle>
      <DialogContent>
        <Alert severity="error" sx={{ mb: 2 }}>
          This action cannot be undone. This will permanently delete the work package "{group.name}" and all its data.
        </Alert>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : tasksCount > 0 ? (
          <Alert severity="warning" sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
              The following items will also be deleted:
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2 }}>
              <li>
                <Typography variant="body2">
                  <strong>{tasksCount}</strong> task{tasksCount > 1 ? 's' : ''}
                </Typography>
              </li>
            </Box>
          </Alert>
        ) : null}

        <Typography variant="body2" color="text.secondary">
          All tasks, time entries, and associated data will be permanently removed.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={deleting}>
          Cancel
        </Button>
        <Button
          onClick={handleConfirmDelete}
          color="error"
          variant="contained"
          disabled={deleting || loading}
          startIcon={deleting ? <CircularProgress size={20} /> : <DeleteIcon />}
        >
          {deleting ? 'Deleting...' : 'Delete'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

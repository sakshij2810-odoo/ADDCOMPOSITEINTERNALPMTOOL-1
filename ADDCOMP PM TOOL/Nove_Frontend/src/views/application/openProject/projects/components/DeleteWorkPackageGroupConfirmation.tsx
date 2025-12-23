import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  CircularProgress,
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

  const handleClose = () => {
    if (!deleting) {
      setError(null);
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
      <DialogTitle>Delete Work Package Group</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Are you sure you want to delete the work package group "{group.name}"?
          This action cannot be undone. Tasks assigned to this group will be unassigned.
        </DialogContentText>
        {error && (
          <DialogContentText sx={{ color: 'error.main', mt: 2 }}>
            {error}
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
          {deleting ? 'Deleting...' : 'Delete'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CircularProgress,
  Alert,
  Box
} from '@mui/material';
import openProjectService from 'src/services/openProjectService';
import { UsersAutoSearchByRole } from 'src/views/application/management/user-profiles/views/auto-search/UsersAutoSearchByRole';
import type { IUserProfile } from 'src/redux';

interface AddMemberDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  projectUuid: string;
}

export const AddMemberDialog: React.FC<AddMemberDialogProps> = ({
  open,
  onClose,
  onSuccess,
  projectUuid
}) => {
  const [selectedUserUuid, setSelectedUserUuid] = useState<string>('');
  const [selectedUserName, setSelectedUserName] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedUserUuid('');
      setSelectedUserName('');
      setError(null);
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!selectedUserUuid) {
      setError('Please select a user');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await openProjectService.addProjectMember(projectUuid, {
        user_uuid: selectedUserUuid,
        role_ids: []
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Error adding member:', err);
      setError(err.response?.data?.error?.message || 'Failed to add member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add Project Member</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ mt: 2 }}>
          <UsersAutoSearchByRole
            label="Select User *"
            value={selectedUserUuid}
            onSelect={(selectedUser: IUserProfile) => {
              if (selectedUser && selectedUser.user_uuid) {
                setSelectedUserUuid(selectedUser.user_uuid);
                setSelectedUserName(
                  `${selectedUser.first_name} ${selectedUser.last_name || ''}`
                );
              } else {
                setSelectedUserUuid('');
                setSelectedUserName('');
              }
            }}
            error={!selectedUserUuid && error !== null}
            helperText={!selectedUserUuid && error ? 'Please select a user' : undefined}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !selectedUserUuid}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          Add Member
        </Button>
      </DialogActions>
    </Dialog>
  );
};

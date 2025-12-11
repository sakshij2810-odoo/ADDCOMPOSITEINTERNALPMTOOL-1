import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Avatar,
} from '@mui/material';
import { Delete as DeleteIcon } from '@mui/icons-material';
import openProjectService, { Project, ProjectMember } from 'src/services/openProjectService';

interface DeleteMemberConfirmationProps {
  open: boolean;
  onClose: () => void;
  project: Project | null;
  member: ProjectMember | null;
  onSuccess?: () => void;
}

export const DeleteMemberConfirmation: React.FC<DeleteMemberConfirmationProps> = ({
  open,
  onClose,
  project,
  member,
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
    if (!project?.project_uuid || !member?.id) return;
    
    setDeleting(true);
    setError(null);
    try {
      await openProjectService.removeProjectMember(project.project_uuid, member.id);
      setDeleting(false);
      
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      console.error('Error removing member:', err);
      setError(err.response?.data?.error?.message || 'Failed to remove member');
      setDeleting(false);
    }
  };

  if (!project || !member) return null;

  const hasGoogleSync = project.google_sync_enabled;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ color: 'error.main' }}>
        Remove Member
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, p: 2, bgcolor: 'background.neutral', borderRadius: 1 }}>
          <Avatar src={member.photo || undefined} sx={{ width: 48, height: 48 }}>
            {member.full_name?.charAt(0)}
          </Avatar>
          <Box>
            <Typography variant="subtitle1" fontWeight={600}>
              {member.full_name || 'Unknown'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {member.email}
            </Typography>
          </Box>
        </Box>

        <Alert severity="warning" sx={{ mb: 2 }}>
          Are you sure you want to remove <strong>{member.full_name}</strong> from the project "{project.name}"?
        </Alert>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {hasGoogleSync && (
          <Alert severity="info" sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
              Google Sync is enabled for this project
            </Typography>
            <Typography variant="body2">
              This member will also be removed from the project's Google Chat Space.
            </Typography>
          </Alert>
        )}

        <Typography variant="body2" color="text.secondary">
          The member will lose access to this project and all its resources. Any work packages assigned to them will remain but can be reassigned.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={deleting}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={handleConfirmDelete}
          disabled={deleting}
          startIcon={deleting ? <CircularProgress size={16} /> : <DeleteIcon />}
        >
          {deleting ? 'Removing...' : 'Yes, Remove Member'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

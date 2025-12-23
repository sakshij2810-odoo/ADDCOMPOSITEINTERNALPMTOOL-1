import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
} from '@mui/material';
import { Delete as DeleteIcon } from '@mui/icons-material';
import openProjectService, { Project } from 'src/services/openProjectService';
import { main_app_routes } from 'src/routes/paths';

interface DeleteSyncInfo {
  hasGoogleSync: boolean;
  hasChatSpace: boolean;
  chatSpaceName: string | null;
  taskListCount: number;
}

interface DeletionPreview {
  work_package_groups_count: number;
  tasks_count: number;
}

interface DeleteProjectConfirmationProps {
  open: boolean;
  onClose: () => void;
  project: Project | null;
  onSuccess?: () => void;
  redirectAfterDelete?: boolean;
}

export const DeleteProjectConfirmation: React.FC<DeleteProjectConfirmationProps> = ({
  open,
  onClose,
  project,
  onSuccess,
  redirectAfterDelete = false,
}) => {
  const navigate = useNavigate();
  const [deleteSyncInfo, setDeleteSyncInfo] = useState<DeleteSyncInfo | null>(null);
  const [deletionPreview, setDeletionPreview] = useState<DeletionPreview | null>(null);
  const [loadingDeleteInfo, setLoadingDeleteInfo] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && project?.project_uuid) {
      fetchDeleteInfo();
    }
  }, [open, project?.project_uuid]);

  const fetchDeleteInfo = async () => {
    if (!project?.project_uuid) return;
    
    setLoadingDeleteInfo(true);
    setError(null);
    try {
      const [syncResponse, previewResponse] = await Promise.all([
        openProjectService.getProjectGoogleSyncInfo(project.project_uuid).catch(() => ({ success: false, data: null })),
        openProjectService.getProjectDeletionPreview(project.project_uuid).catch(() => ({ success: false, data: null })),
      ]);
      
      if (syncResponse.success) {
        setDeleteSyncInfo(syncResponse.data);
      }
      if (previewResponse.success && previewResponse.data) {
        setDeletionPreview({
          work_package_groups_count: previewResponse.data.work_package_groups_count || 0,
          tasks_count: previewResponse.data.tasks_count || 0,
        });
      }
    } catch (err) {
      console.error('Error fetching delete info:', err);
      setDeleteSyncInfo(null);
      setDeletionPreview(null);
    } finally {
      setLoadingDeleteInfo(false);
    }
  };

  const handleClose = () => {
    if (!deleting) {
      setDeleteSyncInfo(null);
      setDeletionPreview(null);
      setError(null);
      onClose();
    }
  };

  const handleConfirmDelete = async () => {
    if (!project?.project_uuid) return;
    
    setDeleting(true);
    setError(null);
    try {
      const hasGoogleResources = deleteSyncInfo?.hasChatSpace || (deleteSyncInfo?.taskListCount || 0) > 0;
      await openProjectService.deleteProject(project.project_uuid, hasGoogleResources);
      handleClose();
      
      if (onSuccess) {
        onSuccess();
      }
      
      if (redirectAfterDelete) {
        navigate(main_app_routes.app.openProjects.projects.AllProjects);
      }
    } catch (err: any) {
      console.error('Error deleting project:', err);
      setError(err.response?.data?.error?.message || 'Failed to delete project');
    } finally {
      setDeleting(false);
    }
  };

  if (!project) return null;

  const hasItemsToDelete = deletionPreview && (deletionPreview.work_package_groups_count > 0 || deletionPreview.tasks_count > 0);
  const hasGoogleResources = deleteSyncInfo && (deleteSyncInfo.hasChatSpace || deleteSyncInfo.taskListCount > 0);

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ color: 'error.main' }}>
        Delete Project
      </DialogTitle>
      <DialogContent>
        <Alert severity="error" sx={{ mb: 2 }}>
          This action cannot be undone. This will permanently delete the project "{project.name}" and all its data.
        </Alert>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {loadingDeleteInfo ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <>
            {hasItemsToDelete && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                  The following items will also be deleted:
                </Typography>
                <Box component="ul" sx={{ m: 0, pl: 2 }}>
                  {deletionPreview.work_package_groups_count > 0 && (
                    <li>
                      <Typography variant="body2">
                        <strong>{deletionPreview.work_package_groups_count}</strong> work package{deletionPreview.work_package_groups_count > 1 ? 's' : ''}
                      </Typography>
                    </li>
                  )}
                  {deletionPreview.tasks_count > 0 && (
                    <li>
                      <Typography variant="body2">
                        <strong>{deletionPreview.tasks_count}</strong> task{deletionPreview.tasks_count > 1 ? 's' : ''}
                      </Typography>
                    </li>
                  )}
                </Box>
              </Alert>
            )}

            {hasGoogleResources && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                  The following Google resources will also be deleted:
                </Typography>
                <Box component="ul" sx={{ m: 0, pl: 2 }}>
                  {deleteSyncInfo.hasChatSpace && (
                    <li>
                      <Typography variant="body2">
                        Google Chat Space: <strong>{deleteSyncInfo.chatSpaceName || 'Linked Space'}</strong>
                      </Typography>
                    </li>
                  )}
                  {deleteSyncInfo.taskListCount > 0 && (
                    <li>
                      <Typography variant="body2">
                        <strong>{deleteSyncInfo.taskListCount}</strong> Google Task List{deleteSyncInfo.taskListCount > 1 ? 's' : ''} (one per member)
                      </Typography>
                    </li>
                  )}
                </Box>
              </Alert>
            )}
          </>
        )}

        <Typography variant="body2" color="text.secondary">
          All work packages, tasks, members, budgets, time entries, and associated data will be permanently removed.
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
          disabled={deleting || loadingDeleteInfo}
          startIcon={deleting ? <CircularProgress size={16} /> : <DeleteIcon />}
        >
          {deleting ? 'Deleting...' : 'Yes, Delete Project'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

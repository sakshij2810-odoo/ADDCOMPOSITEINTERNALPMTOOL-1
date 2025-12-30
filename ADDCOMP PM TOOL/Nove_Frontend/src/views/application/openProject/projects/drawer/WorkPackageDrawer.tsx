import React, { useState } from 'react';
import {
  Drawer,
  Box,
  Stack,
  Typography,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Close as CloseIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Share as ShareIcon,
} from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { WorkPackageDetailsContent } from '../../components/WorkPackageDetailsContent';
import { ShareResourceDialog, getShareResourceType } from 'src/components/client-portal';
import type { WorkPackage } from 'src/services/openProjectService';
import { openProjectService } from 'src/services/openProjectService';

interface WorkPackageDrawerProps {
  open: boolean;
  onClose: () => void;
  workPackage: WorkPackage | null;
  projectId: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onRefresh?: () => void;
}

export const WorkPackageDrawer: React.FC<WorkPackageDrawerProps> = ({
  open,
  onClose,
  workPackage,
  projectId,
  onEdit,
  onDelete,
  onRefresh,
}) => {
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const { enqueueSnackbar } = useSnackbar();
  
  const handleShareSuccess = () => {
    enqueueSnackbar('Resource shared successfully with client', { variant: 'success' });
  };
  
  const handleDelete = async () => {
    if (!workPackage) return;
    if (window.confirm('Are you sure you want to delete this work package?')) {
      try {
        await openProjectService.deleteWorkPackage(workPackage.wp_uuid);
        onClose();
        if (onDelete) onDelete();
        if (onRefresh) onRefresh();
      } catch (error) {
        console.error('Error deleting work package:', error);
        alert('Failed to delete work package');
      }
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        '& .MuiDrawer-paper': {
          width: '60%',
          maxWidth: '900px',
          minWidth: '600px',
        },
      }}
    >
      {workPackage && (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box
            sx={{
              p: 2,
              borderBottom: 1,
              borderColor: 'divider',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
              <Typography variant="h6">{workPackage.subject}</Typography>
              <Chip label={`#${workPackage.id}`} size="small" variant="outlined" />
            </Stack>
            <Stack direction="row" spacing={1}>
              {onEdit && (
                <Tooltip title="Edit">
                  <IconButton onClick={onEdit} size="small">
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title="Share with Client">
                <IconButton onClick={() => setShareDialogOpen(true)} size="small">
                  <ShareIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Delete">
                <IconButton onClick={handleDelete} size="small" color="error">
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Close">
                <IconButton onClick={onClose} size="small">
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          </Box>
          <Box sx={{ flex: 1, overflowY: 'auto' }}>
            <WorkPackageDetailsContent
              workPackage={workPackage}
              projectId={projectId}
              onClose={onClose}
            />
          </Box>
        </Box>
      )}
      
      {/* Share Resource Dialog */}
      <ShareResourceDialog
        open={shareDialogOpen}
        onClose={() => setShareDialogOpen(false)}
        resourceType={getShareResourceType(workPackage)}
        resourceUuid={workPackage?.wp_uuid || ''}
        resourceName={workPackage?.subject || ''}
        onSuccess={handleShareSuccess}
      />
    </Drawer>
  );
};

import React from 'react';
import {
  Drawer,
  Box,
  Stack,
  Typography,
  Chip,
  IconButton,
} from '@mui/material';
import {
  Close as CloseIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { WorkPackageDetailsContent } from '../../components/WorkPackageDetailsContent';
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
                <IconButton
                  onClick={onEdit}
                  size="small"
                  title="Edit"
                >
                  <EditIcon fontSize="small" />
                </IconButton>
              )}
              <IconButton
                onClick={handleDelete}
                size="small"
                title="Delete"
                color="error"
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
              <IconButton onClick={onClose} size="small" title="Close">
                <CloseIcon fontSize="small" />
              </IconButton>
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
    </Drawer>
  );
};

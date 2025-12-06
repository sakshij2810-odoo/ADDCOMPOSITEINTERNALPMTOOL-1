import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  Typography,
  CircularProgress,
  Button,
  Stack,
  Chip,
  IconButton,
  Breadcrumbs,
  Link as MuiLink,
  Tooltip,
} from '@mui/material';
import { Iconify } from 'src/components/iconify';
import openProjectService, { WorkPackage } from 'src/services/openProjectService';
import { WorkPackageDialog } from '../projects/dialogs/WorkPackageDialog';
import { WorkPackageDetailsContent } from '../components/WorkPackageDetailsContent';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloudSyncIcon from '@mui/icons-material/CloudSync';

export const WorkPackageDetailView: React.FC = () => {
  const { wpUuid, projectUuid } = useParams<{ wpUuid: string; projectUuid: string }>();
  const navigate = useNavigate();

  const [workPackage, setWorkPackage] = useState<WorkPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState<boolean | null>(null);

  useEffect(() => {
    if (wpUuid) {
      fetchWorkPackage();
    }
  }, [wpUuid]);

  const fetchWorkPackage = async () => {
    if (!wpUuid) return;

    setLoading(true);
    setError(null);

    try {
      const response = await openProjectService.getWorkPackageByUuid(wpUuid);
      if (response.success && response.data) {
        setWorkPackage(response.data);
      } else {
        setError('Work package not found');
      }
    } catch (err: any) {
      console.error('Error fetching work package:', err);
      setError(err.message || 'Failed to load work package');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (
      !workPackage ||
      !window.confirm(`Are you sure you want to delete "${workPackage.subject}"?`)
    ) {
      return;
    }

    try {
      await openProjectService.deleteWorkPackage(workPackage.wp_uuid);
      navigate(main_app_routes.app.openProjects.workpackages.root);
    } catch (err: any) {
      console.error('Error deleting work package:', err);
      alert('Failed to delete work package');
    }
  };

  const handleEditClose = (success?: boolean) => {
    setEditDialogOpen(false);
    if (success) {
      fetchWorkPackage();
    }
  };

  const handleSyncToGoogle = async () => {
    if (!workPackage) return;
    
    setSyncing(true);
    setSyncSuccess(null);
    try {
      const response = await openProjectService.syncWorkPackageToGoogle(workPackage.wp_uuid);
      if (response.success) {
        setSyncSuccess(true);
        setTimeout(() => setSyncSuccess(null), 3000);
      } else {
        setSyncSuccess(false);
        setTimeout(() => setSyncSuccess(null), 3000);
      }
    } catch (err) {
      console.error('Error syncing to Google:', err);
      setSyncSuccess(false);
      setTimeout(() => setSyncSuccess(null), 3000);
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error || !workPackage) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">{error || 'Work package not found'}</Typography>
        <Button
          onClick={() => navigate(main_app_routes.app.openProjects.workpackages.root)}
          sx={{ mt: 2 }}
        >
          Back to Work Packages
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      {/* Breadcrumbs */}
      <CustomBreadcrumbs
        heading=""
        links={[
          { name: 'OpenProject', href: main_app_routes.app.openProjects.projects.root },
          { name: 'Work Packages', href: main_app_routes.app.openProjects.workpackages.root },
          { name: workPackage.subject },
        ]}
        sx={{ mb: 3 }}
      />

      {/* Header */}
      <Card sx={{ mb: 3 }}>
        <Box sx={{ p: 3 }}>
          <Stack direction="row" spacing={2} alignItems="flex-start" justifyContent="space-between">
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
                <IconButton
                  onClick={() => navigate(main_app_routes.app.openProjects.workpackages.root)}
                  size="small"
                  sx={{ mr: -1 }}
                >
                  <ArrowBackIcon />
                </IconButton>
                <Typography variant="h4">{workPackage.subject}</Typography>
              </Stack>

              <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
                <Chip label={`#${workPackage.wp_number}`} size="small" variant="outlined" />
                {workPackage.type_name && (
                  <Chip label={workPackage.type_name} size="small" color="info" />
                )}
                {workPackage.status_name && (
                  <Chip label={workPackage.status_name} size="small" color="default" />
                )}
                {workPackage.priority_name && (
                  <Chip
                    label={workPackage.priority_name}
                    size="small"
                    color={
                      workPackage.priority_name?.toLowerCase().includes('high')
                        ? 'error'
                        : workPackage.priority_name?.toLowerCase().includes('low')
                          ? 'success'
                          : 'default'
                    }
                  />
                )}
              </Stack>
            </Box>

            <Stack direction="row" spacing={1}>
              <Tooltip title={syncSuccess === true ? 'Synced!' : syncSuccess === false ? 'Sync failed' : 'Sync to Google Tasks & Calendar'}>
                <Button
                  variant="outlined"
                  color={syncSuccess === true ? 'success' : syncSuccess === false ? 'error' : 'primary'}
                  startIcon={syncing ? <CircularProgress size={16} /> : <CloudSyncIcon />}
                  onClick={handleSyncToGoogle}
                  disabled={syncing}
                >
                  {syncing ? 'Syncing...' : 'Sync'}
                </Button>
              </Tooltip>
              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={() => setEditDialogOpen(true)}
              >
                Edit
              </Button>
              <Button
                variant="outlined"
                color="error"
                startIcon={<DeleteIcon />}
                onClick={handleDelete}
              >
                Delete
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Card>

      {/* Details Content */}
      <Card>
        <WorkPackageDetailsContent workPackage={workPackage} />
      </Card>

      {/* Edit Dialog */}
      {editDialogOpen && workPackage && workPackage.project && (
        <WorkPackageDialog
          open={editDialogOpen}
          workPackage={workPackage}
          project={workPackage.project}
          onClose={handleEditClose}
        />
      )}
    </Box>
  );
};

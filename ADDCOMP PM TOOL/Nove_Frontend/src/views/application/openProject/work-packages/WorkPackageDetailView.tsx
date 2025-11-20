import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  Tab,
  Tabs,
  Typography,
  CircularProgress,
  Button,
  Stack,
  Chip,
  IconButton,
  Breadcrumbs,
  Link as MuiLink,
} from '@mui/material';
import { Iconify } from 'src/components/iconify';
import openProjectService, { WorkPackage } from 'src/services/openProjectService';
import { WorkPackageDialog } from '../projects/dialogs/WorkPackageDialog';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

export const WorkPackageDetailView: React.FC = () => {
  const { wpUuid } = useParams<{ wpUuid: string }>();
  const navigate = useNavigate();
  
  const [workPackage, setWorkPackage] = useState<WorkPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState('overview');
  const [editDialogOpen, setEditDialogOpen] = useState(false);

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
    if (!workPackage || !window.confirm(`Are you sure you want to delete "${workPackage.subject}"?`)) {
      return;
    }

    try {
      await openProjectService.deleteWorkPackage(workPackage.wp_uuid);
      navigate(main_app_routes.app.openProjects.workPackages);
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

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !workPackage) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">{error || 'Work package not found'}</Typography>
        <Button onClick={() => navigate(main_app_routes.app.openProjects.workPackages)} sx={{ mt: 2 }}>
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
          { name: 'OpenProject', href: main_app_routes.app.openProjects.projectList },
          { name: 'Work Packages', href: main_app_routes.app.openProjects.workPackages },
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
                  onClick={() => navigate(main_app_routes.app.openProjects.workPackages)}
                  size="small"
                  sx={{ mr: -1 }}
                >
                  <ArrowBackIcon />
                </IconButton>
                <Typography variant="h4">{workPackage.subject}</Typography>
              </Stack>
              
              <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
                <Chip label={`#${workPackage.wp_number}`} size="small" variant="outlined" />
                {workPackage.type_name && <Chip label={workPackage.type_name} size="small" color="info" />}
                {workPackage.status_name && <Chip label={workPackage.status_name} size="small" color="default" />}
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

        {/* Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 3 }}>
          <Tabs value={currentTab} onChange={(e, newValue) => setCurrentTab(newValue)}>
            <Tab label="Overview" value="overview" />
            <Tab label="Activity" value="activity" />
            <Tab label="Relations" value="relations" />
            <Tab label="Watchers" value="watchers" />
            <Tab label="Files" value="files" />
          </Tabs>
        </Box>
      </Card>

      {/* Tab Content */}
      <Card>
        {currentTab === 'overview' && (
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Details</Typography>
            
            <Stack spacing={2}>
              {workPackage.description && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">Description</Typography>
                  <Typography>{workPackage.description}</Typography>
                </Box>
              )}
              
              <Stack direction="row" spacing={4} flexWrap="wrap">
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">Assignee</Typography>
                  <Typography>{workPackage.assigned_to_name || 'Unassigned'}</Typography>
                </Box>
                
                {workPackage.start_date && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">Start Date</Typography>
                    <Typography>{new Date(workPackage.start_date).toLocaleDateString()}</Typography>
                  </Box>
                )}
                
                {workPackage.due_date && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">Due Date</Typography>
                    <Typography>{new Date(workPackage.due_date).toLocaleDateString()}</Typography>
                  </Box>
                )}
              </Stack>

              <Stack direction="row" spacing={4} flexWrap="wrap">
                {workPackage.estimated_hours !== null && workPackage.estimated_hours !== undefined && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">Estimated Hours</Typography>
                    <Typography>{workPackage.estimated_hours}h</Typography>
                  </Box>
                )}
                
                {workPackage.remaining_hours !== null && workPackage.remaining_hours !== undefined && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">Remaining Hours</Typography>
                    <Typography>{workPackage.remaining_hours}h</Typography>
                  </Box>
                )}
                
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">Progress</Typography>
                  <Typography>{workPackage.done_ratio || 0}%</Typography>
                </Box>
              </Stack>

              {workPackage.project_name && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">Project</Typography>
                  <Typography>{workPackage.project_name}</Typography>
                </Box>
              )}
            </Stack>
          </Box>
        )}

        {currentTab === 'activity' && (
          <Box sx={{ p: 3 }}>
            <Typography variant="body2" color="text.secondary">
              Activity timeline coming in Phase 3.1
            </Typography>
          </Box>
        )}

        {currentTab === 'relations' && (
          <Box sx={{ p: 3 }}>
            <Typography variant="body2" color="text.secondary">
              Work package relations coming in Phase 3.2
            </Typography>
          </Box>
        )}

        {currentTab === 'watchers' && (
          <Box sx={{ p: 3 }}>
            <Typography variant="body2" color="text.secondary">
              Watchers list coming in Phase 3.3
            </Typography>
          </Box>
        )}

        {currentTab === 'files' && (
          <Box sx={{ p: 3 }}>
            <Typography variant="body2" color="text.secondary">
              File attachments coming in Phase 3.4
            </Typography>
          </Box>
        )}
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

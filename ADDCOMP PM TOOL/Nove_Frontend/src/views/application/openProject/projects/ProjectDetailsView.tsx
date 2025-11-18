import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  Typography,
  Button,
  Tab,
  CircularProgress,
  Alert,
  Chip,
  Grid,
  Breadcrumbs,
  Link
} from '@mui/material';
import {
  Edit as EditIcon,
  Archive as ArchiveIcon,
  ArrowBack as ArrowBackIcon,
  Home as HomeIcon,
  Folder as FolderIcon
} from '@mui/icons-material';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import { useTabs } from 'src/hooks/use-tabs';
import { CustomTabs } from 'src/components/custom-tabs';
import openProjectService, { Project } from 'src/services/openProjectService';
import { ProjectFormDialog } from './ProjectFormDialog';
import { ProjectOverviewTab } from './tabs/ProjectOverviewTab';
import { ProjectMembersTab } from './tabs/ProjectMembersTab';
import { ProjectSettingsTab } from './tabs/ProjectSettingsTab';

export const ProjectDetailsView: React.FC = () => {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const tabs = useTabs('overview');
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  useEffect(() => {
    if (uuid) {
      fetchProject();
    }
  }, [uuid]);

  const fetchProject = async () => {
    if (!uuid) return;

    try {
      setLoading(true);
      setError(null);
      const response = await openProjectService.getProjectByUuid(uuid);
      
      if (response.success) {
        setProject(response.data);
      } else {
        setError('Failed to fetch project');
      }
    } catch (err: any) {
      console.error('Error fetching project:', err);
      setError(err.response?.data?.error?.message || 'Failed to fetch project');
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = async () => {
    if (!project || !window.confirm(`Are you sure you want to archive "${project.name}"?`)) {
      return;
    }

    try {
      await openProjectService.archiveProject(project.project_uuid!);
      navigate('/openproject/projects');
    } catch (err: any) {
      console.error('Error archiving project:', err);
      setError(err.response?.data?.error?.message || 'Failed to archive project');
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'archived': return 'default';
      case 'on_hold': return 'warning';
      default: return 'default';
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !project) {
    return (
      <Box>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || 'Project not found'}
        </Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/openproject/projects')}
        >
          Back to Projects
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      {/* Breadcrumbs */}
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link
          component={RouterLink}
          to="/"
          sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
        >
          <HomeIcon sx={{ mr: 0.5, fontSize: 20 }} />
          Home
        </Link>
        <Link
          component={RouterLink}
          to="/openproject/projects"
          sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
        >
          <FolderIcon sx={{ mr: 0.5, fontSize: 20 }} />
          Projects
        </Link>
        <Typography color="text.primary">{project.name}</Typography>
      </Breadcrumbs>

      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              {project.name}
            </Typography>
            <Chip 
              label={project.status} 
              size="small" 
              color={getStatusColor(project.status) as any}
            />
            {project.is_public && (
              <Chip label="Public" size="small" variant="outlined" />
            )}
          </Box>
          <Typography variant="body2" color="text.secondary">
            {project.identifier}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<EditIcon />}
            onClick={() => setEditDialogOpen(true)}
          >
            Edit
          </Button>
          <Button
            variant="outlined"
            startIcon={<ArchiveIcon />}
            onClick={handleArchive}
          >
            Archive
          </Button>
        </Box>
      </Box>

      {/* Tabs */}
      <Card sx={{ mb: 3 }}>
        <CustomTabs
          value={tabs.value}
          onChange={tabs.onChange}
          variant="fullWidth"
          slotProps={{ tab: { px: 0 } }}
        >
          {[
            { value: 'overview', label: 'Overview' },
            { value: 'members', label: 'Members' },
            { value: 'settings', label: 'Settings' },
          ].map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </CustomTabs>
      </Card>

      {/* Tab Content */}
      {tabs.value === 'overview' && <ProjectOverviewTab project={project} onRefresh={fetchProject} />}
      {tabs.value === 'members' && <ProjectMembersTab project={project} onRefresh={fetchProject} />}
      {tabs.value === 'settings' && <ProjectSettingsTab project={project} onRefresh={fetchProject} />}

      {/* Edit Dialog */}
      <ProjectFormDialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        onSuccess={() => {
          setEditDialogOpen(false);
          fetchProject();
        }}
        project={project}
      />
    </Box>
  );
};

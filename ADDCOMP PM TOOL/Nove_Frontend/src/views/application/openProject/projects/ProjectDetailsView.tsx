import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Chip,
  Grid,
  Breadcrumbs,
  Link,
  Stack,
  ButtonBase,
} from '@mui/material';
import {
  Edit as EditIcon,
  Archive as ArchiveIcon,
  ArrowBack as ArrowBackIcon,
  Home as HomeIcon,
  Folder as FolderIcon,
  Dashboard as OverviewIcon,
  People as MembersIcon,
  Settings as SettingsIcon,
  Assignment as WorkPackageIcon,
  Checklist as TaskIcon,
  Timeline as GanttIcon,
  ViewKanban as BoardIcon,
  CalendarToday as TeamPlannerIcon,
  Forum as MeetingsIcon,
  Article as WikiIcon,
  Newspaper as NewsIcon,
} from '@mui/icons-material';
import { useParams, useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import { alpha } from '@mui/material/styles';
import { main_app_routes } from 'src/routes/paths';
import openProjectService, { Project } from 'src/services/openProjectService';
import { ProjectFormDialog } from './ProjectFormDialog';
import { ProjectOverviewTab } from './tabs/ProjectOverviewTab';
import { ProjectMembersTab } from './tabs/ProjectMembersTab';
import { ProjectSettingsTab } from './tabs/ProjectSettingsTab';
import { WorkPackagesTab } from './tabs/WorkPackagesTab';
import { WorkPackageGroupsTab } from './tabs/WorkPackageGroupsTab';
import { GanttTab } from './tabs/GanttTab';
import { BoardTab } from './tabs/BoardTab';
import { MeetingsTab } from './tabs/MeetingsTab';
import { NewsTab } from './tabs/NewsTab';
import { WikiTab } from './tabs/WikiTab';
import { ProjectFilesTab } from './tabs/ProjectFilesTab';
import AttachFileIcon from '@mui/icons-material/AttachFile';

type TabType =
  | 'overview'
  | 'workpackagegroups'
  | 'tasks'
  | 'files'
  | 'gantt'
  | 'board'
  | 'meetings'
  | 'news'
  | 'wiki'
  | 'members'
  | 'settings';

export interface ProjectDetailsViewProps {
  mode?: 'page' | 'drawer';
  projectUuid?: string;
  onClose?: () => void;
  onRefresh?: () => void;
}

export const ProjectDetailsView: React.FC<ProjectDetailsViewProps> = ({ 
  mode = 'page', 
  projectUuid: propUuid, 
  onClose,
  onRefresh 
}) => {
  const { uuid: routeUuid } = useParams<{ uuid: string }>();
  const uuid = propUuid || routeUuid;
  const navigate = useNavigate();
  const location = useLocation();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [drawerActiveTab, setDrawerActiveTab] = useState<TabType>('overview');

  // Determine active tab from URL for page mode, or from state for drawer mode
  const activeTab = useMemo((): TabType => {
    if (mode === 'drawer') {
      return drawerActiveTab;
    }
    const pathname = location.pathname;
    if (pathname.endsWith('/workpackagegroups')) return 'workpackagegroups';
    if (pathname.endsWith('/tasks')) return 'tasks';
    if (pathname.endsWith('/files')) return 'files';
    if (pathname.endsWith('/gantt')) return 'gantt';
    if (pathname.endsWith('/board')) return 'board';
    if (pathname.endsWith('/meetings')) return 'meetings';
    if (pathname.endsWith('/news')) return 'news';
    if (pathname.endsWith('/wiki')) return 'wiki';
    if (pathname.endsWith('/members')) return 'members';
    if (pathname.endsWith('/settings')) return 'settings';
    return 'overview';
  }, [mode, drawerActiveTab, location.pathname]);

  const handleTabChange = (tab: TabType) => {
    if (mode === 'drawer') {
      setDrawerActiveTab(tab);
    } else {
      navigate(`/openProjects/${uuid}/${tab === 'overview' ? 'overview' : tab}`);
    }
  };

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
      if (mode === 'drawer') {
        onRefresh?.();
        onClose?.();
      } else {
        navigate('/openproject/projects');
      }
    } catch (err: any) {
      console.error('Error archiving project:', err);
      setError(err.response?.data?.error?.message || 'Failed to archive project');
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'archived':
        return 'default';
      case 'on_hold':
        return 'warning';
      default:
        return 'default';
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
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/openproject/projects')}>
          Back to Projects
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: mode === 'drawer' ? 2 : 3 }}>
      {/* Breadcrumbs - Hidden in drawer mode */}
      {mode !== 'drawer' && (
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
      )}

      {/* Header */}
      <Box
        sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}
      >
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
            {project.is_public && <Chip label="Public" size="small" variant="outlined" />}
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
          <Button variant="outlined" startIcon={<ArchiveIcon />} onClick={handleArchive}>
            Archive
          </Button>
        </Box>
      </Box>

      {/* Horizontal Navigation Tabs */}
      <Box
        sx={{
          borderBottom: 1,
          borderColor: 'divider',
          mb: 3,
          bgcolor: 'background.paper',
        }}
      >
        <Stack
          direction="row"
          spacing={0}
          sx={{
            px: 2,
            minHeight: 48,
            alignItems: 'center',
            overflowX: 'auto',
            '&::-webkit-scrollbar': {
              height: 4,
            },
            '&::-webkit-scrollbar-thumb': {
              backgroundColor: 'rgba(0,0,0,0.2)',
              borderRadius: 2,
            },
          }}
        >
          <NavTab
            icon={<OverviewIcon />}
            label="Overview"
            active={activeTab === 'overview'}
            onClick={() => handleTabChange('overview')}
          />
          <NavTab
            icon={<WorkPackageIcon />}
            label="Work Package Groups"
            active={activeTab === 'workpackagegroups'}
            onClick={() => handleTabChange('workpackagegroups')}
          />
          <NavTab
            icon={<TaskIcon />}
            label="Tasks"
            active={activeTab === 'tasks'}
            onClick={() => handleTabChange('tasks')}
          />
          <NavTab
            icon={<AttachFileIcon />}
            label="Files"
            active={activeTab === 'files'}
            onClick={() => handleTabChange('files')}
          />
          <NavTab
            icon={<MembersIcon />}
            label="Members"
            active={activeTab === 'members'}
            onClick={() => handleTabChange('members')}
          />
          <NavTab
            icon={<SettingsIcon />}
            label="Settings"
            active={activeTab === 'settings'}
            onClick={() => handleTabChange('settings')}
          />
        </Stack>
      </Box>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <ProjectOverviewTab project={project} onRefresh={fetchProject} />
      )}
      {activeTab === 'workpackagegroups' && <WorkPackageGroupsTab project={project} />}
      {activeTab === 'tasks' && <WorkPackagesTab project={project} />}
      {activeTab === 'files' && project.id && (
        <Card sx={{ p: 3 }}>
          <ProjectFilesTab
            containerType="project"
            containerId={project.id}
            containerUuid={project.project_uuid}
            onRefresh={fetchProject}
          />
        </Card>
      )}
      {activeTab === 'members' && <ProjectMembersTab project={project} onRefresh={fetchProject} />}
      {activeTab === 'settings' && (
        <ProjectSettingsTab project={project} onRefresh={fetchProject} />
      )}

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

interface NavTabProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}

const NavTab: React.FC<NavTabProps> = ({ icon, label, active, onClick }) => {
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        px: 2,
        py: 1.5,
        minHeight: 48,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        borderRadius: 0,
        position: 'relative',
        color: active ? 'primary.main' : 'text.secondary',
        fontWeight: active ? 600 : 400,
        fontSize: '0.875rem',
        transition: 'all 0.2s',
        '&:hover': {
          color: 'primary.main',
          bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
        },
        '&::after': active
          ? {
              content: '""',
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 2,
              bgcolor: 'primary.main',
            }
          : {},
        '& .MuiSvgIcon-root': {
          fontSize: 20,
        },
      }}
    >
      {icon}
      <Typography variant="body2" sx={{ fontWeight: 'inherit' }}>
        {label}
      </Typography>
    </ButtonBase>
  );
};

import React, { useState, useEffect } from 'react';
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

type TabType = 'overview' | 'workpackages' | 'gantt' | 'board' | 'team-planner' | 'meetings' | 'news' | 'wiki' | 'members' | 'settings';

export const ProjectDetailsView: React.FC = () => {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  
  // Determine active tab from URL
  const getActiveTab = (): TabType => {
    const pathname = location.pathname;
    if (pathname.endsWith('/workpackages')) return 'workpackages';
    if (pathname.endsWith('/gantt')) return 'gantt';
    if (pathname.endsWith('/board')) return 'board';
    if (pathname.endsWith('/team-planner')) return 'team-planner';
    if (pathname.endsWith('/meetings')) return 'meetings';
    if (pathname.endsWith('/news')) return 'news';
    if (pathname.endsWith('/wiki')) return 'wiki';
    if (pathname.endsWith('/members')) return 'members';
    if (pathname.endsWith('/settings')) return 'settings';
    return 'overview';
  };
  
  const activeTab = getActiveTab();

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
            onClick={() => navigate(`/openProjects/${uuid}/overview`)}
          />
          <NavTab
            icon={<WorkPackageIcon />}
            label="Work Packages"
            active={activeTab === 'workpackages'}
            onClick={() => navigate(`/openProjects/${uuid}/workpackages`)}
          />
          <NavTab
            icon={<GanttIcon />}
            label="Gantt"
            active={activeTab === 'gantt'}
            onClick={() => navigate(`/openProjects/${uuid}/gantt`)}
          />
          <NavTab
            icon={<BoardIcon />}
            label="Board"
            active={activeTab === 'board'}
            onClick={() => navigate(`/openProjects/${uuid}/board`)}
          />
          <NavTab
            icon={<TeamPlannerIcon />}
            label="Team Planner"
            active={activeTab === 'team-planner'}
            onClick={() => navigate(`/openProjects/${uuid}/team-planner`)}
          />
          <NavTab
            icon={<MeetingsIcon />}
            label="Meetings"
            active={activeTab === 'meetings'}
            onClick={() => navigate(`/openProjects/${uuid}/meetings`)}
          />
          <NavTab
            icon={<NewsIcon />}
            label="News"
            active={activeTab === 'news'}
            onClick={() => navigate(`/openProjects/${uuid}/news`)}
          />
          <NavTab
            icon={<WikiIcon />}
            label="Wiki"
            active={activeTab === 'wiki'}
            onClick={() => navigate(`/openProjects/${uuid}/wiki`)}
          />
          <NavTab
            icon={<MembersIcon />}
            label="Members"
            active={activeTab === 'members'}
            onClick={() => navigate(`/openProjects/${uuid}/members`)}
          />
          <NavTab
            icon={<SettingsIcon />}
            label="Settings"
            active={activeTab === 'settings'}
            onClick={() => navigate(`/openProjects/${uuid}/settings`)}
          />
        </Stack>
      </Box>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <ProjectOverviewTab project={project} onRefresh={fetchProject} />
      )}
      {activeTab === 'workpackages' && (
        <Box>
          <Typography variant="h6">Work Packages</Typography>
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            Work packages view coming soon...
          </Typography>
        </Box>
      )}
      {activeTab === 'gantt' && (
        <Box>
          <Typography variant="h6">Gantt Chart</Typography>
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            Gantt chart view coming soon...
          </Typography>
        </Box>
      )}
      {activeTab === 'board' && (
        <Box>
          <Typography variant="h6">Board</Typography>
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            Board view coming soon...
          </Typography>
        </Box>
      )}
      {activeTab === 'team-planner' && (
        <Box>
          <Typography variant="h6">Team Planner</Typography>
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            Team planner view coming soon...
          </Typography>
        </Box>
      )}
      {activeTab === 'meetings' && (
        <Box>
          <Typography variant="h6">Meetings</Typography>
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            Meetings view coming soon...
          </Typography>
        </Box>
      )}
      {activeTab === 'news' && (
        <Box>
          <Typography variant="h6">News</Typography>
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            News view coming soon...
          </Typography>
        </Box>
      )}
      {activeTab === 'wiki' && (
        <Box>
          <Typography variant="h6">Wiki</Typography>
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            Wiki view coming soon...
          </Typography>
        </Box>
      )}
      {activeTab === 'members' && (
        <ProjectMembersTab project={project} onRefresh={fetchProject} />
      )}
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

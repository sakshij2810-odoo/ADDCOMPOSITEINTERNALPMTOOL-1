import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  TextField,
  InputAdornment,
  CircularProgress,
  Alert,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Tabs,
  Tab,
  Select,
  FormControl,
  InputLabel
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Folder as FolderIcon,
  MoreVert as MoreVertIcon,
  Archive as ArchiveIcon,
  Visibility as VisibilityIcon,
  FilterList as FilterListIcon,
  Sort as SortIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import openProjectService, { Project } from 'src/services/openProjectService';
import { ProjectFormDialog } from './ProjectFormDialog';

export const ProjectsListView: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_desc');

  useEffect(() => {
    fetchProjects();
  }, [tabValue, statusFilter, sortBy]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchProjects();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await openProjectService.getProjects({ 
        search: search || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        my_projects: tabValue === 1 ? 'true' : undefined,
        sort_by: sortBy
      });
      
      if (response.success) {
        setProjects(response.data);
      } else {
        setError('Failed to fetch projects');
      }
    } catch (err: any) {
      console.error('Error fetching projects:', err);
      setError(err.response?.data?.error?.message || 'Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, project: Project) => {
    setAnchorEl(event.currentTarget);
    setSelectedProject(project);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedProject(null);
  };

  const handleCreateProject = () => {
    setEditingProject(null);
    setFormOpen(true);
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setFormOpen(true);
    handleMenuClose();
  };

  const handleViewProject = (project: Project) => {
    navigate(`/openproject/projects/${project.project_uuid}`);
    handleMenuClose();
  };

  const handleArchiveProject = async (project: Project) => {
    if (!window.confirm(`Are you sure you want to archive "${project.name}"?`)) {
      return;
    }

    try {
      await openProjectService.archiveProject(project.project_uuid!);
      fetchProjects();
      handleMenuClose();
    } catch (err: any) {
      console.error('Error archiving project:', err);
      setError(err.response?.data?.error?.message || 'Failed to archive project');
    }
  };

  const handleDeleteProject = async (project: Project) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${project.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await openProjectService.deleteProject(project.project_uuid!);
      fetchProjects();
      handleMenuClose();
    } catch (err: any) {
      console.error('Error deleting project:', err);
      setError(err.response?.data?.error?.message || 'Failed to delete project');
    }
  };

  const handleFormSuccess = () => {
    setFormOpen(false);
    setEditingProject(null);
    fetchProjects();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'archived': return 'default';
      case 'on_hold': return 'warning';
      default: return 'default';
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          Projects
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreateProject}
        >
          New Project
        </Button>
      </Box>

      <Card sx={{ mb: 3 }}>
        <Tabs 
          value={tabValue} 
          onChange={(_, newValue) => setTabValue(newValue)}
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="All Projects" />
          <Tab label="My Projects" />
        </Tabs>

        <Box sx={{ p: 2, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flexGrow: 1, minWidth: 200 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
            size="small"
          />

          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Status</InputLabel>
            <Select
              value={statusFilter}
              label="Status"
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="all">All Status</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="archived">Archived</MenuItem>
              <MenuItem value="on_hold">On Hold</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Sort By</InputLabel>
            <Select
              value={sortBy}
              label="Sort By"
              onChange={(e) => setSortBy(e.target.value)}
            >
              <MenuItem value="created_desc">Newest First</MenuItem>
              <MenuItem value="created_asc">Oldest First</MenuItem>
              <MenuItem value="name_asc">Name (A-Z)</MenuItem>
              <MenuItem value="name_desc">Name (Z-A)</MenuItem>
              <MenuItem value="identifier_asc">Identifier (A-Z)</MenuItem>
              <MenuItem value="identifier_desc">Identifier (Z-A)</MenuItem>
              <MenuItem value="updated_desc">Recently Updated</MenuItem>
              <MenuItem value="updated_asc">Least Recently Updated</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Card>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Project</TableCell>
                  <TableCell>Identifier</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Progress</TableCell>
                  <TableCell align="center">Members</TableCell>
                  <TableCell align="center">Work Packages</TableCell>
                  <TableCell>Created By</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {projects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                      <FolderIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
                      <Typography variant="h6" color="text.secondary">
                        No projects found
                      </Typography>
                      <Typography variant="body2" color="text.disabled" sx={{ mt: 1 }}>
                        Create your first project to get started
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  projects.map((project) => (
                    <TableRow key={project.project_uuid} hover>
                      <TableCell>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          {project.name}
                        </Typography>
                        {project.description && (
                          <Typography variant="caption" color="text.secondary" noWrap>
                            {project.description.substring(0, 60)}
                            {project.description.length > 60 && '...'}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={project.identifier || project.name} 
                          size="small" 
                          variant={project.identifier ? "outlined" : "filled"}
                          sx={!project.identifier ? { opacity: 0.6, fontStyle: 'italic' } : {}}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={project.status} 
                          size="small" 
                          color={getStatusColor(project.status) as any}
                        />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box
                            sx={{
                              width: 60,
                              height: 6,
                              backgroundColor: 'grey.200',
                              borderRadius: 1,
                              overflow: 'hidden',
                            }}
                          >
                            <Box
                              sx={{
                                width: `${project.progress}%`,
                                height: '100%',
                                backgroundColor: 'primary.main',
                              }}
                            />
                          </Box>
                          <Typography variant="caption">{project.progress}%</Typography>
                        </Box>
                      </TableCell>
                      <TableCell align="center">
                        <Chip label={project.members_count} size="small" />
                      </TableCell>
                      <TableCell align="center">
                        <Chip label={project.work_packages_count} size="small" />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{project.created_by_name}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {new Date(project.create_ts).toLocaleDateString()}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <IconButton 
                          size="small" 
                          onClick={(e) => handleMenuOpen(e, project)}
                        >
                          <MoreVertIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => selectedProject && handleViewProject(selectedProject)}>
          <ListItemIcon>
            <VisibilityIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>View Details</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => selectedProject && handleEditProject(selectedProject)}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => selectedProject && handleArchiveProject(selectedProject)}>
          <ListItemIcon>
            <ArchiveIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Archive</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => selectedProject && handleDeleteProject(selectedProject)}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <ProjectFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSuccess={handleFormSuccess}
        project={editingProject}
      />
    </Box>
  );
};

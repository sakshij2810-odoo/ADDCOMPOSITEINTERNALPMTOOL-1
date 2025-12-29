import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  Container,
  Typography,
  Button,
  Stack,
  Chip,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Grid,
  FormControlLabel,
  Switch,
  Autocomplete,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { useNavigate, useParams } from 'react-router-dom';
import { clientAdminService } from 'src/services/clientAdminService';
import { openProjectService, Project } from 'src/services/openProjectService';

interface ClientDetail {
  client_uuid: string;
  email: string;
  company_name: string;
  contact_name: string;
  phone: string;
  is_active: boolean;
  last_login: string;
  created_at: string;
}

interface SharedResource {
  share_uuid: string;
  resource_type: string;
  resource_id: number;
  resource_name: string;
  display_name: string;
  view_type: string;
  show_progress: boolean;
  show_dates: boolean;
  show_task_names: boolean;
  show_assignees: boolean;
  show_subtasks: boolean;
  shared_at: string;
  shared_by_name: string;
  is_active: boolean;
}

export default function ClientDetailView() {
  const navigate = useNavigate();
  const { clientUuid } = useParams<{ clientUuid: string }>();
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [sharedResources, setSharedResources] = useState<SharedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [shareSettings, setShareSettings] = useState({
    display_name: '',
    show_progress: true,
    show_dates: true,
    show_task_names: true,
    show_assignees: false,
    show_subtasks: false,
  });
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState('');

  const fetchClientData = useCallback(async () => {
    if (!clientUuid) return;
    try {
      setLoading(true);
      const result = await clientAdminService.getClient(clientUuid);
      if (result.success) {
        setClient(result.data.client);
        setSharedResources(result.data.shared_resources);
      } else {
        setError(result.error?.message || 'Failed to fetch client');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch client');
    } finally {
      setLoading(false);
    }
  }, [clientUuid]);

  const fetchProjects = useCallback(async () => {
    try {
      const result = await openProjectService.getProjects({ limit: 100 });
      if (result.success) {
        setProjects(result.data);
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    }
  }, []);

  useEffect(() => {
    fetchClientData();
    fetchProjects();
  }, [fetchClientData, fetchProjects]);

  const handleShareProject = async () => {
    if (!selectedProject || !clientUuid) return;
    
    try {
      setShareLoading(true);
      setShareError('');
      
      const result = await clientAdminService.shareResource(clientUuid, {
        resource_type: 'project',
        resource_id: selectedProject.id || 0,
        resource_uuid: selectedProject.project_uuid,
        view_type: 'gantt',
        ...shareSettings,
      });
      
      if (result.success) {
        setShareDialogOpen(false);
        setSelectedProject(null);
        setShareSettings({
          display_name: '',
          show_progress: true,
          show_dates: true,
          show_task_names: true,
          show_assignees: false,
          show_subtasks: false,
        });
        fetchClientData();
      } else {
        setShareError(result.error?.message || 'Failed to share project');
      }
    } catch (err: any) {
      setShareError(err.response?.data?.error?.message || 'Failed to share project');
    } finally {
      setShareLoading(false);
    }
  };

  const handleRemoveShare = async (shareUuid: string) => {
    if (!window.confirm('Are you sure you want to remove this shared resource?')) return;
    
    try {
      await clientAdminService.removeShare(shareUuid);
      fetchClientData();
    } catch (err) {
      console.error('Failed to remove share:', err);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!client) {
    return (
      <Container maxWidth="xl">
        <Alert severity="error">Client not found</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
        <IconButton onClick={() => navigate('/management/clients')}>
          <Icon icon="eva:arrow-back-outline" />
        </IconButton>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" sx={{ fontWeight: 600 }}>
            {client.company_name || client.email}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Client Portal Account
          </Typography>
        </Box>
        <Chip
          label={client.is_active ? 'Active' : 'Inactive'}
          color={client.is_active ? 'success' : 'default'}
        />
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Client Information
            </Typography>
            <Stack spacing={2}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Email
                </Typography>
                <Typography variant="body2">{client.email}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Company
                </Typography>
                <Typography variant="body2">{client.company_name || '-'}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Contact Name
                </Typography>
                <Typography variant="body2">{client.contact_name || '-'}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Phone
                </Typography>
                <Typography variant="body2">{client.phone || '-'}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Last Login
                </Typography>
                <Typography variant="body2">
                  {client.last_login ? new Date(client.last_login).toLocaleString() : 'Never'}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Created
                </Typography>
                <Typography variant="body2">
                  {new Date(client.created_at).toLocaleDateString()}
                </Typography>
              </Box>
            </Stack>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          <Card>
            <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="h6">Shared Resources</Typography>
              <Button
                variant="contained"
                size="small"
                startIcon={<Icon icon="eva:share-outline" />}
                onClick={() => setShareDialogOpen(true)}
              >
                Share Project
              </Button>
            </Box>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Resource</TableCell>
                    <TableCell>Visibility Settings</TableCell>
                    <TableCell>Shared</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sharedResources.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">
                          No resources shared with this client yet.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    sharedResources.map((resource) => (
                      <TableRow key={resource.share_uuid} hover>
                        <TableCell>
                          <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                              {resource.display_name || resource.resource_name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {resource.resource_type.replace(/_/g, ' ')}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                            {resource.show_progress && <Chip label="Progress" size="small" variant="outlined" />}
                            {resource.show_dates && <Chip label="Dates" size="small" variant="outlined" />}
                            {resource.show_task_names && <Chip label="Names" size="small" variant="outlined" />}
                            {resource.show_assignees && <Chip label="Assignees" size="small" variant="outlined" />}
                            {resource.show_subtasks && <Chip label="Subtasks" size="small" variant="outlined" />}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Box>
                            <Typography variant="body2">
                              {new Date(resource.shared_at).toLocaleDateString()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              by {resource.shared_by_name || 'Unknown'}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="right">
                          <Tooltip title="Remove Share">
                            <IconButton size="small" onClick={() => handleRemoveShare(resource.share_uuid)} color="error">
                              <Icon icon="eva:trash-2-outline" width={18} />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={shareDialogOpen} onClose={() => setShareDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Share Project with Client</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {shareError && (
              <Alert severity="error" onClose={() => setShareError('')}>
                {shareError}
              </Alert>
            )}
            
            <Autocomplete
              options={projects}
              getOptionLabel={(option) => option.name}
              value={selectedProject}
              onChange={(_, value) => setSelectedProject(value)}
              renderInput={(params) => (
                <TextField {...params} label="Select Project" required />
              )}
            />
            
            <TextField
              fullWidth
              label="Display Name (optional)"
              value={shareSettings.display_name}
              onChange={(e) => setShareSettings({ ...shareSettings, display_name: e.target.value })}
              helperText="Custom name shown to client instead of actual project name"
            />
            
            <Typography variant="subtitle2" sx={{ mt: 2 }}>
              Visibility Settings
            </Typography>
            
            <FormControlLabel
              control={
                <Switch
                  checked={shareSettings.show_progress}
                  onChange={(e) => setShareSettings({ ...shareSettings, show_progress: e.target.checked })}
                />
              }
              label="Show Progress Percentage"
            />
            
            <FormControlLabel
              control={
                <Switch
                  checked={shareSettings.show_dates}
                  onChange={(e) => setShareSettings({ ...shareSettings, show_dates: e.target.checked })}
                />
              }
              label="Show Start/End Dates"
            />
            
            <FormControlLabel
              control={
                <Switch
                  checked={shareSettings.show_task_names}
                  onChange={(e) => setShareSettings({ ...shareSettings, show_task_names: e.target.checked })}
                />
              }
              label="Show Task Names"
            />
            
            <FormControlLabel
              control={
                <Switch
                  checked={shareSettings.show_assignees}
                  onChange={(e) => setShareSettings({ ...shareSettings, show_assignees: e.target.checked })}
                />
              }
              label="Show Assignee Names"
            />
            
            <FormControlLabel
              control={
                <Switch
                  checked={shareSettings.show_subtasks}
                  onChange={(e) => setShareSettings({ ...shareSettings, show_subtasks: e.target.checked })}
                />
              }
              label="Show Subtasks"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShareDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleShareProject}
            disabled={shareLoading || !selectedProject}
          >
            {shareLoading ? 'Sharing...' : 'Share Project'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

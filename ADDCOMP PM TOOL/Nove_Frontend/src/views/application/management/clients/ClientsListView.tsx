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
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { useNavigate } from 'react-router-dom';
import { clientAdminService } from 'src/services/clientAdminService';

interface Client {
  id: number;
  client_uuid: string;
  email: string;
  company_name: string;
  contact_name: string;
  phone: string;
  is_active: boolean;
  last_login: string;
  created_at: string;
  created_by_name: string;
  shared_resources_count: number;
}

export default function ClientsListView() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [downloadingUuid, setDownloadingUuid] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    company_name: '',
    contact_name: '',
    phone: '',
  });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const fetchClients = useCallback(async () => {
    try {
      setLoading(true);
      const result = await clientAdminService.getClients();
      if (result.success) {
        setClients(result.data);
      } else {
        setError(result.error?.message || 'Failed to fetch clients');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch clients');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const handleCreateClient = async () => {
    if (!formData.email || !formData.password) {
      setFormError('Email and password are required');
      return;
    }

    try {
      setFormLoading(true);
      setFormError('');
      const result = await clientAdminService.createClient(formData);
      if (result.success) {
        setCreateDialogOpen(false);
        setFormData({ email: '', password: '', company_name: '', contact_name: '', phone: '' });
        fetchClients();
      } else {
        setFormError(result.error?.message || 'Failed to create client');
      }
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || 'Failed to create client');
    } finally {
      setFormLoading(false);
    }
  };

  const handleToggleActive = async (client: Client) => {
    try {
      await clientAdminService.updateClient(client.client_uuid, { is_active: !client.is_active });
      fetchClients();
    } catch (err) {
      console.error('Failed to toggle client status:', err);
    }
  };

  const handleDownloadHtml = async (client: Client) => {
    try {
      setDownloadingUuid(client.client_uuid);
      const safeName = (client.company_name || client.email || 'client').replace(/[^a-zA-Z0-9]/g, '_');
      await clientAdminService.downloadOfflineHtml(client.client_uuid, `portal_${safeName}.html`);
    } catch (err) {
      console.error('Failed to download offline portal:', err);
    } finally {
      setDownloadingUuid(null);
    }
  };

  const handleDeleteClient = async (client: Client) => {
    if (!window.confirm(`Are you sure you want to delete client "${client.company_name || client.email}"?`)) {
      return;
    }
    try {
      await clientAdminService.deleteClient(client.client_uuid);
      fetchClients();
    } catch (err) {
      console.error('Failed to delete client:', err);
    }
  };

  return (
    <Container maxWidth="xl">
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 600 }}>
            Client Portal Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage external client accounts and their access to project information
          </Typography>
        </Box>
        <Stack direction="row" spacing={2}>
          <Button
            variant="outlined"
            startIcon={<Icon icon="eva:external-link-fill" />}
            onClick={() => window.open('/portal', '_blank')}
          >
            Open Client Portal
          </Button>
          <Button
            variant="contained"
            startIcon={<Icon icon="eva:plus-fill" />}
            onClick={() => setCreateDialogOpen(true)}
          >
            Add Client
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Company</TableCell>
                <TableCell>Contact</TableCell>
                <TableCell>Shared Resources</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Last Login</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <CircularProgress size={32} />
                  </TableCell>
                </TableRow>
              ) : clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">
                      No clients found. Add a client to share project information externally.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                clients.map((client) => (
                  <TableRow key={client.client_uuid} hover>
                    <TableCell>
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          {client.company_name || '-'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {client.email}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>{client.contact_name || '-'}</TableCell>
                    <TableCell>
                      <Chip
                        label={client.shared_resources_count || 0}
                        size="small"
                        color={client.shared_resources_count > 0 ? 'primary' : 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={client.is_active ? 'Active' : 'Inactive'}
                        size="small"
                        color={client.is_active ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      {client.last_login ? new Date(client.last_login).toLocaleDateString() : 'Never'}
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Tooltip title="View Details">
                          <IconButton
                            size="small"
                            onClick={() => navigate(`/management/clients/${client.client_uuid}`)}
                          >
                            <Icon icon="eva:eye-outline" width={18} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Download Offline Portal">
                          <IconButton
                            size="small"
                            onClick={() => handleDownloadHtml(client)}
                            disabled={downloadingUuid === client.client_uuid}
                          >
                            {downloadingUuid === client.client_uuid
                              ? <CircularProgress size={16} />
                              : <Icon icon="eva:download-outline" width={18} />}
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={client.is_active ? 'Deactivate' : 'Activate'}>
                          <IconButton size="small" onClick={() => handleToggleActive(client)}>
                            <Icon
                              icon={client.is_active ? 'eva:toggle-right-fill' : 'eva:toggle-left-outline'}
                              width={18}
                              color={client.is_active ? '#36B37E' : '#ccc'}
                            />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => handleDeleteClient(client)} color="error">
                            <Icon icon="eva:trash-2-outline" width={18} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Client</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {formError && (
              <Alert severity="error" onClose={() => setFormError('')}>
                {formError}
              </Alert>
            )}
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                      <Icon icon={showPassword ? 'eva:eye-fill' : 'eva:eye-off-fill'} />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              label="Company Name"
              value={formData.company_name}
              onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
            />
            <TextField
              fullWidth
              label="Contact Name"
              value={formData.contact_name}
              onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
            />
            <TextField
              fullWidth
              label="Phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateClient} disabled={formLoading}>
            {formLoading ? 'Creating...' : 'Create Client'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

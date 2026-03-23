import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Alert,
  TextField,
  FormControlLabel,
  Switch,
  Typography,
  Autocomplete,
  CircularProgress,
  Box,
} from '@mui/material';
import { clientAdminService } from 'src/services/clientAdminService';

interface ClientAccount {
  client_uuid: string;
  email: string;
  company_name: string;
  contact_name: string;
}

interface ShareResourceDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  resourceType: 'project' | 'work_package_group' | 'work_package' | 'task' | 'sub_task';
  resourceUuid: string;
  resourceName: string;
  resourceId?: number;
}

export function ShareResourceDialog({
  open,
  onClose,
  onSuccess,
  resourceType,
  resourceUuid,
  resourceName,
  resourceId,
}: ShareResourceDialogProps) {
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [selectedClient, setSelectedClient] = useState<ClientAccount | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchingClients, setFetchingClients] = useState(false);
  const [error, setError] = useState('');
  const [shareSettings, setShareSettings] = useState({
    display_name: '',
    show_progress: true,
    show_dates: true,
    show_task_names: true,
    show_assignees: false,
    show_subtasks: false,
  });

  const fetchClients = useCallback(async () => {
    try {
      setFetchingClients(true);
      const result = await clientAdminService.getClients();
      if (result.success) {
        setClients(result.data.filter((c: ClientAccount) => c.client_uuid));
      }
    } catch (err) {
      console.error('Failed to fetch clients:', err);
    } finally {
      setFetchingClients(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchClients();
      setShareSettings({
        display_name: '',
        show_progress: true,
        show_dates: true,
        show_task_names: true,
        show_assignees: false,
        show_subtasks: false,
      });
      setSelectedClient(null);
      setError('');
    }
  }, [open, fetchClients]);

  const handleShare = async () => {
    if (!selectedClient) return;

    try {
      setLoading(true);
      setError('');

      const result = await clientAdminService.shareResource(selectedClient.client_uuid, {
        resource_type: resourceType,
        resource_id: resourceId || 0,
        resource_uuid: resourceUuid,
        view_type: 'gantt',
        ...shareSettings,
      });

      if (result.success) {
        onClose();
        onSuccess?.();
      } else {
        setError(result.error?.message || 'Failed to share resource');
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to share resource');
    } finally {
      setLoading(false);
    }
  };

  const getResourceTypeLabel = () => {
    switch (resourceType) {
      case 'project': return 'Project';
      case 'work_package_group': return 'Work Package';
      case 'work_package': return 'Work Package';
      case 'task': return 'Task';
      case 'sub_task': return 'Sub-Task';
      default: return 'Resource';
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Share {getResourceTypeLabel()} with Client</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          {error && (
            <Alert severity="error" onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Sharing {getResourceTypeLabel()}:
            </Typography>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              {resourceName}
            </Typography>
          </Box>

          <Autocomplete
            options={clients}
            getOptionLabel={(option) => `${option.company_name || option.email} ${option.contact_name ? `(${option.contact_name})` : ''}`}
            value={selectedClient}
            onChange={(_, value) => setSelectedClient(value)}
            loading={fetchingClients}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Select Client"
                required
                InputProps={{
                  ...params.InputProps,
                  endAdornment: (
                    <>
                      {fetchingClients ? <CircularProgress color="inherit" size={20} /> : null}
                      {params.InputProps.endAdornment}
                    </>
                  ),
                }}
              />
            )}
          />

          <TextField
            fullWidth
            label="Display Name (optional)"
            value={shareSettings.display_name}
            onChange={(e) => setShareSettings({ ...shareSettings, display_name: e.target.value })}
            helperText="Custom name shown to client instead of actual name"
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
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={handleShare}
          disabled={loading || !selectedClient}
        >
          {loading ? 'Sharing...' : `Share ${getResourceTypeLabel()}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

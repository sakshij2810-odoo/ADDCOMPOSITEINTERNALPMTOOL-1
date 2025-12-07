import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Grid,
  FormControlLabel,
  Switch,
  MenuItem,
  Alert,
  CircularProgress,
  Autocomplete,
  Chip,
  Box,
  Avatar,
  Typography
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { MuiDatePicker } from 'src/mui-components/FormHooks/MuiDatePicker';
import openProjectService, { Project } from 'src/services/openProjectService';
import axios from 'src/utils/axios';

const stringToColor = (string: string) => {
  let hash = 0;
  for (let i = 0; i < string.length; i++) {
    hash = string.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = '#';
  for (let i = 0; i < 3; i++) {
    const value = (hash >> (i * 8)) & 0xff;
    color += `00${value.toString(16)}`.slice(-2);
  }
  return color;
};

interface UserOption {
  user_uuid: string;
  full_name: string;
  email: string;
  photo?: string;
}

interface ProjectFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  project?: Project | null;
}

export const ProjectFormDialog: React.FC<ProjectFormDialogProps> = ({
  open,
  onClose,
  onSuccess,
  project
}) => {
  const [formData, setFormData] = useState({
    name: '',
    identifier: '',
    description: '',
    status: 'active' as 'active' | 'archived' | 'on_hold',
    is_public: false,
    start_date: '',
    due_date: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<UserOption[]>([]);
  const [userOptions, setUserOptions] = useState<UserOption[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  useEffect(() => {
    if (open && !project) {
      fetchUsers();
    }
  }, [open, project]);

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const response = await axios.get('/api/v1/users?status=ACTIVE');
      if (response.data?.success && Array.isArray(response.data.data)) {
        const users: UserOption[] = response.data.data.map((user: any) => ({
          user_uuid: user.user_uuid,
          full_name: user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim(),
          email: user.email || user.personal_email || '',
          photo: user.photo
        }));
        setUserOptions(users);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    if (project) {
      setFormData({
        name: project.name || '',
        identifier: project.identifier || '',
        description: project.description || '',
        status: project.status || 'active',
        is_public: project.is_public || false,
        start_date: project.start_date || '',
        due_date: project.due_date || '',
      });
      setSelectedMembers([]);
    } else {
      setFormData({
        name: '',
        identifier: '',
        description: '',
        status: 'active',
        is_public: false,
        start_date: '',
        due_date: '',
      });
      setSelectedMembers([]);
    }
    setError(null);
  }, [project, open]);

  const handleChange = (field: string) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData({
      ...formData,
      [field]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
    });
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.identifier) {
      setError('Name and identifier are required');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      if (project?.project_uuid) {
        await openProjectService.updateProject(project.project_uuid, formData);
      } else {
        const memberEmails = selectedMembers.map(m => m.email).filter(Boolean);
        const memberUuids = selectedMembers.map(m => m.user_uuid);
        await openProjectService.createProject({
          ...formData,
          member_emails: memberEmails,
          member_uuids: memberUuids
        });
      }

      onSuccess();
    } catch (err: any) {
      console.error('Error saving project:', err);
      setError(err.response?.data?.error?.message || 'Failed to save project');
    } finally {
      setLoading(false);
    }
  };

  const generateIdentifier = () => {
    const identifier = formData.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 20);
    setFormData({ ...formData, identifier });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {project ? 'Edit Project' : 'Create New Project'}
      </DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Project Name"
              required
              value={formData.name}
              onChange={handleChange('name')}
              onBlur={() => {
                if (formData.name && !formData.identifier) {
                  generateIdentifier();
                }
              }}
            />
          </Grid>

          <Grid item xs={12} sm={8}>
            <TextField
              fullWidth
              label="Identifier"
              required
              value={formData.identifier}
              onChange={handleChange('identifier')}
              helperText="Unique URL-safe identifier (e.g., my-project)"
            />
          </Grid>

          <Grid item xs={12} sm={4}>
            <Button
              fullWidth
              variant="outlined"
              onClick={generateIdentifier}
              sx={{ height: 56 }}
            >
              Generate from Name
            </Button>
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Description"
              multiline
              rows={3}
              value={formData.description}
              onChange={handleChange('description')}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Status"
              value={formData.status}
              onChange={handleChange('status')}
            >
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="on_hold">On Hold</MenuItem>
              <MenuItem value="archived">Archived</MenuItem>
            </TextField>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Switch
                  checked={formData.is_public}
                  onChange={handleChange('is_public')}
                />
              }
              label="Public Project"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <MuiDatePicker
                name="start_date"
                label="Start Date"
                value={formData.start_date || null}
                onChange={(value) => setFormData({ ...formData, start_date: value ? value.split('T')[0] : '' })}
                format="YYYY-MM-DD"
                formattedOutput
                slotProps={{
                  textField: {
                    fullWidth: true,
                    size: 'medium',
                  }
                }}
              />
            </LocalizationProvider>
          </Grid>

          <Grid item xs={12} sm={6}>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <MuiDatePicker
                name="due_date"
                label="Due Date"
                value={formData.due_date || null}
                onChange={(value) => setFormData({ ...formData, due_date: value ? value.split('T')[0] : '' })}
                format="YYYY-MM-DD"
                formattedOutput
                slotProps={{
                  textField: {
                    fullWidth: true,
                    size: 'medium',
                  }
                }}
              />
            </LocalizationProvider>
          </Grid>

          {!project && (
            <Grid item xs={12}>
              <Autocomplete
                multiple
                options={userOptions}
                loading={usersLoading}
                value={selectedMembers}
                onChange={(_, newValue) => setSelectedMembers(newValue)}
                getOptionLabel={(option) => option.full_name || option.email}
                isOptionEqualToValue={(option, value) => option.user_uuid === value.user_uuid}
                renderOption={(props, option) => (
                  <Box component="li" {...props} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar
                      src={option.photo}
                      sx={{
                        width: 32,
                        height: 32,
                        bgcolor: option.photo ? undefined : stringToColor(option.full_name || option.email),
                        fontSize: '0.875rem'
                      }}
                    >
                      {!option.photo && (option.full_name || option.email || '?').charAt(0).toUpperCase()}
                    </Avatar>
                    <Box>
                      <Typography variant="body2">{option.full_name}</Typography>
                      <Typography variant="caption" color="text.secondary">{option.email}</Typography>
                    </Box>
                  </Box>
                )}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => {
                    const { key, ...chipProps } = getTagProps({ index });
                    return (
                      <Chip
                        key={key}
                        {...chipProps}
                        avatar={
                          <Avatar
                            src={option.photo}
                            sx={{
                              bgcolor: option.photo ? undefined : stringToColor(option.full_name || option.email)
                            }}
                          >
                            {!option.photo && (option.full_name || option.email || '?').charAt(0).toUpperCase()}
                          </Avatar>
                        }
                        label={option.full_name || option.email}
                        size="small"
                      />
                    );
                  })
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Project Members (Optional)"
                    placeholder="Select members to add..."
                    helperText="Members will be added to the project and Google Chat Space"
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {usersLoading ? <CircularProgress size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />
            </Grid>
          )}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          {project ? 'Update' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

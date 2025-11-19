import React, { useState } from 'react';
import {
  Box,
  Card,
  Typography,
  Grid,
  FormControlLabel,
  Switch,
  TextField,
  MenuItem,
  Button,
  Alert,
  CircularProgress
} from '@mui/material';
import { Save as SaveIcon } from '@mui/icons-material';
import openProjectService, { Project } from 'src/services/openProjectService';

interface ProjectSettingsTabProps {
  project: Project;
  onRefresh: () => void;
}

export const ProjectSettingsTab: React.FC<ProjectSettingsTabProps> = ({ project, onRefresh }) => {
  const [formData, setFormData] = useState({
    name: project.name || '',
    identifier: project.identifier || '',
    description: project.description || '',
    start_date: project.start_date ? new Date(project.start_date).toISOString().split('T')[0] : '',
    due_date: project.due_date ? new Date(project.due_date).toISOString().split('T')[0] : '',
    progress: project.progress || 0,
    is_public: project.is_public || false,
    status: project.status || 'active'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (field: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [field]: event.target.type === 'checkbox' 
        ? (event.target as HTMLInputElement).checked 
        : event.target.value,
    });
    setSuccess(false);
  };

  const handleSave = async () => {
    if (!project.project_uuid) return;

    try {
      setLoading(true);
      setError(null);
      setSuccess(false);

      // Prepare payload with proper type coercion and validation
      const payload: any = {
        name: formData.name,
        identifier: formData.identifier,
        description: formData.description,
        progress: Number(formData.progress) || 0,
        is_public: formData.is_public,
        status: formData.status,
      };

      // Only include dates if they have values (avoid empty strings)
      if (formData.start_date) {
        payload.start_date = formData.start_date;
      }
      if (formData.due_date) {
        payload.due_date = formData.due_date;
      }

      await openProjectService.updateProject(project.project_uuid, payload);
      
      setSuccess(true);
      onRefresh();
    } catch (err: any) {
      console.error('Error updating settings:', err);
      setError(err.response?.data?.error?.message || 'Failed to update settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          Settings updated successfully
        </Alert>
      )}

      <Card sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 3 }}>
          Project Settings
        </Typography>

        <Grid container spacing={3}>
          {/* Basic Information */}
          <Grid item xs={12}>
            <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
              Basic Information
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Project Name"
              value={formData.name}
              onChange={handleChange('name')}
              required
              helperText="The display name of the project"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Identifier"
              value={formData.identifier}
              onChange={handleChange('identifier')}
              helperText="URL-safe unique identifier (lowercase, hyphens)"
              inputProps={{ style: { fontFamily: 'monospace' } }}
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              rows={4}
              label="Description"
              value={formData.description}
              onChange={handleChange('description')}
              helperText="Detailed project description"
            />
          </Grid>

          {/* Dates & Progress */}
          <Grid item xs={12} sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
              Schedule & Progress
            </Typography>
          </Grid>

          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              type="date"
              label="Start Date"
              value={formData.start_date}
              onChange={handleChange('start_date')}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              type="date"
              label="Due Date"
              value={formData.due_date}
              onChange={handleChange('due_date')}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              type="number"
              label="Progress (%)"
              value={formData.progress}
              onChange={handleChange('progress')}
              inputProps={{ min: 0, max: 100 }}
              helperText={`${formData.progress}% complete`}
            />
          </Grid>

          {/* Status & Visibility */}
          <Grid item xs={12} sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
              Status & Visibility
            </Typography>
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
              label="Public Project (visible to all users)"
            />
          </Grid>

          {/* Actions */}
          <Grid item xs={12} sx={{ mt: 2 }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                variant="contained"
                startIcon={loading ? <CircularProgress size={20} /> : <SaveIcon />}
                onClick={handleSave}
                disabled={loading}
              >
                Save Changes
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Card>

      <Card sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, color: 'error.main' }}>
          Danger Zone
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Once you archive or delete a project, there is no going back. Please be certain.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="outlined" color="warning">
            Archive Project
          </Button>
          <Button variant="outlined" color="error">
            Delete Project
          </Button>
        </Box>
      </Card>
    </Box>
  );
};

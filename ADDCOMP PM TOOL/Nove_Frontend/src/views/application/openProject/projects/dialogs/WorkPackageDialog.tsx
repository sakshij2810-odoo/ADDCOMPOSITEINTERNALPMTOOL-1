import React, { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  CircularProgress,
  Alert,
  Box,
  Grid,
  MenuItem,
  Slider,
  Typography,
  Snackbar,
  SnackbarContent,
} from '@mui/material';
import { CheckCircle as CheckCircleIcon, Error as ErrorIcon } from '@mui/icons-material';
import openProjectService, { Project, WorkPackage } from 'src/services/openProjectService';
import { UsersAutoSearchByRole } from 'src/views/application/management/user-profiles/views/auto-search/UsersAutoSearchByRole';
import type { IUserProfile } from 'src/redux';
import { CustomDatePicker } from 'src/mui-components/formsComponents/CustomDatePicker';
import { MuiFormFields } from 'src/mui-components';

interface WorkPackageDialogProps {
  open: boolean;
  onClose: (success?: boolean) => void;
  project: Project;
  workPackage?: WorkPackage | null;
}

export const WorkPackageDialog: React.FC<WorkPackageDialogProps> = ({
  open,
  onClose,
  project,
  workPackage,
}) => {
  const isEditMode = Boolean(workPackage);

  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    type_id: '',
    status_id: '',
    priority_id: '',
    assigned_to_uuid: '',
    start_date: '',
    due_date: '',
    estimated_hours: '',
    remaining_hours: '',
    done_ratio: 0,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [types, setTypes] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [priorities, setPriorities] = useState<any[]>([]);
  const [toast, setToast] = useState<{ open: boolean; message: string; type: 'success' | 'error' }>({
    open: false,
    message: '',
    type: 'success',
  });

  useEffect(() => {
    if (open) {
      fetchMetadata();
      if (workPackage) {
        setFormData({
          subject: workPackage.subject || '',
          description: workPackage.description || '',
          type_id: workPackage.type_id?.toString() || '',
          status_id: workPackage.status_id?.toString() || '',
          priority_id: workPackage.priority_id?.toString() || '',
          assigned_to_uuid: workPackage.assigned_to_uuid || '',
          start_date: workPackage.start_date ? workPackage.start_date.split('T')[0] : '',
          due_date: workPackage.due_date ? workPackage.due_date.split('T')[0] : '',
          estimated_hours: workPackage.estimated_hours?.toString() || '',
          remaining_hours: workPackage.remaining_hours?.toString() || '',
          done_ratio: workPackage.done_ratio || 0,
        });
      } else {
        setFormData({
          subject: '',
          description: '',
          type_id: '',
          status_id: '',
          priority_id: '',
          assigned_to_uuid: '',
          start_date: '',
          due_date: '',
          estimated_hours: '',
          remaining_hours: '',
          done_ratio: 0,
        });
      }
      setError(null);
    }
  }, [open, workPackage]);

  const fetchMetadata = async () => {
    try {
      const [typesRes, statusesRes, prioritiesRes] = await Promise.all([
        fetch('/api/v1/openproject/types', {
          headers: { Authorization: `Bearer ${localStorage.getItem('jwt_access_token')}` },
        }),
        fetch('/api/v1/openproject/statuses', {
          headers: { Authorization: `Bearer ${localStorage.getItem('jwt_access_token')}` },
        }),
        fetch('/api/v1/openproject/priorities', {
          headers: { Authorization: `Bearer ${localStorage.getItem('jwt_access_token')}` },
        }),
      ]);

      const typesData = await typesRes.json();
      const statusesData = await statusesRes.json();
      const prioritiesData = await prioritiesRes.json();

      if (typesData.success) setTypes(typesData.data);
      if (statusesData.success) setStatuses(statusesData.data);
      if (prioritiesData.success) setPriorities(prioritiesData.data);

      if (!typesData.success || !statusesData.success || !prioritiesData.success) {
        setError('Failed to load some dropdown options. Please refresh the page.');
      }
    } catch (err) {
      console.error('Error fetching metadata:', err);
      setError('Failed to load dropdown options. Please check your connection.');
    }
  };

  const handleChange = useCallback((field: string, value: any) => {
    console.log(`📝 [WorkPackageDialog] Field changed: ${field}`, { value });
    
    if (field === 'start_date' || field === 'due_date') {
      if (value) {
        setToast({
          open: true,
          message: `✅ ${field === 'start_date' ? 'Start' : 'Due'} date set to ${value}`,
          type: 'success',
        });
        console.log(`✅ [WorkPackageDialog] ${field} set to: ${value}`);
      } else if (value === null) {
        setToast({
          open: true,
          message: `❌ Failed to parse ${field === 'start_date' ? 'start' : 'due'} date`,
          type: 'error',
        });
        console.warn(`⚠️ [WorkPackageDialog] ${field} is null`);
      }
    }
    
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleSubmit = async () => {
    console.log('🔥 handleSubmit called');
    console.log('🔥 formData:', formData);
    console.log('🔥 project:', project);
    console.log('🔥 project.project_uuid:', project?.project_uuid);

    if (!formData.subject.trim()) {
      setError('Subject is required');
      console.error('❌ Validation failed: Subject is required');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const payload: any = {
        subject: formData.subject,
        description: formData.description || undefined,
        type_id: formData.type_id ? parseInt(formData.type_id) : undefined,
        status_id: formData.status_id ? parseInt(formData.status_id) : undefined,
        priority_id: formData.priority_id ? parseInt(formData.priority_id) : undefined,
        assigned_to_uuid: formData.assigned_to_uuid || undefined,
        start_date: formData.start_date || undefined,
        due_date: formData.due_date || undefined,
        estimated_hours: formData.estimated_hours
          ? parseFloat(formData.estimated_hours)
          : undefined,
        remaining_hours: formData.remaining_hours
          ? parseFloat(formData.remaining_hours)
          : undefined,
        done_ratio: formData.done_ratio,
      };

      console.log('📦 Payload:', payload);

      if (isEditMode && workPackage) {
        console.log('✏️ Updating work package:', workPackage.wp_uuid);
        await openProjectService.updateWorkPackage(workPackage.wp_uuid, payload);
      } else {
        console.log('➕ Creating work package for project:', project.project_uuid);
        await openProjectService.createWorkPackage(
          project.project_uuid ? project.project_uuid : '',
          payload
        );
      }

      console.log('✅ Work package saved successfully');
      onClose(true);
    } catch (err: any) {
      console.error('❌ Error saving work package:', err);
      console.error('❌ Error response:', err.response);
      console.error('❌ Error message:', err.message);
      setError(err.response?.data?.error?.message || err.message || 'Failed to save work package');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onClose={() => onClose()} maxWidth="md" fullWidth>
        <DialogTitle>{isEditMode ? 'Edit Work Package' : 'Create Work Package'}</DialogTitle>
        <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ mt: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                label="Subject *"
                fullWidth
                value={formData.subject}
                onChange={(e) => handleChange('subject', e.target.value)}
                error={!formData.subject && error !== null}
                helperText={!formData.subject && error ? 'Subject is required' : ''}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Description"
                fullWidth
                multiline
                rows={4}
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Type"
                fullWidth
                select
                value={formData.type_id}
                onChange={(e) => handleChange('type_id', e.target.value)}
              >
                <MenuItem value="">
                  <em>None</em>
                </MenuItem>
                {types.map((type) => (
                  <MenuItem key={type.id} value={type.id}>
                    {type.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Status"
                fullWidth
                select
                value={formData.status_id}
                onChange={(e) => handleChange('status_id', e.target.value)}
              >
                <MenuItem value="">
                  <em>None</em>
                </MenuItem>
                {statuses.map((status) => (
                  <MenuItem key={status.id} value={status.id}>
                    {status.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Priority"
                fullWidth
                select
                value={formData.priority_id}
                onChange={(e) => handleChange('priority_id', e.target.value)}
              >
                <MenuItem value="">
                  <em>None</em>
                </MenuItem>
                {priorities.map((priority) => (
                  <MenuItem key={priority.id} value={priority.id}>
                    {priority.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <UsersAutoSearchByRole
                label="Assignee"
                value={formData.assigned_to_uuid}
                onSelect={(selectedUser: IUserProfile | null) => {
                  handleChange('assigned_to_uuid', selectedUser?.user_uuid || '');
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ mb: 0.5, display: 'block' }}
                >
                  Start Date
                </Typography>
                <CustomDatePicker
                  value={formData.start_date}
                  fullWidth
                  onChange={(dateString) => handleChange('start_date', dateString)}
                />
              </Box>
            </Grid>

            <Grid item xs={12} sm={6}>
              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ mb: 0.5, display: 'block' }}
                >
                  Due Date
                </Typography>

                <MuiFormFields.MuiDatePicker
                    name='due_date' label="Due Date"
                    value={formData.due_date || ""} onChange={(newValue) => setFieldValue("due_date", newValue)}
                />
                
                <CustomDatePicker
                  value={formData.due_date}
                  fullWidth
                  onChange={(dateString) => handleChange('due_date', dateString)}
                />
              </Box>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Estimated Hours"
                type="number"
                fullWidth
                value={formData.estimated_hours}
                onChange={(e) => handleChange('estimated_hours', e.target.value)}
                inputProps={{ min: 0, step: 0.5 }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Remaining Hours"
                type="number"
                fullWidth
                value={formData.remaining_hours}
                onChange={(e) => handleChange('remaining_hours', e.target.value)}
                inputProps={{ min: 0, step: 0.5 }}
              />
            </Grid>

            <Grid item xs={12}>
              <Typography gutterBottom>Progress: {formData.done_ratio}%</Typography>
              <Slider
                value={formData.done_ratio}
                onChange={(_, value) => handleChange('done_ratio', value)}
                min={0}
                max={100}
                step={10}
                marks
                valueLabelDisplay="auto"
              />
            </Grid>
          </Grid>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => onClose()} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !formData.subject.trim()}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          {isEditMode ? 'Update' : 'Create'}
        </Button>
      </DialogActions>
      </Dialog>

      {/* Toast Notifications */}
      <Snackbar
        open={toast.open}
        autoHideDuration={3000}
        onClose={() => setToast({ ...toast, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <SnackbarContent
          sx={{
            backgroundColor: toast.type === 'success' ? '#4caf50' : '#f44336',
            color: '#fff',
            borderRadius: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            px: 2,
            py: 1,
          }}
          message={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {toast.type === 'success' ? (
                <CheckCircleIcon sx={{ fontSize: 20 }} />
              ) : (
                <ErrorIcon sx={{ fontSize: 20 }} />
              )}
              <span>{toast.message}</span>
            </Box>
          }
        />
      </Snackbar>
    </>
  );
};

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CircularProgress,
  Alert,
  Box,
  Grid,
  Slider,
  Typography,
  Snackbar,
  SnackbarContent,
} from '@mui/material';
import { CheckCircle as CheckCircleIcon, Error as ErrorIcon } from '@mui/icons-material';
import openProjectService, { Project, WorkPackage } from 'src/services/openProjectService';
import { UsersAutoSearchByRole } from 'src/views/application/management/user-profiles/views/auto-search/UsersAutoSearchByRole';
import type { IUserProfile } from 'src/redux';
import { MuiFormFields } from 'src/mui-components';
import debounce from 'lodash/debounce';

interface WorkPackageDialogProps {
  open: boolean;
  onClose: (success?: boolean) => void;
  project?: Project;
  workPackage?: WorkPackage | null;
  defaultStatusId?: number;
  isGlobalView?: boolean;
  availableProjects?: Project[];
}

const EMPTY_PROJECTS: Project[] = [];

export const WorkPackageDialog: React.FC<WorkPackageDialogProps> = ({
  open,
  onClose,
  project,
  workPackage,
  defaultStatusId,
  isGlobalView = false,
  availableProjects,
}) => {
  const isEditMode = Boolean(workPackage);
  const metadataFetchedRef = useRef(false);
  const dialogOpenedRef = useRef(false);

  const stableAvailableProjects = useMemo(
    () => availableProjects ?? EMPTY_PROJECTS,
    [availableProjects]
  );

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

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projectSearchInput, setProjectSearchInput] = useState('');
  const [projectOptions, setProjectOptions] = useState<Project[]>([]);
  const [projectLoading, setProjectLoading] = useState(false);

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

  const fetchProjects = useCallback(async (search?: string) => {
    setProjectLoading(true);
    try {
      const response = await openProjectService.getProjects({
        search,
        limit: 20,
        status: 'ACTIVE',
      });
      if (response.success) {
        setProjectOptions(response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      setProjectLoading(false);
    }
  }, []);

  const debouncedFetchProjects = useMemo(
    () => debounce((search: string) => fetchProjects(search), 300),
    [fetchProjects]
  );

  useEffect(() => {
    return () => {
      debouncedFetchProjects.cancel();
    };
  }, [debouncedFetchProjects]);

  const fetchMetadata = useCallback(async () => {
    if (metadataFetchedRef.current) return;
    metadataFetchedRef.current = true;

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
  }, []);

  useEffect(() => {
    if (!open) {
      metadataFetchedRef.current = false;
      dialogOpenedRef.current = false;
      return;
    }

    if (dialogOpenedRef.current) return;
    dialogOpenedRef.current = true;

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
      if (workPackage.project_uuid && isGlobalView) {
        const wpProject = stableAvailableProjects.find(p => p.project_uuid === workPackage.project_uuid);
        setSelectedProject(wpProject || project || null);
      } else {
        setSelectedProject(project || null);
      }
    } else {
      setFormData({
        subject: '',
        description: '',
        type_id: '',
        status_id: defaultStatusId ? defaultStatusId.toString() : '',
        priority_id: '',
        assigned_to_uuid: '',
        start_date: '',
        due_date: '',
        estimated_hours: '',
        remaining_hours: '',
        done_ratio: 0,
      });
      setSelectedProject(project || null);
    }

    const mergedOptions = [...stableAvailableProjects];
    if (project && !mergedOptions.find(p => p.project_uuid === project.project_uuid)) {
      mergedOptions.unshift(project);
    }
    setProjectOptions(mergedOptions.length > 0 ? mergedOptions : []);
    setError(null);
  }, [open, workPackage?.wp_uuid, defaultStatusId, project?.project_uuid, isGlobalView, stableAvailableProjects, fetchMetadata]);

  const handleChange = useCallback((field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleProjectInputChange = useCallback((_event: React.SyntheticEvent, value: string) => {
    setProjectSearchInput(value);
    debouncedFetchProjects(value);
  }, [debouncedFetchProjects]);

  const handleProjectChange = useCallback((_event: React.SyntheticEvent, value: Project | null) => {
    setSelectedProject(value);
  }, []);

  const handleSubmit = async () => {
    if (!formData.subject.trim()) {
      setError('Subject is required');
      return;
    }

    const targetProject = selectedProject || project;
    if (!targetProject?.project_uuid) {
      setError('Please select a project');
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
        estimated_hours: formData.estimated_hours ? parseFloat(formData.estimated_hours) : undefined,
        remaining_hours: formData.remaining_hours ? parseFloat(formData.remaining_hours) : undefined,
        done_ratio: formData.done_ratio,
      };

      if (isEditMode && workPackage) {
        await openProjectService.updateWorkPackage(workPackage.wp_uuid, payload);
      } else {
        await openProjectService.createWorkPackage(targetProject.project_uuid, payload);
      }

      setToast({
        open: true,
        message: `Work package ${isEditMode ? 'updated' : 'created'} successfully`,
        type: 'success',
      });
      onClose(true);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to save work package');
      setToast({
        open: true,
        message: `Error: ${err.message}`,
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const showProjectField = isGlobalView;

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
              {showProjectField && (
                <Grid item xs={12}>
                  <MuiFormFields.MuiAutocomplete
                    name="project"
                    label="Project *"
                    value={selectedProject}
                    onChange={handleProjectChange}
                    inputValue={projectSearchInput}
                    onInputChange={handleProjectInputChange}
                    options={projectOptions}
                    getOptionLabel={(option: Project) => option.name || ''}
                    isOptionEqualToValue={(option: Project, value: Project) => 
                      option.project_uuid === value.project_uuid
                    }
                    loading={projectLoading}
                    renderOption={(props, option: Project) => (
                      <li {...props} key={option.project_uuid}>
                        <Box>
                          <Typography variant="body2">{option.name}</Typography>
                          {option.identifier && (
                            <Typography variant="caption" color="text.secondary">
                              {option.identifier}
                            </Typography>
                          )}
                        </Box>
                      </li>
                    )}
                  />
                </Grid>
              )}

              {!isGlobalView && project && (
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Project: <strong>{project.name}</strong>
                  </Typography>
                </Grid>
              )}

              <Grid item xs={12}>
                <MuiFormFields.MuiTextField
                  name="subject"
                  label="Subject *"
                  value={formData.subject}
                  onChange={(e) => handleChange('subject', e.target.value)}
                  error={!formData.subject && error ? 'Subject is required' : undefined}
                />
              </Grid>

              <Grid item xs={12}>
                <MuiFormFields.MuiTextField
                  name="description"
                  label="Description"
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  multiline={true}
                  rows={4}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <MuiFormFields.MuiSelect
                  name="type_id"
                  label="Type"
                  value={formData.type_id}
                  onChange={(e) => handleChange('type_id', e.target.value)}
                  options={[
                    { label: 'None', value: '' },
                    ...types.map((type) => ({ label: type.name, value: type.id.toString() })),
                  ]}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <MuiFormFields.MuiSelect
                  name="status_id"
                  label="Status"
                  value={formData.status_id}
                  onChange={(e) => handleChange('status_id', e.target.value)}
                  options={[
                    { label: 'None', value: '' },
                    ...statuses.map((status) => ({ label: status.name, value: status.id.toString() })),
                  ]}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <MuiFormFields.MuiSelect
                  name="priority_id"
                  label="Priority"
                  value={formData.priority_id}
                  onChange={(e) => handleChange('priority_id', e.target.value)}
                  options={[
                    { label: 'None', value: '' },
                    ...priorities.map((priority) => ({ label: priority.name, value: priority.id.toString() })),
                  ]}
                />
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
                <MuiFormFields.MuiDatePicker
                  name="start_date"
                  label="Start Date"
                  value={formData.start_date || null}
                  onChange={(newValue) => handleChange('start_date', newValue)}
                  formattedOutput={true}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <MuiFormFields.MuiDatePicker
                  name="due_date"
                  label="Due Date"
                  value={formData.due_date || null}
                  onChange={(newValue) => handleChange('due_date', newValue)}
                  formattedOutput={true}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <MuiFormFields.MuiTextField
                  name="estimated_hours"
                  label="Estimated Hours"
                  value={formData.estimated_hours}
                  onChange={(e) => handleChange('estimated_hours', e.target.value)}
                  type="number"
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <MuiFormFields.MuiTextField
                  name="remaining_hours"
                  label="Remaining Hours"
                  value={formData.remaining_hours}
                  onChange={(e) => handleChange('remaining_hours', e.target.value)}
                  type="number"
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
            disabled={loading || !formData.subject.trim() || (showProjectField && !selectedProject)}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {isEditMode ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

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

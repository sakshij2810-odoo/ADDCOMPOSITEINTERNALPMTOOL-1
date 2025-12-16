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
  Typography,
  Snackbar,
  SnackbarContent,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { CheckCircle as CheckCircleIcon, Error as ErrorIcon } from '@mui/icons-material';
import dayjs from 'dayjs';
import openProjectService, { Project, WorkPackageGroup } from 'src/services/openProjectService';
import { MuiFormFields } from 'src/mui-components';
import debounce from 'lodash/debounce';

interface WorkPackageGroupDialogProps {
  open: boolean;
  onClose: (success?: boolean) => void;
  onSuccess?: () => void;
  project?: Project;
  projectUuid?: string;
  group?: WorkPackageGroup | null;
  isGlobalView?: boolean;
  availableProjects?: Project[];
}

const EMPTY_PROJECTS: Project[] = [];

const STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'on_hold', label: 'On Hold' },
];

const COLOR_OPTIONS = [
  { value: '#1976d2', label: 'Blue' },
  { value: '#388e3c', label: 'Green' },
  { value: '#d32f2f', label: 'Red' },
  { value: '#7b1fa2', label: 'Purple' },
  { value: '#f57c00', label: 'Orange' },
  { value: '#0288d1', label: 'Light Blue' },
  { value: '#c2185b', label: 'Pink' },
  { value: '#00796b', label: 'Teal' },
  { value: '#5d4037', label: 'Brown' },
  { value: '#616161', label: 'Grey' },
];

export const WorkPackageGroupDialog: React.FC<WorkPackageGroupDialogProps> = ({
  open,
  onClose,
  onSuccess,
  project,
  projectUuid,
  group,
  isGlobalView = false,
  availableProjects,
}) => {
  const isEditMode = Boolean(group);
  const dialogOpenedRef = useRef(false);

  const stableAvailableProjects = useMemo(
    () => availableProjects ?? EMPTY_PROJECTS,
    [availableProjects]
  );

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    status: 'open',
    start_date: '',
    due_date: '',
    color: '#1976d2',
  });

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projectSearchInput, setProjectSearchInput] = useState('');
  const [projectOptions, setProjectOptions] = useState<Project[]>([]);
  const [projectLoading, setProjectLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
        status: 'active',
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

  useEffect(() => {
    if (open && !dialogOpenedRef.current) {
      dialogOpenedRef.current = true;

      if (isGlobalView && !isEditMode) {
        if (stableAvailableProjects.length > 0) {
          setProjectOptions(stableAvailableProjects);
        } else {
          fetchProjects();
        }
      }
    }

    if (!open) {
      dialogOpenedRef.current = false;
    }
  }, [open, isGlobalView, isEditMode, stableAvailableProjects, fetchProjects]);

  useEffect(() => {
    if (open) {
      if (group) {
        setFormData({
          name: group.name || '',
          description: group.description || '',
          status: group.status || 'open',
          start_date: group.start_date || '',
          due_date: group.due_date || '',
          color: group.color || '#1976d2',
        });
        if (group.project_uuid && group.project_name) {
          setSelectedProject({
            project_uuid: group.project_uuid,
            name: group.project_name,
            identifier: '',
          });
        }
      } else {
        setFormData({
          name: '',
          description: '',
          status: 'open',
          start_date: '',
          due_date: '',
          color: '#1976d2',
        });
        if (project) {
          setSelectedProject(project);
        }
      }
      setError(null);
    }
  }, [open, group, project]);

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleProjectSearchChange = (_event: any, value: string) => {
    setProjectSearchInput(value);
    if (value && value.length >= 2) {
      debouncedFetchProjects(value);
    }
  };

  const handleProjectChange = (_event: any, value: Project | null) => {
    setSelectedProject(value);
  };

  const getProjectUuid = (): string | null => {
    if (isGlobalView) {
      return selectedProject?.project_uuid || null;
    }
    return projectUuid || project?.project_uuid || null;
  };

  const handleSubmit = async () => {
    const resolvedProjectUuid = getProjectUuid();

    if (!resolvedProjectUuid) {
      setError('Please select a project');
      return;
    }

    if (!formData.name.trim()) {
      setError('Name is required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        project_uuid: resolvedProjectUuid,
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        status: formData.status,
        start_date: formData.start_date || undefined,
        due_date: formData.due_date || undefined,
        color: formData.color || undefined,
      };

      let response;
      if (isEditMode && group) {
        response = await openProjectService.updateWorkPackageGroup(group.group_uuid, payload);
      } else {
        response = await openProjectService.createWorkPackageGroup(payload);
      }

      if (response.success) {
        setToast({
          open: true,
          message: isEditMode ? 'Work package group updated successfully' : 'Work package group created successfully',
          type: 'success',
        });
        onClose(true);
        onSuccess?.();
      } else {
        throw new Error(response.message || 'Failed to save work package group');
      }
    } catch (err: any) {
      console.error('Failed to save work package group:', err);
      setError(err.message || 'Failed to save work package group');
      setToast({
        open: true,
        message: err.message || 'Failed to save work package group',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onClose={() => onClose()} maxWidth="md" fullWidth>
        <DialogTitle>
          {isEditMode ? 'Edit Work Package Group' : 'Create Work Package Group'}
        </DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Box sx={{ pt: 1 }}>
            <Grid container spacing={2}>
              {isGlobalView && !isEditMode && (
                <Grid item xs={12}>
                  <MuiFormFields.MuiAutocomplete
                    label="Project"
                    options={projectOptions}
                    value={selectedProject}
                    onChange={handleProjectChange}
                    onInputChange={handleProjectSearchChange}
                    getOptionLabel={(option: Project) => option.name || ''}
                    isOptionEqualToValue={(option: Project, value: Project) =>
                      option.project_uuid === value.project_uuid
                    }
                    loading={projectLoading}
                    required
                    placeholder="Search for a project..."
                    width="100%"
                  />
                </Grid>
              )}
              {!isGlobalView && project && (
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">
                    Project: <strong>{project.name}</strong>
                  </Typography>
                </Grid>
              )}

              <Grid item xs={12}>
                <MuiFormFields.MuiTextField
                  label="Name"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  fullWidth
                  required
                  placeholder="Enter work package group name"
                />
              </Grid>

              <Grid item xs={12}>
                <MuiFormFields.MuiTextField
                  label="Description"
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  fullWidth
                  multiline
                  rows={3}
                  placeholder="Enter description (optional)"
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <MuiFormFields.MuiSelect
                  label="Status"
                  value={formData.status}
                  onChange={(e) => handleChange('status', e.target.value)}
                  options={STATUS_OPTIONS}
                  fullWidth
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <MuiFormFields.MuiDatePicker
                  name="start_date"
                  label="Start Date"
                  value={formData.start_date ? dayjs(formData.start_date) : null}
                  onChange={(date) => {
                    const dateStr = typeof date === 'string' ? date : (date ? dayjs(date).format('YYYY-MM-DD') : '');
                    handleChange('start_date', dateStr);
                  }}
                  formattedOutput
                  format="YYYY-MM-DD"
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <MuiFormFields.MuiDatePicker
                  name="due_date"
                  label="Due Date"
                  value={formData.due_date ? dayjs(formData.due_date) : null}
                  onChange={(date) => {
                    const dateStr = typeof date === 'string' ? date : (date ? dayjs(date).format('YYYY-MM-DD') : '');
                    handleChange('due_date', dateStr);
                  }}
                  formattedOutput
                  format="YYYY-MM-DD"
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>

              <Grid item xs={12}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Color
                </Typography>
                <ToggleButtonGroup
                  value={formData.color}
                  exclusive
                  onChange={(_e, value) => value && handleChange('color', value)}
                  aria-label="Color selection"
                  sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}
                >
                  {COLOR_OPTIONS.map((color) => (
                    <ToggleButton
                      key={color.value}
                      value={color.value}
                      aria-label={color.label}
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '4px !important',
                        backgroundColor: color.value,
                        border: 'none !important',
                        p: 0,
                        m: 0.25,
                        '&:hover': {
                          backgroundColor: color.value,
                          transform: 'scale(1.1)',
                        },
                        '&.Mui-selected': {
                          backgroundColor: color.value,
                          outline: '2px solid',
                          outlineColor: 'primary.main',
                          outlineOffset: 2,
                          '&:hover': {
                            backgroundColor: color.value,
                          },
                        },
                      }}
                    />
                  ))}
                </ToggleButtonGroup>
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => onClose()} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={loading || !formData.name.trim()}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {isEditMode ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={3000}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <SnackbarContent
          sx={{
            backgroundColor: toast.type === 'success' ? '#4caf50' : '#f44336',
          }}
          message={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {toast.type === 'success' ? <CheckCircleIcon /> : <ErrorIcon />}
              {toast.message}
            </Box>
          }
        />
      </Snackbar>
    </>
  );
};

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  IconButton,
  Typography,
  Box,
  Grid,
  TextField,
  Button,
  Stack,
  DialogTitle,
  DialogActions,
  MenuItem,
  CircularProgress,
  Alert,
} from '@mui/material';
import { Close } from '@mui/icons-material';
import { useDispatchWrapper } from 'src/hooks';
import { IStoreState } from 'src/redux';
import { useSelector } from 'react-redux';
import { useAuthContext as useAuth } from 'src/auth/hooks';
import { useFormik } from 'formik';
import { initialProject } from 'src/redux/child-reducers/projects/projects.state';
import { IProject } from 'src/redux/child-reducers/projects/projects.types';
import { upsertProjectAsync } from 'src/redux/child-reducers/projects/projects.actions';
import { ILoadState } from 'src/redux/store.enums';
import { PageContainer } from 'src/components/container/PageContainer';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import { UsersAutoSearchByRole } from '../../management/user-profiles';

interface ManageProjectsProps {
  open: boolean;
  onClose: () => void;
  project?: IProject | null;
  onSuccess?: () => void;
}

export const ManageProjects: React.FC<ManageProjectsProps> = ({
  open,
  onClose,
  project,
  onSuccess,
}) => {
  const dispatch = useDispatchWrapper();
  const { user } = useAuth();

  const {
    list,
    totalRecords,
    loading: reduxLoading,
    error: reduxError,
  } = useSelector((storeState: IStoreState) => storeState.projects.projectsList);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isUpdate = !!project?.project_uuid;
  const isReduxLoading = reduxLoading === ILoadState.pending;
  const isAnyLoading = loading || isReduxLoading;

  const formik = useFormik({
    initialValues: project || initialProject,
    enableReinitialize: true,
    validateOnChange: true,
    validateOnBlur: true,
    validate: (values) => {
      const errors: any = {};
      if (!values.project_name) {
        errors.project_name = 'Project name is required';
      }
      if (!values.project_manager_uuid) {
        errors.project_manager_uuid = 'Project manager is required';
      }
      return errors;
    },
    onSubmit: async (values) => {
      console.log('🚀 [MANAGE PROJECTS] Form submitted with values:', values);
      console.log('🔍 [MANAGE PROJECTS] Is update:', isUpdate);

      setLoading(true);
      setError(null);

      const projectData = {
        ...values,
        project_uuid: values.project_uuid || undefined,
        estimated_days:
          values.estimated_days !== '' &&
          values.estimated_days !== null &&
          values.estimated_days !== undefined
            ? Number(values.estimated_days)
            : null,
        actual_days:
          values.actual_days !== '' &&
          values.actual_days !== null &&
          values.actual_days !== undefined
            ? Number(values.actual_days)
            : null,
        budget:
          values.budget !== '' && values.budget !== null && values.budget !== undefined
            ? Number(values.budget)
            : null,
        actual_cost:
          values.actual_cost !== '' &&
          values.actual_cost !== null &&
          values.actual_cost !== undefined
            ? Number(values.actual_cost)
            : null,
      };

      dispatch(
        upsertProjectAsync({
          projectData: projectData,
          callback: (success, upsertedProject) => {
            setLoading(false);
            if (success) {
              console.log(
                `✅ [MANAGE PROJECTS] Project ${isUpdate ? 'updated' : 'created'} successfully:`,
                upsertedProject
              );
              onSuccess?.();
              onClose();
            } else {
              const errorMsg = `Failed to ${isUpdate ? 'update' : 'create'} project`;
              console.error(`❌ [MANAGE PROJECTS] ${errorMsg}`);
              setError(errorMsg);
            }
          },
        })
      );
    },
  });

  console.log('values.....', formik.values);
  useEffect(() => {
    if (!open) {
      formik.resetForm();
      setError(null);
    }
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <form onSubmit={formik.handleSubmit}>
        <DialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">{isUpdate ? 'Edit Project' : 'Create Project'}</Typography>
            <IconButton onClick={onClose} size="small">
              <Close />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent>
          {(error || reduxError) && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error || reduxError}
            </Alert>
          )}

          <Grid container spacing={2} sx={{ mt: 1 }}>
            {/* Project Name */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Project Name *"
                name="project_name"
                value={formik.values.project_name}
                onChange={formik.handleChange}
                error={formik.touched.project_name && Boolean(formik.errors.project_name)}
                helperText={formik.touched.project_name && formik.errors.project_name}
              />
            </Grid>

            {/* Title */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Project Manager"
                name="project_manager_name"
                value={formik.values.project_manager_name || ''}
                onChange={formik.handleChange}
              />
            </Grid>

            {/* Legal Entity */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Legal Entity"
                name="legal_entity"
                value={formik.values.legal_entity || ''}
                onChange={formik.handleChange}
              />
            </Grid>

            {/* Status */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label="Status"
                name="status"
                value={formik.values.status}
                onChange={formik.handleChange}
              >
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="INACTIVE">Inactive</MenuItem>
                <MenuItem value="COMPLETED">Completed</MenuItem>
                <MenuItem value="ON_HOLD">On Hold</MenuItem>
              </TextField>
            </Grid>

            {/* Project Manager */}
            {/* <Grid item xs={12} md={6}>
              <UsersAutoSearchByRole
                label="Project Manager *"
                value={
                  formik.values.project_manager_uuid
                    ? [
                        {
                          user_uuid: formik.values.project_manager_uuid,
                          full_name: formik.values.project_manager_name || '',
                        },
                      ]
                    : []
                }
                onChange={(selectedUsers: any[]) => {
                  if (selectedUsers && selectedUsers.length > 0) {
                    formik.setFieldValue('project_manager_uuid', selectedUsers[0].user_uuid);
                    formik.setFieldValue('project_manager_name', selectedUsers[0].full_name);
                  } else {
                    formik.setFieldValue('project_manager_uuid', '');
                    formik.setFieldValue('project_manager_name', '');
                  }
                }}
                error={
                  formik.touched.project_manager_uuid &&
                  Boolean(formik.errors.project_manager_uuid)
                }
             
                multiSearch={false}
              />
            </Grid> */}

            {/* Finance Manager */}
            {/* <Grid item xs={12} md={6}>
              <UsersAutoSearchByRole
                label="Finance Manager"
                value={
                  formik.values.finance_manager_uuid
                    ? [
                        {
                          user_uuid: formik.values.finance_manager_uuid,
                          full_name: formik.values.finance_manager_name || '',
                        },
                      ]
                    : []
                }
                onChange={(selectedUsers: any[]) => {
                  if (selectedUsers && selectedUsers.length > 0) {
                    formik.setFieldValue('finance_manager_uuid', selectedUsers[0].user_uuid);
                    formik.setFieldValue('finance_manager_name', selectedUsers[0].full_name);
                  } else {
                    formik.setFieldValue('finance_manager_uuid', '');
                    formik.setFieldValue('finance_manager_name', '');
                  }
                }}
                multiSearch={false}
              />
            </Grid> */}

            {/* Start Date */}
            <Grid item xs={12} md={6}>
              <DatePicker
                label="Start Date"
                value={formik.values.start_date ? dayjs(formik.values.start_date) : null}
                onChange={(newValue) => {
                  formik.setFieldValue(
                    'start_date',
                    newValue ? newValue.format('YYYY-MM-DD') : null
                  );
                }}
                slotProps={{
                  textField: {
                    fullWidth: true,
                  },
                }}
              />
            </Grid>

            {/* End Date */}
            <Grid item xs={12} md={6}>
              <DatePicker
                label="End Date"
                value={formik.values.end_date ? dayjs(formik.values.end_date) : null}
                onChange={(newValue) => {
                  formik.setFieldValue('end_date', newValue ? newValue.format('YYYY-MM-DD') : null);
                }}
                slotProps={{
                  textField: {
                    fullWidth: true,
                  },
                }}
              />
            </Grid>

            {/* Client Name */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Client Name"
                name="client_name"
                value={formik.values.client_name || ''}
                onChange={formik.handleChange}
              />
            </Grid>

            {/* Estimated Days */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                type="number"
                label="Estimated Days"
                name="estimated_days"
                value={formik.values.estimated_days ?? ''}
                onChange={formik.handleChange}
                inputProps={{ min: 0 }}
              />
            </Grid>

            {/* Actual Days */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                type="number"
                label="Actual Days"
                name="actual_days"
                value={formik.values.actual_days ?? ''}
                onChange={formik.handleChange}
                inputProps={{ min: 0 }}
              />
            </Grid>

            {/* Budget */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                type="number"
                label="Budget (€)"
                name="budget"
                value={formik.values.budget ?? ''}
                onChange={formik.handleChange}
                inputProps={{ min: 0, step: 0.01 }}
              />
            </Grid>

            {/* Actual Cost */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                type="number"
                label="Actual Cost (€)"
                name="actual_cost"
                value={formik.values.actual_cost ?? ''}
                onChange={formik.handleChange}
                inputProps={{ min: 0, step: 0.01 }}
              />
            </Grid>

            {/* Google Drive Folder ID */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Google Drive Folder ID"
                name="google_drive_folder_id"
                value={formik.values.google_drive_folder_id || ''}
                onChange={formik.handleChange}
              />
            </Grid>

            {/* Google Calendar ID */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Google Calendar ID"
                name="google_calendar_id"
                value={formik.values.google_calendar_id || ''}
                onChange={formik.handleChange}
              />
            </Grid>

            {/* Google Chat Space ID */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Google Chat Space ID"
                name="google_chat_space_id"
                value={formik.values.google_chat_space_id || ''}
                onChange={formik.handleChange}
              />
            </Grid>

            {/* Remarks */}
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Remarks"
                name="remarks"
                value={formik.values.remarks || ''}
                onChange={formik.handleChange}
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} variant="outlined" disabled={isAnyLoading}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isAnyLoading}
            startIcon={isAnyLoading && <CircularProgress size={20} />}
            onClick={() => {
              console.log('🔘 [MANAGE PROJECTS] Submit button clicked');
              console.log('📝 [MANAGE PROJECTS] Formik errors:', formik.errors);
              console.log('👆 [MANAGE PROJECTS] Formik touched:', formik.touched);
              console.log('✅ [MANAGE PROJECTS] Formik isValid:', formik.isValid);

              // Mark all fields as touched to show validation errors
              if (Object.keys(formik.errors).length > 0) {
                formik.setTouched({
                  project_name: true,
                  project_manager_uuid: true,
                });
              }
            }}
          >
            {isAnyLoading ? 'Saving...' : isUpdate ? 'Update Project' : 'Create Project'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

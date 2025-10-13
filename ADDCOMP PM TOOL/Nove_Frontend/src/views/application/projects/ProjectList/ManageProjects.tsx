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
  useTheme,
  Tabs,
  Tab,
  Toolbar,
} from '@mui/material';
import { Close, Edit, Assignment, Share } from '@mui/icons-material';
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
import { EditorV2 } from 'src/components/EditorV2/EditorV2';

interface ManageProjectsProps {
  open: boolean;
  onClose: () => void;
  project?: IProject | null;
  onSuccess?: () => void;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`project-tabpanel-${index}`}
      aria-labelledby={`project-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ height: '100%' }}>{children}</Box>}
    </div>
  );
}

export const ManageProjects: React.FC<ManageProjectsProps> = ({
  open,
  onClose,
  project,
  onSuccess,
}) => {
  const dispatch = useDispatchWrapper();
  const { user } = useAuth();
  const theme = useTheme();

  const {
    list,
    totalRecords,
    loading: reduxLoading,
    error: reduxError,
  } = useSelector((storeState: IStoreState) => storeState.projects.projectsList);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [hover, setHover] = useState(false);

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
      if (!values.project_name || values.project_name.trim() === '') {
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

      // Check for validation errors
      const validationErrors = await formik.validateForm();
      if (Object.keys(validationErrors).length > 0) {
        console.log('❌ [MANAGE PROJECTS] Validation errors:', validationErrors);
        formik.setErrors(validationErrors);
        // Mark all fields as touched to show errors
        Object.keys(validationErrors).forEach((field) => {
          formik.setFieldTouched(field, true);
        });
        return;
      }

      setLoading(true);
      setError(null);

      const projectData = {
        ...values,
        project_uuid: values.project_uuid ?? null,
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

  useEffect(() => {
    if (open) {
      setEditMode(!project?.project_name);
    } else {
      formik.resetForm();
      setError(null);
      setTab(0);
    }
  }, [open, project]);

  const handleBlur = () => {
    formik.setFieldTouched('project_name', true);
    if (formik.values.project_name.trim() === '') {
      setEditMode(true);
    } else {
      setEditMode(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      formik.setFieldTouched('project_name', true);
      if (formik.values.project_name.trim() !== '') {
        setEditMode(false);
      }
    }
  };

  const handleChangeTab = (event: React.SyntheticEvent, newValue: number) => {
    setTab(newValue);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth={false}
      PaperProps={{
        sx: {
          width: { xs: '100vw', md: '90vw' },
          maxWidth: { xs: '100vw', md: '1200px', lg: '1400px' },
          height: { xs: '100vh', md: '90vh' },
          maxHeight: { xs: '100vh', md: '900px' },
          display: 'flex',
          flexDirection: 'column',
          m: { xs: 0, md: 2 },
          borderRadius: { xs: 0, md: 1 },
        },
      }}
    >
      <form
        onSubmit={formik.handleSubmit}
        style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: { xs: 2, md: 3 },
            py: 2,
            borderBottom: 1,
            borderColor: 'divider',
            backgroundColor: 'background.paper',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
            <Assignment sx={{ color: 'primary.main', fontSize: 28 }} />
            <Box
              onMouseEnter={() => setHover(true)}
              onMouseLeave={() => setHover(false)}
              sx={{
                flex: 1,
                pb: 0.1,
                borderBottom:
                  !editMode && hover
                    ? (theme) => `2px solid ${theme.palette.primary.main}`
                    : '2px solid transparent',
              }}
            >
              {editMode ? (
                <TextField
                  value={formik.values.project_name}
                  onChange={(e) => formik.setFieldValue('project_name', e.target.value)}
                  onBlur={handleBlur}
                  onKeyDown={handleKeyDown}
                  autoFocus
                  fullWidth
                  placeholder="Enter your Project Name"
                  variant="standard"
                  error={formik.touched.project_name && Boolean(formik.errors.project_name)}
                  helperText={formik.touched.project_name && formik.errors.project_name}
                  InputProps={{
                    disableUnderline: true,
                    sx: { fontWeight: 600, fontSize: { xs: '1.2rem', md: '1.4rem' } },
                  }}
                  FormHelperTextProps={{
                    sx: { fontSize: '0.875rem', mt: 0.5 },
                  }}
                />
              ) : (
                <Typography
                  variant="h6"
                  fontWeight={600}
                  fontSize={{ xs: '1.2rem', md: '1.4rem' }}
                  onClick={() => setEditMode(true)}
                  sx={{ cursor: 'pointer', wordBreak: 'break-word' }}
                >
                  {formik.values.project_name || 'Enter your Project Name'}
                </Typography>
              )}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button
              variant="contained"
              type="submit"
              disabled={isAnyLoading}
              startIcon={isAnyLoading && <CircularProgress size={20} />}
              sx={{ display: { xs: 'none', md: 'flex' } }}
            >
              {isAnyLoading ? 'Saving...' : isUpdate ? 'Update' : 'Save'}
            </Button>
            <IconButton onClick={onClose} size="small">
              <Close />
            </IconButton>
          </Box>
        </Box>

        {/* Content */}
        <DialogContent
          sx={{
            p: { xs: 2, sm: 3, md: 4 },
            flex: 1,
            height: '100%',
            overflow: 'auto',
            pb: { xs: 10, md: 4 },
            '&::-webkit-scrollbar': {
              width: '6px',
            },
            '&::-webkit-scrollbar-track': {
              background: '#f1f1f1',
            },
            '&::-webkit-scrollbar-thumb': {
              background: '#c1c1c1',
              borderRadius: '3px',
            },
          }}
        >
          {(error || reduxError) && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error || reduxError}
            </Alert>
          )}

          <Box
            sx={{
              display: 'flex',
              height: '100%',
              flexDirection: { xs: 'column', md: 'row' },
              gap: { xs: 2, md: 3 },
            }}
          >
            {/* Mobile Tabs Layout */}
            <Box
              sx={{
                flex: 1,
                display: { xs: 'flex', md: 'none' },
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <Tabs
                value={tab}
                onChange={handleChangeTab}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  mb: 2,
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                <Tab label="Details" />
                <Tab label="Description" />
              </Tabs>

              <Box sx={{ flex: 1, overflow: 'auto' }}>
                <TabPanel value={tab} index={0}>
                  <Stack spacing={2}>
                    {/* Status */}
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

                    {/* Project Manager */}
                    <UsersAutoSearchByRole
                      label="Project Manager *"
                      value={formik.values.project_manager_uuid ?? ''}
                      onSelect={(selectedUser: any) => {
                        if (selectedUser && selectedUser.user_uuid) {
                          formik.setFieldValue('project_manager_uuid', selectedUser.user_uuid);
                          formik.setFieldValue(
                            'project_manager_name',
                            selectedUser.full_name ||
                              `${selectedUser.first_name} ${selectedUser.last_name || ''}`
                          );
                        } else {
                          formik.setFieldValue('project_manager_uuid', null);
                          formik.setFieldValue('project_manager_name', null);
                        }
                      }}
                      error={
                        formik.touched.project_manager_uuid &&
                        Boolean(formik.errors.project_manager_uuid)
                      }
                      helperText={
                        formik.touched.project_manager_uuid &&
                        (formik.errors.project_manager_uuid as string)
                      }
                    />

                    {/* Start Date */}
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

                    {/* End Date */}
                    <DatePicker
                      label="End Date"
                      value={formik.values.end_date ? dayjs(formik.values.end_date) : null}
                      onChange={(newValue) => {
                        formik.setFieldValue(
                          'end_date',
                          newValue ? newValue.format('YYYY-MM-DD') : null
                        );
                      }}
                      slotProps={{
                        textField: {
                          fullWidth: true,
                        },
                      }}
                    />

                    {/* Client Name */}
                    <TextField
                      fullWidth
                      label="Client Name"
                      name="client_name"
                      value={formik.values.client_name || ''}
                      onChange={formik.handleChange}
                    />

                    {/* Estimated Days */}
                    <TextField
                      fullWidth
                      type="number"
                      label="Estimated Days"
                      name="estimated_days"
                      value={formik.values.estimated_days ?? ''}
                      onChange={formik.handleChange}
                      inputProps={{ min: 0 }}
                    />

                    {/* Actual Days */}
                    <TextField
                      fullWidth
                      type="number"
                      label="Actual Days"
                      name="actual_days"
                      value={formik.values.actual_days ?? ''}
                      onChange={formik.handleChange}
                      inputProps={{ min: 0 }}
                    />

                    {/* Budget */}
                    <TextField
                      fullWidth
                      type="number"
                      label="Budget (€)"
                      name="budget"
                      value={formik.values.budget ?? ''}
                      onChange={formik.handleChange}
                      inputProps={{ min: 0, step: 0.01 }}
                    />

                    {/* Actual Cost */}
                    <TextField
                      fullWidth
                      type="number"
                      label="Actual Cost (€)"
                      name="actual_cost"
                      value={formik.values.actual_cost ?? ''}
                      onChange={formik.handleChange}
                      inputProps={{ min: 0, step: 0.01 }}
                    />

                    {/* Google Drive Folder ID */}
                    <TextField
                      fullWidth
                      label="Google Drive Folder ID"
                      name="google_drive_folder_id"
                      value={formik.values.google_drive_folder_id || ''}
                      onChange={formik.handleChange}
                    />

                    {/* Google Calendar ID */}
                    <TextField
                      fullWidth
                      label="Google Calendar ID"
                      name="google_calendar_id"
                      value={formik.values.google_calendar_id || ''}
                      onChange={formik.handleChange}
                    />

                    {/* Google Chat Space ID */}
                    <TextField
                      fullWidth
                      label="Google Chat Space ID"
                      name="google_chat_space_id"
                      value={formik.values.google_chat_space_id || ''}
                      onChange={formik.handleChange}
                    />
                  </Stack>
                </TabPanel>

                <TabPanel value={tab} index={1}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                      Description
                    </Typography>
                    {formik.values.remarks ? (
                      <EditorV2
                        content={formik.values.remarks || ''}
                        onChange={(val) => formik.setFieldValue('remarks', val)}
                      />
                    ) : (
                      <Box
                        onClick={() => formik.setFieldValue('remarks', '')}
                        sx={{
                          border: '2px dashed',
                          borderColor: 'divider',
                          borderRadius: 2,
                          p: 3,
                          textAlign: 'center',
                          cursor: 'pointer',
                          minHeight: '200px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          '&:hover': { backgroundColor: '#f9f9f9' },
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          Add description
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </TabPanel>
              </Box>
            </Box>

            {/* Desktop Layout */}
            {/* Left Column - Description */}
            <Stack
              sx={{
                flex: 1,
                display: { xs: 'none', md: 'flex' },
                overflow: 'auto',
                pr: 2,
              }}
            >
              <Box>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                  Description
                </Typography>
                {formik.values.remarks || formik.values.remarks === '' ? (
                  <EditorV2
                    content={formik.values.remarks || ''}
                    onChange={(val) => formik.setFieldValue('remarks', val)}
                  />
                ) : (
                  <Box
                    onClick={() => formik.setFieldValue('remarks', '')}
                    sx={{
                      border: '2px dashed',
                      borderColor: 'divider',
                      borderRadius: 2,
                      p: 3,
                      textAlign: 'center',
                      cursor: 'pointer',
                      minHeight: '200px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      '&:hover': { backgroundColor: '#f9f9f9' },
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Add description
                    </Typography>
                  </Box>
                )}
              </Box>
            </Stack>

            {/* Right Column - Details Panel */}
            <Stack
              sx={{
                width: { xs: '100%', md: '45%' },
                display: { xs: 'none', md: 'flex' },
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
                overflow: 'auto',
                height: '100%',
                backgroundColor: 'background.paper',
              }}
            >
              <Box
                sx={{
                  px: 3,
                  pt: 2,
                  pb: 2,
                  height: '100%',
                  overflow: 'auto',
                }}
              >
                <Typography variant="body1" fontSize="1.4rem" fontWeight={500} sx={{ mb: 3 }}>
                  Details
                </Typography>

                <Stack spacing={2.5}>
                  {/* Status */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Status
                    </Typography>
                    <TextField
                      fullWidth
                      select
                      size="small"
                      name="status"
                      value={formik.values.status}
                      onChange={formik.handleChange}
                    >
                      <MenuItem value="ACTIVE">Active</MenuItem>
                      <MenuItem value="INACTIVE">Inactive</MenuItem>
                      <MenuItem value="COMPLETED">Completed</MenuItem>
                      <MenuItem value="ON_HOLD">On Hold</MenuItem>
                    </TextField>
                  </Box>

                  {/* Project Manager */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Project Manager *
                    </Typography>
                    <UsersAutoSearchByRole
                      label=""
                      value={formik.values.project_manager_uuid ?? ''}
                      onSelect={(selectedUser: any) => {
                        if (selectedUser && selectedUser.user_uuid) {
                          formik.setFieldValue('project_manager_uuid', selectedUser.user_uuid);
                          formik.setFieldValue(
                            'project_manager_name',
                            selectedUser.full_name ||
                              `${selectedUser.first_name} ${selectedUser.last_name || ''}`
                          );
                        } else {
                          formik.setFieldValue('project_manager_uuid', null);
                          formik.setFieldValue('project_manager_name', null);
                        }
                      }}
                      error={
                        formik.touched.project_manager_uuid &&
                        Boolean(formik.errors.project_manager_uuid)
                      }
                      helperText={
                        formik.touched.project_manager_uuid &&
                        (formik.errors.project_manager_uuid as string)
                      }
                    />
                  </Box>

                  {/* Start Date */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Start Date
                    </Typography>
                    <DatePicker
                      label=""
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
                          size: 'small',
                        },
                      }}
                    />
                  </Box>

                  {/* End Date */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      End Date
                    </Typography>
                    <DatePicker
                      label=""
                      value={formik.values.end_date ? dayjs(formik.values.end_date) : null}
                      onChange={(newValue) => {
                        formik.setFieldValue(
                          'end_date',
                          newValue ? newValue.format('YYYY-MM-DD') : null
                        );
                      }}
                      slotProps={{
                        textField: {
                          fullWidth: true,
                          size: 'small',
                        },
                      }}
                    />
                  </Box>

                  {/* Client Name */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Client Name
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      name="client_name"
                      value={formik.values.client_name || ''}
                      onChange={formik.handleChange}
                    />
                  </Box>

                  {/* Estimated Days */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Estimated Days
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      name="estimated_days"
                      value={formik.values.estimated_days ?? ''}
                      onChange={formik.handleChange}
                      inputProps={{ min: 0 }}
                    />
                  </Box>

                  {/* Actual Days */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Actual Days
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      name="actual_days"
                      value={formik.values.actual_days ?? ''}
                      onChange={formik.handleChange}
                      inputProps={{ min: 0 }}
                    />
                  </Box>

                  {/* Budget */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Budget (€)
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      name="budget"
                      value={formik.values.budget ?? ''}
                      onChange={formik.handleChange}
                      inputProps={{ min: 0, step: 0.01 }}
                    />
                  </Box>

                  {/* Actual Cost */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Actual Cost (€)
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      name="actual_cost"
                      value={formik.values.actual_cost ?? ''}
                      onChange={formik.handleChange}
                      inputProps={{ min: 0, step: 0.01 }}
                    />
                  </Box>

                  {/* Google Drive Folder ID */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Google Drive Folder ID
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      name="google_drive_folder_id"
                      value={formik.values.google_drive_folder_id || ''}
                      onChange={formik.handleChange}
                    />
                  </Box>

                  {/* Google Calendar ID */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Google Calendar ID
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      name="google_calendar_id"
                      value={formik.values.google_calendar_id || ''}
                      onChange={formik.handleChange}
                    />
                  </Box>

                  {/* Google Chat Space ID */}
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                      Google Chat Space ID
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      name="google_chat_space_id"
                      value={formik.values.google_chat_space_id || ''}
                      onChange={formik.handleChange}
                    />
                  </Box>
                </Stack>
              </Box>
            </Stack>
          </Box>
        </DialogContent>

        {/* Mobile Sticky Footer */}
        <Box
          sx={{
            display: { xs: 'block', md: 'none' },
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 1300,
            backgroundColor: 'background.paper',
            borderTop: 1,
            borderColor: 'divider',
            boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.1)',
          }}
        >
          <Toolbar
            sx={{
              minHeight: '64px !important',
              px: 2,
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <Button
              variant="outlined"
              onClick={onClose}
              disabled={isAnyLoading}
              sx={{
                flex: 1,
                maxWidth: '120px',
                fontSize: '0.875rem',
              }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              type="submit"
              disabled={isAnyLoading}
              startIcon={isAnyLoading && <CircularProgress size={20} />}
              sx={{
                flex: 1,
                maxWidth: '200px',
                fontSize: '0.875rem',
                fontWeight: 600,
              }}
            >
              {isAnyLoading ? 'Saving...' : isUpdate ? 'Update' : 'Create'}
            </Button>
          </Toolbar>
        </Box>
      </form>
    </Dialog>
  );
};

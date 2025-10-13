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
  CircularProgress,
  Alert,
  useTheme,
  SvgIconProps,
} from '@mui/material';
import {
  Close,
  Business,
  PersonOutlineOutlined,
  CalendarToday,
  AttachMoney,
  Description,
  DriveFolder,
  Event,
  Chat,
  Flag,
  Category,
  AutorenewOutlined,
} from '@mui/icons-material';
import { useDispatchWrapper } from 'src/hooks';
import { IStoreState } from 'src/redux';
import { useSelector } from 'react-redux';
import { useAuthContext as useAuth } from 'src/auth/hooks';
import { useFormik } from 'formik';
import { initialProject } from 'src/redux/child-reducers/projects/projects.state';
import { IProject } from 'src/redux/child-reducers/projects/projects.types';
import { upsertProjectAsync } from 'src/redux/child-reducers/projects/projects.actions';
import { ILoadState } from 'src/redux/store.enums';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import { UsersAutoSearchByRole } from '../../management/user-profiles';

interface ManageProjectsProps {
  open: boolean;
  onClose: () => void;
  project?: IProject | null;
  onSuccess?: () => void;
}

interface OptionItemProps {
  Icon: React.ComponentType<SvgIconProps>;
  text: string;
}

const OptionItem: React.FC<OptionItemProps> = ({ Icon, text }) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      minWidth: { xs: '100px', sm: '140px' },
      width: { xs: '100%', sm: 'auto' },
    }}
  >
    <Icon
      sx={{
        fontSize: { xs: 18, md: 20 },
        color: 'text.secondary',
      }}
    />
    <Typography
      variant="body2"
      color="text.secondary"
      fontWeight={500}
      sx={{ fontSize: { xs: '0.875rem', md: '0.875rem' } }}
    >
      {text}
    </Typography>
  </Box>
);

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
  const [localProjectName, setLocalProjectName] = useState(project?.project_name || '');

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
        project_name: localProjectName,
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
    if (!open) {
      formik.resetForm();
      setError(null);
      setLocalProjectName('');
    } else {
      setLocalProjectName(project?.project_name || '');
    }
  }, [open]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth={false}
      PaperProps={{
        sx: {
          width: { xs: '100vw', md: '90vw' },
          maxWidth: { xs: '100vw', md: '1200px', lg: '1600px' },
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
            py: { xs: 1.5, md: 2 },
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="h6" fontWeight={600}>
            {isUpdate ? 'Edit Project' : 'Create Project'}
          </Typography>

          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Button
              type="submit"
              variant="contained"
              disabled={isAnyLoading}
              startIcon={isAnyLoading && <CircularProgress size={20} />}
              sx={{
                bgcolor: 'success.main',
                '&:hover': { bgcolor: 'success.dark' },
              }}
              onClick={() => {
                // Mark all fields as touched to show validation errors
                if (Object.keys(formik.errors).length > 0) {
                  formik.setTouched({
                    project_name: true,
                    project_manager_uuid: true,
                  });
                }
              }}
            >
              Save
            </Button>
            <IconButton onClick={onClose} disabled={isAnyLoading}>
              <Close />
            </IconButton>
          </Box>
        </Box>

        {/* Content Area */}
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

          {/* Split Layout */}
          <Box
            sx={{
              display: 'flex',
              height: '100%',
              flexDirection: { xs: 'column', md: 'row' },
              gap: { xs: 2, md: 3 },
            }}
          >
            {/* Left Panel - Project Name & Description */}
            <Box
              sx={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              {/* Project Name */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Business sx={{ color: 'primary.main', fontSize: 28 }} />
                <TextField
                  fullWidth
                  placeholder="Enter Project Name"
                  value={localProjectName}
                  onChange={(e) => {
                    setLocalProjectName(e.target.value);
                    formik.setFieldValue('project_name', e.target.value);
                  }}
                  error={formik.touched.project_name && Boolean(formik.errors.project_name)}
                  helperText={formik.touched.project_name && formik.errors.project_name}
                  variant="standard"
                  InputProps={{
                    disableUnderline: true,
                    sx: { fontWeight: 600, fontSize: '1.4rem' },
                  }}
                />
              </Box>

              {/* Attachments Section Placeholder */}
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  0 Attachments
                </Typography>
              </Box>

              {/* Remarks/Description */}
              <Box sx={{ mt: 2 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={6}
                  placeholder="Add project description or remarks..."
                  name="remarks"
                  value={formik.values.remarks || ''}
                  onChange={formik.handleChange}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                    },
                  }}
                />
              </Box>
            </Box>

            {/* Right Panel - Details */}
            <Stack
              sx={{
                width: { xs: '100%', md: '45%' },
                border: 1,
                borderColor: 'divider',
                borderRadius: '30px',
                overflow: 'hidden',
                height: { xs: 'auto', md: '100%' },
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
                  '&::-webkit-scrollbar': {
                    width: '4px',
                  },
                  '&::-webkit-scrollbar-thumb': {
                    background: '#c1c1c1',
                    borderRadius: '2px',
                  },
                }}
              >
                {/* Details Header */}
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    mb: 3,
                  }}
                >
                  <Typography variant="body1" fontSize="1.4rem" fontWeight={500}>
                    Details
                  </Typography>
                </Box>

                {/* Details Form Fields */}
                <Stack direction="column" spacing={2}>
                  {/* Status */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={AutorenewOutlined} text="Status" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <TextField
                        fullWidth
                        select
                        size="small"
                        name="status"
                        value={formik.values.status}
                        onChange={formik.handleChange}
                        SelectProps={{
                          native: true,
                        }}
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="ON_HOLD">On Hold</option>
                      </TextField>
                    </Box>
                  </Stack>

                  {/* Project Manager */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={PersonOutlineOutlined} text="Manager" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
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
                  </Stack>

                  {/* Start Date */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={CalendarToday} text="Start Date" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <DatePicker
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
                  </Stack>

                  {/* End Date */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={Event} text="End Date" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <DatePicker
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
                  </Stack>

                  {/* Client Name */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={Business} text="Client Name" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <TextField
                        fullWidth
                        size="small"
                        name="client_name"
                        value={formik.values.client_name || ''}
                        onChange={formik.handleChange}
                        placeholder="Enter client name"
                      />
                    </Box>
                  </Stack>

                  {/* Estimated Days */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={CalendarToday} text="Estimated Days" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        name="estimated_days"
                        value={formik.values.estimated_days ?? ''}
                        onChange={formik.handleChange}
                        inputProps={{ min: 0 }}
                        placeholder="0"
                      />
                    </Box>
                  </Stack>

                  {/* Actual Days */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={CalendarToday} text="Actual Days" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        name="actual_days"
                        value={formik.values.actual_days ?? ''}
                        onChange={formik.handleChange}
                        inputProps={{ min: 0 }}
                        placeholder="0"
                      />
                    </Box>
                  </Stack>

                  {/* Budget */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={AttachMoney} text="Budget (€)" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        name="budget"
                        value={formik.values.budget ?? ''}
                        onChange={formik.handleChange}
                        inputProps={{ min: 0, step: 0.01 }}
                        placeholder="0.00"
                      />
                    </Box>
                  </Stack>

                  {/* Actual Cost */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={AttachMoney} text="Actual Cost (€)" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        name="actual_cost"
                        value={formik.values.actual_cost ?? ''}
                        onChange={formik.handleChange}
                        inputProps={{ min: 0, step: 0.01 }}
                        placeholder="0.00"
                      />
                    </Box>
                  </Stack>

                  {/* Google Drive Folder ID */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={DriveFolder} text="Drive Folder" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <TextField
                        fullWidth
                        size="small"
                        name="google_drive_folder_id"
                        value={formik.values.google_drive_folder_id || ''}
                        onChange={formik.handleChange}
                        placeholder="Folder ID"
                      />
                    </Box>
                  </Stack>

                  {/* Google Calendar ID */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={Event} text="Calendar ID" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <TextField
                        fullWidth
                        size="small"
                        name="google_calendar_id"
                        value={formik.values.google_calendar_id || ''}
                        onChange={formik.handleChange}
                        placeholder="Calendar ID"
                      />
                    </Box>
                  </Stack>

                  {/* Google Chat Space ID */}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                  >
                    <OptionItem Icon={Chat} text="Chat Space ID" />
                    <Box width={{ xs: '100%', sm: '62%' }}>
                      <TextField
                        fullWidth
                        size="small"
                        name="google_chat_space_id"
                        value={formik.values.google_chat_space_id || ''}
                        onChange={formik.handleChange}
                        placeholder="Space ID"
                      />
                    </Box>
                  </Stack>
                </Stack>
              </Box>
            </Stack>
          </Box>
        </DialogContent>
      </form>
    </Dialog>
  );
};

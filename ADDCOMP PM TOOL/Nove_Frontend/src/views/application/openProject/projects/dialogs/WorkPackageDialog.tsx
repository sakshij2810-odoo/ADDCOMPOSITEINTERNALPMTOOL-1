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
  Avatar,
} from '@mui/material';
import { CheckCircle as CheckCircleIcon, Error as ErrorIcon } from '@mui/icons-material';
import dayjs from 'dayjs';
import openProjectService, { Project, WorkPackage, ProjectMember, WorkPackageGroup } from 'src/services/openProjectService';
import { MuiFormFields } from 'src/mui-components';
import { CustomTimePicker } from 'src/components/formsComponents/CustomDatePicker';
import debounce from 'lodash/debounce';
import { AssignmentConflictModal, ConflictItem, TimeSlotConflictModal, TimeSlotConflict, FreeSlot, WorkingHoursSummary } from 'src/components/availability';
import { useAuthContext } from 'src/auth/hooks';
import { WorkPackageGroupAutocomplete } from 'src/components/openproject/WorkPackageGroupAutocomplete';

interface WorkPackageDialogProps {
  open: boolean;
  onClose: (success?: boolean) => void;
  project?: Project;
  workPackage?: WorkPackage | null;
  workPackageGroup?: WorkPackageGroup | null;
  defaultStatusId?: number;
  isGlobalView?: boolean;
  availableProjects?: Project[];
  projectUuid?: string; // For creating task in specific project
  parentTaskUuid?: string; // For creating sub-tasks
  parentTaskName?: string; // Name of the parent task (for sub-task creation display)
  parentWorkPackageName?: string; // Name of the parent work package (for sub-task creation display)
}

const EMPTY_PROJECTS: Project[] = [];

export const WorkPackageDialog: React.FC<WorkPackageDialogProps> = ({
  open,
  onClose,
  project,
  workPackage,
  workPackageGroup,
  defaultStatusId,
  isGlobalView = false,
  availableProjects,
  projectUuid,
  parentTaskUuid,
  parentTaskName,
  parentWorkPackageName,
}) => {
  const { user } = useAuthContext();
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
    start_time: '',  // Time-based scheduling (HH:MM format)
    end_time: '',    // Time-based scheduling (HH:MM format)
    estimated_hours: '',
    remaining_hours: '',
    done_ratio: 0,
  });

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projectSearchInput, setProjectSearchInput] = useState('');
  const [projectOptions, setProjectOptions] = useState<Project[]>([]);
  const [projectLoading, setProjectLoading] = useState(false);

  const [projectMembers, setProjectMembers] = useState<ProjectMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState<ProjectMember | null>(null);

  const [selectedWorkPackageGroup, setSelectedWorkPackageGroup] = useState<WorkPackageGroup | null>(null);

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

  // Availability Conflict Modal State
  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [pendingPayload, setPendingPayload] = useState<any>(null);

  // Time Slot Conflict Modal State
  const [timeSlotConflictModalOpen, setTimeSlotConflictModalOpen] = useState(false);
  const [timeSlotConflicts, setTimeSlotConflicts] = useState<TimeSlotConflict[]>([]);
  const [timeSlotFreeSlots, setTimeSlotFreeSlots] = useState<FreeSlot[]>([]);
  const [timeSlotSummary, setTimeSlotSummary] = useState<WorkingHoursSummary | null>(null);
  const [timeSlotIsDayBlocked, setTimeSlotIsDayBlocked] = useState(false);
  const [timeSlotConflictDate, setTimeSlotConflictDate] = useState('');

  const stringToColor = (string: string) => {
    let hash = 0;
    for (let i = 0; i < string.length; i++) {
      hash = string.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = ['#1976d2', '#388e3c', '#d32f2f', '#7b1fa2', '#f57c00', '#0288d1', '#c2185b'];
    return colors[Math.abs(hash) % colors.length];
  };

  const getInitials = (name: string) => {
    const parts = name.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const fetchProjectMembers = useCallback(async (projectUuid: string) => {
    if (!projectUuid) {
      setProjectMembers([]);
      return;
    }
    setMembersLoading(true);
    try {
      const response = await openProjectService.getProjectMembers(projectUuid);
      if (response.success) {
        setProjectMembers(response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch project members:', error);
      setProjectMembers([]);
    } finally {
      setMembersLoading(false);
    }
  }, []);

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
        start_time: workPackage.start_time || '',
        end_time: workPackage.end_time || '',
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
        start_time: '',
        end_time: '',
        estimated_hours: '',
        remaining_hours: '',
        done_ratio: 0,
      });
      // If projectUuid is provided (e.g., for sub-tasks), find and select that project
      if (projectUuid && stableAvailableProjects.length > 0) {
        const targetProject = stableAvailableProjects.find(p => p.project_uuid === projectUuid);
        setSelectedProject(targetProject || project || null);
      } else {
        setSelectedProject(project || null);
      }
    }

    const mergedOptions = [...stableAvailableProjects];
    if (project && !mergedOptions.find(p => p.project_uuid === project.project_uuid)) {
      mergedOptions.unshift(project);
    }
    setProjectOptions(mergedOptions.length > 0 ? mergedOptions : []);
    setError(null);
    setSelectedAssignee(null);
    
    if (workPackageGroup) {
      setSelectedWorkPackageGroup(workPackageGroup);
    } else if (workPackage?.work_package_group_id) {
      setSelectedWorkPackageGroup({
        id: workPackage.work_package_group_id,
        group_uuid: workPackage.work_package_group_uuid || '',
        name: workPackage.work_package_group_name || '',
        color: workPackage.work_package_group_color || '#1976d2',
        status: 'open',
        position: 0,
        progress: 0,
        project_id: 0,
      });
    } else {
      setSelectedWorkPackageGroup(null);
    }

    // Fetch projects on initial load when in global view and no options available
    if (isGlobalView && mergedOptions.length === 0) {
      fetchProjects();
    }
  }, [open, workPackage?.wp_uuid, workPackageGroup, defaultStatusId, project?.project_uuid, isGlobalView, stableAvailableProjects, fetchMetadata, fetchProjects, projectUuid]);

  useEffect(() => {
    const targetProjectUuid = selectedProject?.project_uuid || project?.project_uuid;
    if (open && targetProjectUuid) {
      fetchProjectMembers(targetProjectUuid);
    }
  }, [open, selectedProject?.project_uuid, project?.project_uuid, fetchProjectMembers]);

  useEffect(() => {
    if (projectMembers.length > 0 && formData.assigned_to_uuid) {
      const assignee = projectMembers.find(m => m.user_uuid === formData.assigned_to_uuid);
      setSelectedAssignee(assignee || null);
    }
  }, [projectMembers, formData.assigned_to_uuid]);

  const handleChange = useCallback((field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleProjectInputChange = useCallback((_event: React.SyntheticEvent, value: string) => {
    setProjectSearchInput(value);
    debouncedFetchProjects(value);
  }, [debouncedFetchProjects]);

  const handleProjectChange = useCallback((_event: React.SyntheticEvent, value: Project | null) => {
    setSelectedProject(value);
    setSelectedAssignee(null);
    setFormData((prev) => ({ ...prev, assigned_to_uuid: '' }));
  }, []);

  const handleAssigneeChange = useCallback((_event: React.SyntheticEvent, value: ProjectMember | null) => {
    setSelectedAssignee(value);
    setFormData((prev) => ({ ...prev, assigned_to_uuid: value?.user_uuid || '' }));
  }, []);

  const performSave = async (payload: any) => {
    const targetProject = selectedProject || project;
    if (!targetProject?.project_uuid) {
      setError('No project selected');
      return;
    }
    try {
      setLoading(true);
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
      setError(err.response?.data?.error?.message || err.message || 'Failed to save task');
      setToast({
        open: true,
        message: `Error: ${err.message}`,
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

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

    setLoading(true);
    setError(null);

    const taskType = types.find(t => t.name?.toLowerCase() === 'task');
    const notAssignedStatus = statuses.find(s => s.name?.toLowerCase() === 'not assigned' || s.name?.toLowerCase() === 'new');
    const assignedStatus = statuses.find(s => s.name?.toLowerCase() === 'assigned' || s.name?.toLowerCase() === 'in progress');
    
    const autoTypeId = formData.type_id ? parseInt(formData.type_id) : (taskType?.id || undefined);
    const autoStatusId = formData.status_id 
      ? parseInt(formData.status_id) 
      : (formData.assigned_to_uuid 
          ? (assignedStatus?.id || undefined) 
          : (notAssignedStatus?.id || undefined));

    const payload: any = {
      subject: formData.subject,
      description: formData.description || undefined,
      type_id: autoTypeId,
      status_id: autoStatusId,
      priority_id: formData.priority_id ? parseInt(formData.priority_id) : undefined,
      assigned_to_uuid: formData.assigned_to_uuid || undefined,
      work_package_group_id: selectedWorkPackageGroup?.id || undefined,
      parent_task_uuid: parentTaskUuid || undefined, // For sub-tasks
      start_date: formData.start_date || undefined,
      due_date: formData.due_date || undefined,
      start_time: formData.start_time || undefined,
      end_time: formData.end_time || undefined,
      estimated_hours: formData.estimated_hours ? parseFloat(formData.estimated_hours) : undefined,
      remaining_hours: formData.remaining_hours ? parseFloat(formData.remaining_hours) : undefined,
      done_ratio: formData.done_ratio,
    };

    // Check time slot conflicts if assignee selected with dates and times
    if (formData.assigned_to_uuid && formData.start_date) {
      try {
        const timeSlotResponse = await openProjectService.checkTimeSlotConflicts({
          assigneeUuid: formData.assigned_to_uuid,
          date: formData.start_date,
          startTime: formData.start_time || undefined,
          endTime: formData.end_time || undefined,
          excludeWpUuid: workPackage?.wp_uuid,
        });
        if (timeSlotResponse.success && timeSlotResponse.data?.hasConflicts) {
          setTimeSlotConflicts(timeSlotResponse.data.conflicts || []);
          setTimeSlotFreeSlots(timeSlotResponse.data.freeSlots || []);
          setTimeSlotSummary(timeSlotResponse.data.summary || null);
          setTimeSlotIsDayBlocked(timeSlotResponse.data.isDayBlocked || false);
          setTimeSlotConflictDate(formData.start_date);
          setPendingPayload(payload);
          setTimeSlotConflictModalOpen(true);
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error('Error checking time slot conflicts:', err);
        // Continue with save if check fails
      }

      // Also check day-level availability (weekends, holidays, leave)
      try {
        const conflictResponse = await openProjectService.checkAssignmentConflicts(
          formData.assigned_to_uuid,
          formData.start_date,
          formData.due_date,
          workPackage?.wp_uuid
        );
        if (conflictResponse.success && conflictResponse.data?.hasConflicts) {
          setConflicts(conflictResponse.data.conflicts);
          setPendingPayload(payload);
          setConflictModalOpen(true);
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error('Error checking availability:', err);
        // Continue with save if check fails
      }
    }

    await performSave(payload);
  };

  const handleAssignAnyway = async () => {
    if (!pendingPayload) return;
    setConflictModalOpen(false);
    await performSave(pendingPayload);
    setPendingPayload(null);
  };

  const handleTimeSlotAssignAnyway = async () => {
    if (!pendingPayload) return;
    setTimeSlotConflictModalOpen(false);
    await performSave(pendingPayload);
    setPendingPayload(null);
  };

  const handleTimeSlotConflictCancel = () => {
    setTimeSlotConflictModalOpen(false);
    setPendingPayload(null);
    setTimeSlotConflicts([]);
    setTimeSlotFreeSlots([]);
    setTimeSlotSummary(null);
    setLoading(false);
  };

  const handleConflictRequestApproval = async () => {
    if (!pendingPayload) return;
    setConflictModalOpen(false);
    setLoading(true);
    
    const targetProject = selectedProject || project;
    
    try {
      const inApprovalStatus = statuses.find(s => s.name === 'In Approval');
      const payloadWithStatus = {
        ...pendingPayload,
        status_id: inApprovalStatus?.id || pendingPayload.status_id,
      };
      
      let savedWpId: number | undefined;
      
      if (!targetProject?.project_uuid) {
        setError('No project selected');
        setLoading(false);
        return;
      }
      
      if (isEditMode && workPackage) {
        await openProjectService.updateWorkPackage(workPackage.wp_uuid, payloadWithStatus);
        savedWpId = workPackage.id;
      } else {
        const createResult = await openProjectService.createWorkPackage(targetProject.project_uuid, payloadWithStatus);
        if (createResult?.success && createResult.data) {
          savedWpId = createResult.data.id;
        }
      }
      
      if (savedWpId && formData.assigned_to_uuid && user?.user_uuid) {
        try {
          await openProjectService.checkAndRequestApproval({
            workPackageId: savedWpId,
            projectId: targetProject?.id,
            assigneeUuid: formData.assigned_to_uuid,
            requesterUuid: user.user_uuid,
            requesterName: user.full_name || user.email || 'Unknown',
            startDate: formData.start_date,
            dueDate: formData.due_date,
            forceAssign: false,
          });
        } catch (approvalErr) {
          console.error('Failed to create approval request:', approvalErr);
        }
      } else if (!savedWpId) {
        console.warn('Work package created but ID not returned - approval request not created');
      }
      
      setToast({
        open: true,
        message: `Task ${isEditMode ? 'updated' : 'created'} - awaiting approval`,
        type: 'success',
      });
      onClose(true);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to save task');
      setToast({
        open: true,
        message: `Error: ${err.message}`,
        type: 'error',
      });
    } finally {
      setLoading(false);
      setPendingPayload(null);
    }
  };

  const showProjectField = isGlobalView;

  return (
    <>
      <Dialog open={open} onClose={() => onClose()} maxWidth="sm" fullWidth>
        <DialogTitle>{isEditMode ? 'Edit Task' : (parentTaskUuid ? 'Create Sub-Task' : 'Create Task')}</DialogTitle>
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

              {(!isGlobalView && project) || (parentTaskUuid && parentTaskName) || parentWorkPackageName ? (
                <Grid item xs={12}>
                  <Box sx={{ 
                    display: 'flex', 
                    flexWrap: 'wrap', 
                    gap: 1, 
                    mb: 0.5,
                    p: 1,
                    bgcolor: 'action.hover',
                    borderRadius: 1,
                  }}>
                    {!isGlobalView && project && (
                      <Typography variant="caption" sx={{ 
                        display: 'inline-flex', 
                        alignItems: 'center',
                        bgcolor: 'background.paper',
                        px: 1,
                        py: 0.5,
                        borderRadius: 0.5,
                        border: '1px solid',
                        borderColor: 'divider',
                      }}>
                        <Box component="span" sx={{ color: 'text.secondary', mr: 0.5 }}>Project:</Box>
                        <Box component="span" sx={{ fontWeight: 600 }}>{project.name}</Box>
                      </Typography>
                    )}
                    {parentWorkPackageName && (
                      <Typography variant="caption" sx={{ 
                        display: 'inline-flex', 
                        alignItems: 'center',
                        bgcolor: 'background.paper',
                        px: 1,
                        py: 0.5,
                        borderRadius: 0.5,
                        border: '1px solid',
                        borderColor: 'divider',
                      }}>
                        <Box component="span" sx={{ color: 'text.secondary', mr: 0.5 }}>WP:</Box>
                        <Box component="span" sx={{ fontWeight: 600 }}>{parentWorkPackageName}</Box>
                      </Typography>
                    )}
                    {parentTaskUuid && parentTaskName && (
                      <Typography variant="caption" sx={{ 
                        display: 'inline-flex', 
                        alignItems: 'center',
                        bgcolor: 'background.paper',
                        px: 1,
                        py: 0.5,
                        borderRadius: 0.5,
                        border: '1px solid',
                        borderColor: 'divider',
                      }}>
                        <Box component="span" sx={{ color: 'text.secondary', mr: 0.5 }}>Task:</Box>
                        <Box component="span" sx={{ fontWeight: 600 }}>{parentTaskName}</Box>
                      </Typography>
                    )}
                  </Box>
                </Grid>
              ) : null}

              {workPackageGroup ? (
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      Work Package Group:
                    </Typography>
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        backgroundColor: workPackageGroup.color || '#1976d2',
                        flexShrink: 0,
                      }}
                    />
                    <Typography variant="body2" fontWeight={500}>
                      {workPackageGroup.name}
                    </Typography>
                  </Box>
                </Grid>
              ) : !parentWorkPackageName && (selectedProject?.project_uuid || project?.project_uuid) && (
                <Grid item xs={12}>
                  <WorkPackageGroupAutocomplete
                    projectUuid={selectedProject?.project_uuid || project?.project_uuid || ''}
                    value={selectedWorkPackageGroup}
                    onChange={setSelectedWorkPackageGroup}
                    label="Work Package Group (Optional)"
                  />
                </Grid>
              )}

              <Grid item xs={12}>
                <MuiFormFields.MuiTextField
                  name="subject"
                  label="Name *"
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
                <MuiFormFields.MuiAutocomplete
                  name="assignee"
                  label="Assignee"
                  value={selectedAssignee}
                  onChange={handleAssigneeChange}
                  options={projectMembers}
                  getOptionLabel={(option: ProjectMember) => option.full_name || 'Unknown'}
                  isOptionEqualToValue={(option: ProjectMember, value: ProjectMember) => 
                    option.user_uuid === value.user_uuid
                  }
                  loading={membersLoading}
                  renderOption={(props, option: ProjectMember) => (
                    <li {...props} key={option.user_uuid}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar
                          src={option.photo || undefined}
                          sx={{
                            width: 32,
                            height: 32,
                            bgcolor: option.photo ? 'transparent' : stringToColor(option.full_name || 'U'),
                            fontSize: 14,
                          }}
                        >
                          {!option.photo && getInitials(option.full_name || 'U')}
                        </Avatar>
                        <Box>
                          <Typography variant="body2">{option.full_name || 'Unknown'}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {option.job_title || option.email || ''}
                          </Typography>
                        </Box>
                      </Box>
                    </li>
                  )}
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
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                  Start Time
                </Typography>
                <CustomTimePicker
                  value={formData.start_time ? `${formData.start_time}:00` : null}
                  onChange={(newValue) => {
                    if (newValue && dayjs(newValue).isValid()) {
                      handleChange('start_time', dayjs(newValue).format('HH:mm'));
                    } else {
                      handleChange('start_time', '');
                    }
                  }}
                  onClear={() => handleChange('start_time', '')}
                  format="HH:mm"
                  fullWidth
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                  End Time
                </Typography>
                <CustomTimePicker
                  value={formData.end_time ? `${formData.end_time}:00` : null}
                  onChange={(newValue) => {
                    if (newValue && dayjs(newValue).isValid()) {
                      handleChange('end_time', dayjs(newValue).format('HH:mm'));
                    } else {
                      handleChange('end_time', '');
                    }
                  }}
                  onClear={() => handleChange('end_time', '')}
                  format="HH:mm"
                  fullWidth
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

      {/* Availability Conflict Modal */}
      <AssignmentConflictModal
        open={conflictModalOpen}
        onClose={() => {
          setConflictModalOpen(false);
          setPendingPayload(null);
          setConflicts([]);
        }}
        conflicts={conflicts}
        assigneeName={selectedAssignee?.full_name || 'Unknown'}
        workPackageSubject={formData.subject}
        onAssignAnyway={handleAssignAnyway}
        onRequestApproval={handleConflictRequestApproval}
      />

      {/* Time Slot Conflict Modal */}
      <TimeSlotConflictModal
        open={timeSlotConflictModalOpen}
        onClose={handleTimeSlotConflictCancel}
        conflicts={timeSlotConflicts}
        freeSlots={timeSlotFreeSlots}
        summary={timeSlotSummary}
        isDayBlocked={timeSlotIsDayBlocked}
        assigneeName={selectedAssignee?.full_name || 'Unknown'}
        date={timeSlotConflictDate}
        workPackageSubject={formData.subject}
        onAssignAnyway={handleTimeSlotAssignAnyway}
        onCancel={handleTimeSlotConflictCancel}
      />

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

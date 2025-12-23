import React, { useState, useMemo, useRef } from 'react';
import {
  Box,
  Typography,
  Popover,
  InputBase,
  Divider,
  List,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Avatar,
  CircularProgress,
  Snackbar,
  Alert,
} from '@mui/material';
import { Check as CheckIcon, Person as PersonIcon } from '@mui/icons-material';
import { openProjectService, ProjectMember } from 'src/services/openProjectService';
import { AssignmentConflictModal, ConflictItem, TimeSlotConflictModal, TimeSlotConflict, FreeSlot, WorkingHoursSummary } from 'src/components/availability';

interface WorkpackageAssigneePopoverProps {
  assignedToUuid: string | undefined;
  assignedToName: string;
  assignedToPhoto?: string | null;
  wpIdentifier: string | number;
  wpId?: number;
  wpUuid?: string;
  projectId?: number;
  projectUuid: string;
  startDate?: string;
  dueDate?: string;
  startTime?: string;
  endTime?: string;
  wpSubject?: string;
  size?: 'small' | 'medium' | 'large';
  onChange?: (userUuid: string, userName: string) => void;
  onSuccess?: () => void;
  disabled?: boolean;
  checkAvailability?: boolean;
  isTask?: boolean;
}

const membersCache: Record<string, ProjectMember[]> = {};

export const WorkpackageAssigneePopover: React.FC<WorkpackageAssigneePopoverProps> = ({
  assignedToUuid,
  assignedToName,
  assignedToPhoto,
  wpIdentifier,
  wpId,
  wpUuid,
  projectId,
  projectUuid,
  startDate,
  dueDate,
  startTime,
  endTime,
  wpSubject,
  size = 'medium',
  onChange,
  onSuccess,
  disabled = false,
  checkAvailability = true,
  isTask = true,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [search, setSearch] = useState('');
  const [members, setMembers] = useState<ProjectMember[]>(membersCache[projectUuid] || []);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const fetchedRef = useRef(false);

  // Day-level conflict modal state (weekends, holidays, leave)
  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [pendingMember, setPendingMember] = useState<ProjectMember | null>(null);
  
  // Time slot conflict modal state (hourly overlaps)
  const [timeSlotConflictModalOpen, setTimeSlotConflictModalOpen] = useState(false);
  const [timeSlotConflicts, setTimeSlotConflicts] = useState<TimeSlotConflict[]>([]);
  const [timeSlotFreeSlots, setTimeSlotFreeSlots] = useState<FreeSlot[]>([]);
  const [timeSlotSummary, setTimeSlotSummary] = useState<WorkingHoursSummary | null>(null);
  const [timeSlotIsDayBlocked, setTimeSlotIsDayBlocked] = useState(false);
  const [timeSlotConflictDate, setTimeSlotConflictDate] = useState<string>('');
  
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'info' | 'warning' | 'error' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const sizeStyles = useMemo(() => ({
    small: {
      avatarSize: 20,
      fontSize: 11,
      gap: 0.5,
    },
    medium: {
      avatarSize: 28,
      fontSize: 13,
      gap: 1,
    },
    large: {
      avatarSize: 32,
      fontSize: 14,
      gap: 1,
    },
  }), [])[size];

  const fetchMembers = async () => {
    if (!projectUuid) return;
    if (membersCache[projectUuid]) {
      setMembers(membersCache[projectUuid]);
      return;
    }
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    
    setLoading(true);
    try {
      const response = await openProjectService.getProjectMembers(projectUuid);
      if (response.success && response.data) {
        membersCache[projectUuid] = response.data;
        setMembers(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch project members:', error);
      fetchedRef.current = false;
    } finally {
      setLoading(false);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (disabled) return;
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    fetchMembers();
  };

  const handleClose = () => {
    setAnchorEl(null);
    setSearch('');
  };

  const getInitials = (name: string) => {
    const parts = name.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const getUserInfo = () => {
    try {
      const userInfo = localStorage.getItem('user_info');
      if (userInfo) {
        return JSON.parse(userInfo);
      }
    } catch (e) {
      console.error('Failed to parse user info:', e);
    }
    return null;
  };

  const performAssignment = async (memberToAssign: ProjectMember | null) => {
    const newUuid = memberToAssign?.user_uuid || null;
    setUpdating(true);
    try {
      const response = await openProjectService.updateWorkPackage(wpIdentifier.toString(), {
        assigned_to_uuid: newUuid as any,
      });

      if (response.success) {
        const newName = memberToAssign?.full_name || '';
        delete membersCache[projectUuid];
        onChange?.(newUuid || '', newName);
        onSuccess?.();
        handleClose();
        setSnackbar({ open: true, message: 'Assignee updated successfully', severity: 'success' });
      }
    } catch (error) {
      console.error('Failed to update work package assignee:', error);
      setSnackbar({ open: true, message: 'Failed to update assignee', severity: 'error' });
    } finally {
      setUpdating(false);
    }
  };

  const handleSelect = async (selectedMember: ProjectMember | null) => {
    const newUuid = selectedMember?.user_uuid || null;
    const currentUuid = assignedToUuid || null;
    if (newUuid === currentUuid || updating) return;

    // Skip availability checking if disabled or no dates
    if (!selectedMember || !checkAvailability || (!startDate && !dueDate)) {
      await performAssignment(selectedMember);
      return;
    }

    // Availability checking only applies to Tasks (not Projects or Work Packages)
    if (!isTask) {
      await performAssignment(selectedMember);
      return;
    }

    setUpdating(true);
    try {
      // First, check time slot conflicts (hourly overlaps) if we have time information
      const checkDate = startDate?.split('T')[0] || dueDate?.split('T')[0];
      if (checkDate && selectedMember.user_uuid) {
        const timeSlotResponse = await openProjectService.checkTimeSlotConflicts({
          assigneeUuid: selectedMember.user_uuid,
          date: checkDate,
          startTime,
          endTime,
          excludeWpUuid: wpUuid,
        });

        if (timeSlotResponse.success && timeSlotResponse.data?.hasConflicts) {
          // Store pending member and show time slot conflict modal
          setPendingMember(selectedMember);
          setTimeSlotConflicts(timeSlotResponse.data.conflicts || []);
          setTimeSlotFreeSlots(timeSlotResponse.data.freeSlots || []);
          setTimeSlotSummary(timeSlotResponse.data.summary || null);
          setTimeSlotIsDayBlocked(timeSlotResponse.data.isDayBlocked || false);
          setTimeSlotConflictDate(checkDate);
          setTimeSlotConflictModalOpen(true);
          handleClose();
          setUpdating(false);
          return;
        }
      }

      // Then, check day-level conflicts (weekends, holidays, leave)
      const conflictResponse = await openProjectService.checkAssignmentConflicts(
        selectedMember.user_uuid,
        startDate,
        dueDate,
        wpUuid
      );

      if (conflictResponse.success && conflictResponse.data?.hasConflicts) {
        setPendingMember(selectedMember);
        setConflicts(conflictResponse.data.conflicts);
        setConflictModalOpen(true);
        handleClose();
      } else {
        await performAssignment(selectedMember);
      }
    } catch (error) {
      console.error('Failed to check availability:', error);
      await performAssignment(selectedMember);
    } finally {
      setUpdating(false);
    }
  };

  const handleAssignAnyway = async () => {
    if (!pendingMember) return;

    const userInfo = getUserInfo();
    const numericWpId = wpId || (typeof wpIdentifier === 'number' ? wpIdentifier : parseInt(wpIdentifier.toString(), 10));

    const response = await openProjectService.checkAndRequestApproval({
      workPackageId: numericWpId,
      projectId,
      assigneeUuid: pendingMember.user_uuid,
      requesterUuid: userInfo?.user_uuid || '',
      requesterName: userInfo?.full_name || userInfo?.name || 'Unknown',
      startDate,
      dueDate,
      forceAssign: true,
    });

    if (response.success && response.data?.assigned) {
      delete membersCache[projectUuid];
      onChange?.(pendingMember.user_uuid, pendingMember.full_name || '');
      onSuccess?.();
      setSnackbar({ open: true, message: 'Task assigned despite conflicts', severity: 'warning' });
    }
  };

  const handleRequestApproval = async () => {
    if (!pendingMember) return;

    const userInfo = getUserInfo();
    const numericWpId = wpId || (typeof wpIdentifier === 'number' ? wpIdentifier : parseInt(wpIdentifier.toString(), 10));

    const response = await openProjectService.checkAndRequestApproval({
      workPackageId: numericWpId,
      projectId,
      assigneeUuid: pendingMember.user_uuid,
      requesterUuid: userInfo?.user_uuid || '',
      requesterName: userInfo?.full_name || userInfo?.name || 'Unknown',
      startDate,
      dueDate,
      forceAssign: false,
    });

    if (response.success) {
      if (response.data?.approvalRequired) {
        setSnackbar({
          open: true,
          message: `Approval request sent to ${pendingMember.full_name}`,
          severity: 'info',
        });
      } else if (response.data?.assigned) {
        delete membersCache[projectUuid];
        onChange?.(pendingMember.user_uuid, pendingMember.full_name || '');
        onSuccess?.();
        setSnackbar({ open: true, message: 'Task assigned successfully', severity: 'success' });
      }
    }
  };

  // Handler for time slot conflict modal - assign anyway
  const handleTimeSlotAssignAnyway = async () => {
    if (pendingMember) {
      await performAssignment(pendingMember);
      setSnackbar({ open: true, message: 'Task assigned despite time conflicts', severity: 'warning' });
    }
    setTimeSlotConflictModalOpen(false);
    setTimeSlotConflictDate('');
    setPendingMember(null);
  };

  // Handler for time slot conflict modal - cancel
  const handleTimeSlotCancel = () => {
    setTimeSlotConflictModalOpen(false);
    setTimeSlotConflictDate('');
    setPendingMember(null);
  };

  const filteredMembers = members.filter((member) => {
    const fullName = (member.full_name || '').toLowerCase();
    const searchLower = search.toLowerCase();
    return fullName.includes(searchLower) || (member.email || '').toLowerCase().includes(searchLower);
  });

  const open = Boolean(anchorEl);

  const stringToColor = (string: string) => {
    let hash = 0;
    for (let i = 0; i < string.length; i++) {
      hash = string.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = ['#1976d2', '#388e3c', '#d32f2f', '#7b1fa2', '#f57c00', '#0288d1', '#c2185b'];
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <>
      <Box
        onClick={handleClick}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: sizeStyles.gap,
          cursor: disabled ? 'default' : 'pointer',
          opacity: disabled ? 0.6 : 1,
          py: 0.5,
          px: 1,
          borderRadius: 1,
          transition: 'background-color 0.2s, opacity 0.2s',
          '&:hover': disabled ? {} : { backgroundColor: 'rgba(0,0,0,0.04)', opacity: 0.8 },
        }}
      >
        <Avatar
          src={assignedToPhoto || undefined}
          sx={{
            width: sizeStyles.avatarSize,
            height: sizeStyles.avatarSize,
            fontSize: sizeStyles.avatarSize * 0.45,
            bgcolor: assignedToName ? stringToColor(assignedToName) : '#bdbdbd',
          }}
        >
          {assignedToName ? getInitials(assignedToName) : <PersonIcon sx={{ fontSize: sizeStyles.avatarSize * 0.6 }} />}
        </Avatar>
        <Typography sx={{ fontSize: sizeStyles.fontSize, fontWeight: 500 }}>
          {assignedToName || 'Unassigned'}
        </Typography>
        {updating && (
          <CircularProgress size={14} sx={{ ml: 0.5 }} />
        )}
      </Box>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        PaperProps={{
          sx: {
            mt: 1.5,
            minWidth: 280,
            maxHeight: 400,
            overflow: 'auto',
            borderRadius: 2,
          },
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Box sx={{ px: 2, pt: 1 }}>
          <InputBase
            placeholder="Search assignee..."
            fullWidth
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{
              border: '1px solid #ccc',
              borderRadius: 1,
              px: 1.5,
              py: 0.5,
              fontSize: 14,
            }}
            autoFocus
          />
        </Box>
        <Divider sx={{ my: 1 }} />

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <List dense sx={{ py: 0 }}>
            <ListItemButton
              selected={!assignedToUuid}
              onClick={() => handleSelect(null)}
              disabled={updating}
              sx={{
                '&.Mui-selected': { backgroundColor: '#e3f2fd' },
              }}
            >
              <ListItemAvatar sx={{ minWidth: 40 }}>
                <Avatar sx={{ width: 32, height: 32, bgcolor: '#bdbdbd' }}>
                  <PersonIcon fontSize="small" />
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary="Unassigned"
                primaryTypographyProps={{ fontSize: 14, color: 'text.secondary' }}
              />
              {!assignedToUuid && <CheckIcon fontSize="small" color="primary" />}
            </ListItemButton>

            <Divider sx={{ my: 0.5 }} />

            {filteredMembers.map((member) => (
              <ListItemButton
                key={member.user_uuid}
                selected={member.user_uuid === assignedToUuid}
                onClick={() => handleSelect(member)}
                disabled={updating}
                sx={{
                  '&.Mui-selected': { backgroundColor: '#e3f2fd' },
                }}
              >
                <ListItemAvatar sx={{ minWidth: 40 }}>
                  <Avatar
                    src={member.photo || undefined}
                    sx={{
                      width: 32,
                      height: 32,
                      bgcolor: stringToColor(member.full_name || 'U'),
                    }}
                  >
                    {getInitials(member.full_name || 'U')}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={member.full_name || 'Unknown'}
                  secondary={member.job_title || member.email}
                  primaryTypographyProps={{ fontSize: 14, fontWeight: 500 }}
                  secondaryTypographyProps={{ fontSize: 12 }}
                />
                {member.user_uuid === assignedToUuid && <CheckIcon fontSize="small" color="primary" />}
              </ListItemButton>
            ))}

            {filteredMembers.length === 0 && !loading && (
              <Box sx={{ py: 2, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  No team members found
                </Typography>
              </Box>
            )}
          </List>
        )}
      </Popover>

      <AssignmentConflictModal
        open={conflictModalOpen}
        onClose={() => {
          setConflictModalOpen(false);
          setPendingMember(null);
          setConflicts([]);
        }}
        conflicts={conflicts}
        assigneeName={pendingMember?.full_name || 'Unknown'}
        workPackageSubject={wpSubject}
        onAssignAnyway={handleAssignAnyway}
        onRequestApproval={handleRequestApproval}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      <TimeSlotConflictModal
        open={timeSlotConflictModalOpen}
        onClose={handleTimeSlotCancel}
        conflicts={timeSlotConflicts}
        freeSlots={timeSlotFreeSlots}
        summary={timeSlotSummary}
        isDayBlocked={timeSlotIsDayBlocked}
        assigneeName={pendingMember?.full_name || 'Unknown'}
        date={timeSlotConflictDate}
        workPackageSubject={wpSubject}
        onAssignAnyway={handleTimeSlotAssignAnyway}
        onCancel={handleTimeSlotCancel}
      />
    </>
  );
};

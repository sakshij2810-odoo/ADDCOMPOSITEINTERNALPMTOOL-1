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
} from '@mui/material';
import { Check as CheckIcon, Person as PersonIcon } from '@mui/icons-material';
import { openProjectService } from 'src/services/openProjectService';
import axios_base_api from 'src/utils/axios-base-api';

interface UserOption {
  user_uuid: string;
  first_name: string;
  last_name: string | null;
  photo: string | null;
  email?: string;
  job_title?: string | null;
}

interface WorkpackageAssigneePopoverProps {
  assignedToUuid: string | undefined;
  assignedToName: string;
  assignedToPhoto?: string | null;
  wpIdentifier: string | number;
  size?: 'small' | 'medium' | 'large';
  onChange?: (userUuid: string, userName: string) => void;
  onSuccess?: () => void;
  disabled?: boolean;
}

let cachedUsers: UserOption[] | null = null;

export const WorkpackageAssigneePopover: React.FC<WorkpackageAssigneePopoverProps> = ({
  assignedToUuid,
  assignedToName,
  assignedToPhoto,
  wpIdentifier,
  size = 'medium',
  onChange,
  onSuccess,
  disabled = false,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState<UserOption[]>(cachedUsers || []);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const fetchedRef = useRef(false);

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

  const fetchUsers = async () => {
    if (cachedUsers) {
      setUsers(cachedUsers);
      return;
    }
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    
    setLoading(true);
    try {
      const res = await axios_base_api.get('/api/v1/user/get-user?status=ACTIVE');
      if (res.data?.data) {
        cachedUsers = res.data.data;
        setUsers(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
      fetchedRef.current = false;
    } finally {
      setLoading(false);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (disabled) return;
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    fetchUsers();
  };

  const handleClose = () => {
    setAnchorEl(null);
    setSearch('');
  };

  const getFullName = (user: UserOption) => {
    return `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Unknown';
  };

  const getInitials = (name: string) => {
    const parts = name.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const handleSelect = async (selectedUser: UserOption | null) => {
    const newUuid = selectedUser?.user_uuid || null;
    const currentUuid = assignedToUuid || null;
    if (newUuid === currentUuid || updating) return;

    setUpdating(true);
    try {
      const response = await openProjectService.updateWorkPackage(wpIdentifier.toString(), {
        assigned_to_uuid: newUuid as any,
      });

      if (response.success) {
        const newName = selectedUser ? getFullName(selectedUser) : '';
        onChange?.(newUuid || '', newName);
        onSuccess?.();
        handleClose();
      }
    } catch (error) {
      console.error('Failed to update work package assignee:', error);
    } finally {
      setUpdating(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const fullName = getFullName(user).toLowerCase();
    const searchLower = search.toLowerCase();
    return fullName.includes(searchLower) || (user.email || '').toLowerCase().includes(searchLower);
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
          '&:hover': disabled ? {} : { opacity: 0.8 },
          py: 0.5,
          px: 1,
          borderRadius: 1,
          transition: 'background-color 0.2s',
          '&:hover': disabled ? {} : { backgroundColor: 'rgba(0,0,0,0.04)' },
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

            {filteredUsers.map((user) => (
              <ListItemButton
                key={user.user_uuid}
                selected={user.user_uuid === assignedToUuid}
                onClick={() => handleSelect(user)}
                disabled={updating}
                sx={{
                  '&.Mui-selected': { backgroundColor: '#e3f2fd' },
                }}
              >
                <ListItemAvatar sx={{ minWidth: 40 }}>
                  <Avatar
                    src={user.photo || undefined}
                    sx={{
                      width: 32,
                      height: 32,
                      bgcolor: stringToColor(getFullName(user)),
                    }}
                  >
                    {getInitials(getFullName(user))}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={getFullName(user)}
                  secondary={user.job_title || user.email}
                  primaryTypographyProps={{ fontSize: 14, fontWeight: 500 }}
                  secondaryTypographyProps={{ fontSize: 12 }}
                />
                {user.user_uuid === assignedToUuid && <CheckIcon fontSize="small" color="primary" />}
              </ListItemButton>
            ))}

            {filteredUsers.length === 0 && !loading && (
              <Box sx={{ py: 2, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  No users found
                </Typography>
              </Box>
            )}
          </List>
        )}
      </Popover>
    </>
  );
};

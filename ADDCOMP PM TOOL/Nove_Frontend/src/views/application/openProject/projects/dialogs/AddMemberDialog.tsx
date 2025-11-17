import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Autocomplete,
  CircularProgress,
  Alert,
  Chip,
  Box
} from '@mui/material';
import axios from 'axios';
import openProjectService from 'src/services/openProjectService';

interface User {
  user_uuid: string;
  full_name: string;
  email: string;
  photo?: string;
}

interface Role {
  id: number;
  name: string;
}

interface AddMemberDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  projectUuid: string;
}

export const AddMemberDialog: React.FC<AddMemberDialogProps> = ({
  open,
  onClose,
  onSuccess,
  projectUuid
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    if (open) {
      fetchUsers();
      fetchRoles();
      setSelectedUser(null);
      setSelectedRoles([]);
      setError(null);
    }
  }, [open]);

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const token = localStorage.getItem('accessToken');
      const response = await axios.get('/api/v1/company/get-users', {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          pageNo: 1,
          itemPerPage: 1000
        }
      });
      
      if (response.data.data) {
        setUsers(Array.isArray(response.data.data) ? response.data.data : [response.data.data]);
      }
    } catch (err: any) {
      console.error('Error fetching users:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await openProjectService.getRoles();
      if (response.data) {
        setRoles(response.data);
      }
    } catch (err: any) {
      console.error('Error fetching roles:', err);
    }
  };

  const handleSubmit = async () => {
    if (!selectedUser) {
      setError('Please select a user');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await openProjectService.addProjectMember(projectUuid, {
        user_uuid: selectedUser.user_uuid,
        role_ids: selectedRoles.map(r => r.id)
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Error adding member:', err);
      setError(err.response?.data?.error?.message || 'Failed to add member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add Project Member</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ mt: 2 }}>
          <Autocomplete
            options={users}
            getOptionLabel={(option) => `${option.full_name} (${option.email})`}
            value={selectedUser}
            onChange={(_, newValue) => setSelectedUser(newValue)}
            loading={loadingUsers}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Select User"
                required
                InputProps={{
                  ...params.InputProps,
                  endAdornment: (
                    <>
                      {loadingUsers ? <CircularProgress color="inherit" size={20} /> : null}
                      {params.InputProps.endAdornment}
                    </>
                  ),
                }}
              />
            )}
          />

          <Autocomplete
            multiple
            options={roles}
            getOptionLabel={(option) => option.name}
            value={selectedRoles}
            onChange={(_, newValue) => setSelectedRoles(newValue)}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Roles (optional)"
                sx={{ mt: 2 }}
              />
            )}
            renderTags={(value, getTagProps) =>
              value.map((option, index) => (
                <Chip label={option.name} {...getTagProps({ index })} />
              ))
            }
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !selectedUser}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          Add Member
        </Button>
      </DialogActions>
    </Dialog>
  );
};

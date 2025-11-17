import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Avatar,
  Chip,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  PersonAdd as PersonAddIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';
import openProjectService, { Project, ProjectMember } from 'src/services/openProjectService';
import { AddMemberDialog } from '../dialogs/AddMemberDialog';

interface ProjectMembersTabProps {
  project: Project;
  onRefresh: () => void;
}

export const ProjectMembersTab: React.FC<ProjectMembersTabProps> = ({ project, onRefresh }) => {
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  useEffect(() => {
    fetchMembers();
  }, [project.project_uuid]);

  const fetchMembers = async () => {
    if (!project.project_uuid) return;

    try {
      setLoading(true);
      setError(null);
      const response = await openProjectService.getProjectMembers(project.project_uuid);
      
      console.log('👥 [MEMBERS TAB] Fetched members response:', response);
      console.log('👥 [MEMBERS TAB] Members data:', response.data);
      console.log('👥 [MEMBERS TAB] First member ID:', response.data?.[0]?.id);
      
      if (response.success) {
        setMembers(response.data);
      }
    } catch (err: any) {
      console.error('Error fetching members:', err);
      setError(err.response?.data?.error?.message || 'Failed to fetch members');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (member: ProjectMember) => {
    console.log('👥 [MEMBERS TAB] Attempting to remove member:', member);
    console.log('👥 [MEMBERS TAB] Member ID:', member.id);
    console.log('👥 [MEMBERS TAB] Project UUID:', project.project_uuid);
    
    if (!member.id) {
      console.error('👥 [MEMBERS TAB] ERROR: Member ID is undefined!');
      setError('Cannot remove member: Missing member ID');
      return;
    }
    
    if (!project.project_uuid || !window.confirm(`Remove ${member.full_name || 'this member'} from the project?`)) {
      return;
    }

    try {
      await openProjectService.removeProjectMember(project.project_uuid, member.id);
      fetchMembers();
      onRefresh();
    } catch (err: any) {
      console.error('Error removing member:', err);
      setError(err.response?.data?.error?.message || 'Failed to remove member');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">
          Project Members ({members.length})
        </Typography>
        <Button
          variant="contained"
          startIcon={<PersonAddIcon />}
          onClick={() => setAddDialogOpen(true)}
        >
          Add Member
        </Button>
      </Box>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Member</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Department</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {members.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                    <Typography variant="body2" color="text.secondary">
                      No members yet. Add members to start collaborating.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                members.map((member) => (
                  <TableRow key={member.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar src={member.photo || undefined} sx={{ width: 40, height: 40 }}>
                          {member.full_name?.charAt(0)}
                        </Avatar>
                        <Box>
                          <Typography variant="subtitle2">
                            {member.full_name || 'Unknown'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {member.job_title}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>{member.email}</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                        {member.roles && member.roles.length > 0 ? (
                          member.roles.map((role) => (
                            <Chip
                              key={role.role_id}
                              label={role.role_name}
                              size="small"
                              variant="outlined"
                            />
                          ))
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            No role
                          </Typography>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>{member.department || '-'}</TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        onClick={() => handleRemoveMember(member)}
                        color="error"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {project.project_uuid && (
        <AddMemberDialog
          open={addDialogOpen}
          onClose={() => setAddDialogOpen(false)}
          onSuccess={() => {
            setAddDialogOpen(false);
            fetchMembers();
            onRefresh();
          }}
          projectUuid={project.project_uuid}
        />
      )}
    </Box>
  );
};

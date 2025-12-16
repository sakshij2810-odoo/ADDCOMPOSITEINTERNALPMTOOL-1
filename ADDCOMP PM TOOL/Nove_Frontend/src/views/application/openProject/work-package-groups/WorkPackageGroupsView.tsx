import React, { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Stack,
  Typography,
  Box,
  Card,
  CardContent,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  CircularProgress,
  Alert,
  TextField,
  InputAdornment,
  LinearProgress,
  Tooltip,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from '@mui/material';
import {
  FolderOpen as GroupIcon,
  MoreVert as MoreVertIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  Search as SearchIcon,
  Visibility as ViewIcon,
} from '@mui/icons-material';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { ButtonWithWriteAccess } from 'src/security/components/ButtonWithWriteAccess';
import { MODULE_KEYS } from 'src/constants/enums';
import { Iconify } from 'src/components/iconify';
import openProjectService, { WorkPackageGroup } from 'src/services/openProjectService';
import { WorkPackageGroupDialog } from './WorkPackageGroupDialog';
import { fDate } from 'src/utils/format-time';
import { useNavigate } from 'react-router-dom';

const STATUS_COLORS: Record<string, 'default' | 'primary' | 'success' | 'warning'> = {
  open: 'primary',
  in_progress: 'warning',
  completed: 'success',
  on_hold: 'default',
};

const STATUS_LABELS: Record<string, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  completed: 'Completed',
  on_hold: 'On Hold',
};

export const WorkPackageGroupsView: React.FC = () => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<WorkPackageGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedGroup, setSelectedGroup] = useState<WorkPackageGroup | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editGroup, setEditGroup] = useState<WorkPackageGroup | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchGroups = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await openProjectService.getWorkPackageGroups({
        search: search || undefined,
        limit: rowsPerPage,
        offset: page * rowsPerPage,
        sort_by: 'create_ts',
        sort_order: 'desc',
      });

      if (response.success) {
        setGroups(response.data || []);
        setTotal(response.pagination?.total || response.data?.length || 0);
      } else {
        throw new Error(response.message || 'Failed to load work package groups');
      }
    } catch (err: any) {
      console.error('Failed to fetch work package groups:', err);
      setError(err.message || 'Failed to load work package groups');
    } finally {
      setLoading(false);
    }
  }, [search, page, rowsPerPage]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
    setPage(0);
  };

  const handlePageChange = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, group: WorkPackageGroup) => {
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    setSelectedGroup(group);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleCreateClick = () => {
    setEditGroup(null);
    setDialogOpen(true);
  };

  const handleEditClick = () => {
    if (selectedGroup) {
      setEditGroup(selectedGroup);
      setDialogOpen(true);
    }
    handleMenuClose();
  };

  const handleDeleteClick = () => {
    setDeleteConfirmOpen(true);
    handleMenuClose();
  };

  const handleConfirmDelete = async () => {
    if (!selectedGroup) return;

    setDeleting(true);
    try {
      const response = await openProjectService.deleteWorkPackageGroup(selectedGroup.group_uuid);
      if (response.success) {
        fetchGroups();
      } else {
        throw new Error(response.message || 'Failed to delete work package group');
      }
    } catch (err: any) {
      console.error('Failed to delete work package group:', err);
      setError(err.message || 'Failed to delete work package group');
    } finally {
      setDeleting(false);
      setDeleteConfirmOpen(false);
      setSelectedGroup(null);
    }
  };

  const handleDialogClose = (success?: boolean) => {
    setDialogOpen(false);
    setEditGroup(null);
    if (success) {
      fetchGroups();
    }
  };

  const handleRowClick = (group: WorkPackageGroup) => {
    if (group.project_uuid) {
      navigate(`/openproject/projects/${group.project_uuid}/work-packages?group=${group.group_uuid}`);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack spacing={3}>
        <Box>
          <CustomBreadcrumbs
            heading=""
            links={[
              { name: 'Dashboard', href: '/' },
              { name: 'OpenProjects', href: '/openproject/projects' },
              { name: 'Work Package Groups' },
            ]}
            action={
              <ButtonWithWriteAccess
                module={MODULE_KEYS.USERS}
                onClick={handleCreateClick}
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
              >
                Create New Group
              </ButtonWithWriteAccess>
            }
          />

          <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
            <GroupIcon sx={{ fontSize: 40, color: 'primary.main' }} />
            <Box>
              <Typography variant="h4" gutterBottom sx={{ mb: 0 }}>
                Work Package Groups
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Organize tasks into logical groups within projects
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Card>
          <CardContent>
            <Box sx={{ mb: 2 }}>
              <TextField
                size="small"
                placeholder="Search groups..."
                value={search}
                onChange={handleSearchChange}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
                sx={{ width: 300 }}
              />
            </Box>

            {loading && groups.length === 0 ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : error ? (
              <Alert severity="error">{error}</Alert>
            ) : groups.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <GroupIcon sx={{ fontSize: 64, color: 'text.secondary', opacity: 0.5, mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  No work package groups found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Create your first work package group to organize tasks
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={handleCreateClick}
                >
                  Create Group
                </Button>
              </Box>
            ) : (
              <>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Name</TableCell>
                        <TableCell>Project</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Progress</TableCell>
                        <TableCell>Tasks</TableCell>
                        <TableCell>Due Date</TableCell>
                        <TableCell align="right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {groups.map((group) => (
                        <TableRow
                          key={group.group_uuid}
                          hover
                          onClick={() => handleRowClick(group)}
                          sx={{ cursor: 'pointer' }}
                        >
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Box
                                sx={{
                                  width: 12,
                                  height: 12,
                                  borderRadius: '50%',
                                  backgroundColor: group.color || '#1976d2',
                                }}
                              />
                              <Typography variant="body2" fontWeight={500}>
                                {group.name}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" color="text.secondary">
                              {group.project_name || '-'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={STATUS_LABELS[group.status] || group.status}
                              color={STATUS_COLORS[group.status] || 'default'}
                              size="small"
                            />
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 100 }}>
                              <LinearProgress
                                variant="determinate"
                                value={group.progress || 0}
                                sx={{ flex: 1, height: 6, borderRadius: 3 }}
                              />
                              <Typography variant="caption" color="text.secondary">
                                {group.progress || 0}%
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">
                              {group.task_count || 0}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" color="text.secondary">
                              {group.due_date ? fDate(group.due_date) : '-'}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <IconButton
                              size="small"
                              onClick={(e) => handleMenuOpen(e, group)}
                            >
                              <MoreVertIcon />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>

                <TablePagination
                  component="div"
                  count={total}
                  page={page}
                  onPageChange={handlePageChange}
                  rowsPerPage={rowsPerPage}
                  onRowsPerPageChange={handleRowsPerPageChange}
                  rowsPerPageOptions={[5, 10, 25, 50]}
                />
              </>
            )}
          </CardContent>
        </Card>
      </Stack>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => selectedGroup && handleRowClick(selectedGroup)}>
          <ListItemIcon>
            <ViewIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>View Tasks</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleEditClick}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleDeleteClick} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <WorkPackageGroupDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        group={editGroup}
        isGlobalView={true}
      />

      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Delete Work Package Group</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete the work package group "{selectedGroup?.name}"?
            This action cannot be undone. Tasks assigned to this group will be unassigned.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelete}
            color="error"
            variant="contained"
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={20} /> : null}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default WorkPackageGroupsView;

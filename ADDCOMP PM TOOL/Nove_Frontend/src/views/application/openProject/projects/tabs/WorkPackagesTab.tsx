import React, { useState, useEffect, useMemo } from 'react';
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
  Alert,
  Toolbar,
  TextField,
  InputAdornment,
  Menu,
  MenuItem,
  Stack,
  LinearProgress,
  Tooltip,
  TablePagination,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  MoreVert as MoreVertIcon,
} from '@mui/icons-material';
import openProjectService, { Project, WorkPackage } from 'src/services/openProjectService';
import { WorkPackageDialog } from '../dialogs/WorkPackageDialog';
import { UsersAutoSearchByRole } from 'src/views/application/management/user-profiles/views/auto-search/UsersAutoSearchByRole';
import type { IUserProfile } from 'src/redux';

interface WorkPackagesTabProps {
  project: Project;
  onRefresh?: () => void;
}

export const WorkPackagesTab: React.FC<WorkPackagesTabProps> = ({ project, onRefresh }) => {
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWorkPackage, setEditingWorkPackage] = useState<WorkPackage | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedWP, setSelectedWP] = useState<WorkPackage | null>(null);
  const [types, setTypes] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [priorities, setPriorities] = useState<any[]>([]);
  const [filters, setFilters] = useState({
    type_id: '',
    status_id: '',
    priority_id: '',
    assigned_to_uuid: '',
  });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [totalCount, setTotalCount] = useState(0);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    if (project.project_uuid) {
      fetchWorkPackages();
    }
  }, [project.project_uuid, debouncedSearchTerm, filters, page, rowsPerPage]);

  const fetchMetadata = async () => {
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
    } catch (err) {
      console.error('Error fetching metadata:', err);
    }
  };

  const fetchWorkPackages = async () => {
    if (!project.project_uuid) return;

    try {
      setLoading(true);
      setError(null);
      const response = await openProjectService.getWorkPackages(project.project_uuid, {
        search: debouncedSearchTerm || undefined,
        type_id: filters.type_id ? parseInt(filters.type_id) : undefined,
        status_id: filters.status_id ? parseInt(filters.status_id) : undefined,
        priority_id: filters.priority_id ? parseInt(filters.priority_id) : undefined,
        assigned_to_uuid: filters.assigned_to_uuid || undefined,
        limit: rowsPerPage,
        offset: page * rowsPerPage,
        sort_by: 'id',
        sort_order: 'desc',
      });

      if (response.success) {
        setWorkPackages(response.data);
        setTotalCount(response.total !== undefined ? response.total : 0);
      }
    } catch (err: any) {
      console.error('Error fetching work packages:', err);
      setError(err.response?.data?.error?.message || 'Failed to fetch work packages');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (field: string, value: any) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(0);
  };

  const handleClearFilters = () => {
    setFilters({
      type_id: '',
      status_id: '',
      priority_id: '',
      assigned_to_uuid: '',
    });
    setSearchTerm('');
    setPage(0);
  };

  const handleChangePage = (_: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleCreate = () => {
    setEditingWorkPackage(null);
    setDialogOpen(true);
  };

  const handleEdit = (workPackage: WorkPackage) => {
    setEditingWorkPackage(workPackage);
    setDialogOpen(true);
    setAnchorEl(null);
  };

  const handleDelete = async (workPackage: WorkPackage) => {
    if (!window.confirm(`Delete work package "${workPackage.subject}"?`)) {
      return;
    }

    try {
      await openProjectService.deleteWorkPackage(workPackage.wp_uuid);
      fetchWorkPackages();
      onRefresh?.();
      setAnchorEl(null);
    } catch (err: any) {
      console.error('Error deleting work package:', err);
      setError(err.response?.data?.error?.message || 'Failed to delete work package');
    }
  };

  const handleDialogClose = (success?: boolean) => {
    setDialogOpen(false);
    setEditingWorkPackage(null);
    if (success) {
      fetchWorkPackages();
      onRefresh?.();
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, workPackage: WorkPackage) => {
    setAnchorEl(event.currentTarget);
    setSelectedWP(workPackage);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedWP(null);
  };

  const getStatusColor = (statusName?: string, statusColor?: string): 'default' | 'success' | 'warning' | 'error' | 'info' => {
    if (statusColor) {
      if (statusColor.includes('green')) return 'success';
      if (statusColor.includes('blue')) return 'info';
      if (statusColor.includes('orange') || statusColor.includes('yellow')) return 'warning';
      if (statusColor.includes('red')) return 'error';
    }
    return 'default';
  };

  const getPriorityColor = (priorityName?: string): 'default' | 'error' | 'warning' | 'info' => {
    if (!priorityName) return 'default';
    const lower = priorityName.toLowerCase();
    if (lower.includes('high') || lower.includes('urgent')) return 'error';
    if (lower.includes('normal')) return 'warning';
    return 'info';
  };

  if (!project?.project_uuid) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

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
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Stack spacing={2} sx={{ mb: 2 }}>
        <Toolbar sx={{ px: 0, gap: 2, flexWrap: 'wrap' }}>
          <TextField
            placeholder="Search work packages..."
            size="small"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
            sx={{ minWidth: 250 }}
          />
          <TextField
            select
            size="small"
            label="Type"
            value={filters.type_id}
            onChange={(e) => handleFilterChange('type_id', e.target.value)}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">All Types</MenuItem>
            {types.map((type) => (
              <MenuItem key={type.id} value={type.id}>
                {type.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Status"
            value={filters.status_id}
            onChange={(e) => handleFilterChange('status_id', e.target.value)}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">All Statuses</MenuItem>
            {statuses.map((status) => (
              <MenuItem key={status.id} value={status.id}>
                {status.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Priority"
            value={filters.priority_id}
            onChange={(e) => handleFilterChange('priority_id', e.target.value)}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">All Priorities</MenuItem>
            {priorities.map((priority) => (
              <MenuItem key={priority.id} value={priority.id}>
                {priority.name}
              </MenuItem>
            ))}
          </TextField>
          <Box sx={{ minWidth: 200 }}>
            <UsersAutoSearchByRole
              label="Assignee"
              value={filters.assigned_to_uuid}
              onSelect={(selectedUser: IUserProfile | null) => {
                handleFilterChange('assigned_to_uuid', selectedUser?.user_uuid || '');
              }}
              size="small"
            />
          </Box>
          <Button
            size="small"
            onClick={handleClearFilters}
            disabled={!searchTerm && !filters.type_id && !filters.status_id && !filters.priority_id && !filters.assigned_to_uuid}
          >
            Clear Filters
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreate}
          >
            Create Work Package
          </Button>
        </Toolbar>
      </Stack>

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell width="50">ID</TableCell>
                <TableCell>Subject</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Assignee</TableCell>
                <TableCell>Progress</TableCell>
                <TableCell width="100" align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {workPackages.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                    <Typography variant="body2" color="text.secondary">
                      No work packages yet. Create one to get started.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                workPackages.map((wp) => (
                  <TableRow key={wp.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        #{wp.id}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {wp.subject}
                      </Typography>
                      {wp.parent_subject && (
                        <Typography variant="caption" color="text.secondary">
                          Parent: {wp.parent_subject}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {wp.type_name ? (
                        <Chip
                          label={wp.type_name}
                          size="small"
                          sx={{
                            bgcolor: wp.type_color || undefined,
                            color: 'white',
                          }}
                        />
                      ) : (
                        <Typography variant="body2" color="text.secondary">-</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {wp.status_name ? (
                        <Chip
                          label={wp.status_name}
                          size="small"
                          color={getStatusColor(wp.status_name, wp.status_color)}
                          variant={wp.status_is_closed ? 'filled' : 'outlined'}
                        />
                      ) : (
                        <Typography variant="body2" color="text.secondary">-</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {wp.priority_name ? (
                        <Chip
                          label={wp.priority_name}
                          size="small"
                          color={getPriorityColor(wp.priority_name)}
                          variant="outlined"
                        />
                      ) : (
                        <Typography variant="body2" color="text.secondary">-</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {wp.assigned_to_name ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar
                            src={wp.assigned_to_photo || undefined}
                            sx={{ width: 28, height: 28 }}
                          >
                            {wp.assigned_to_name.charAt(0)}
                          </Avatar>
                          <Typography variant="body2">
                            {wp.assigned_to_name}
                          </Typography>
                        </Box>
                      ) : (
                        <Typography variant="body2" color="text.secondary">Unassigned</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Tooltip title={`${wp.done_ratio || 0}% complete`}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LinearProgress
                            variant="determinate"
                            value={wp.done_ratio || 0}
                            sx={{ flexGrow: 1, height: 6, borderRadius: 1 }}
                          />
                          <Typography variant="caption" color="text.secondary">
                            {wp.done_ratio || 0}%
                          </Typography>
                        </Box>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        onClick={(e) => handleMenuOpen(e, wp)}
                      >
                        <MoreVertIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={totalCount}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[10, 25, 50, 100]}
        />
      </Card>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => selectedWP && handleEdit(selectedWP)}>
          <EditIcon fontSize="small" sx={{ mr: 1 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={() => selectedWP && handleDelete(selectedWP)}>
          <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
          Delete
        </MenuItem>
      </Menu>

      {dialogOpen && (
        <WorkPackageDialog
          open={dialogOpen}
          onClose={handleDialogClose}
          project={project}
          workPackage={editingWorkPackage || undefined}
        />
      )}
    </Box>
  );
};

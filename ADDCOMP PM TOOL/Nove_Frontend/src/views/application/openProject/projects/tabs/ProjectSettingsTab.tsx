import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  Typography,
  Grid,
  FormControlLabel,
  Switch,
  TextField,
  MenuItem,
  Button,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Chip,
  Autocomplete,
  Tooltip
} from '@mui/material';
import { 
  Save as SaveIcon, 
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  AttachMoney as MoneyIcon,
  CloudSync as SyncIcon,
  Link as LinkIcon,
  LinkOff as LinkOffIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import openProjectService, { Project } from 'src/services/openProjectService';
import { fCurrency } from 'src/utils/format-number';

interface GoogleSpace {
  space_id: string;
  space_name: string;
  space_type: string;
  space_full_name: string;
  member_count: number;
}

interface Budget {
  id: number;
  budget_uuid: string;
  project_id: number;
  subject: string;
  description?: string;
  fixed_date?: string;
  base_amount: number;
  total_labor_cost?: number;
  total_unit_cost?: number;
  total_amount?: number;
  created_at?: string;
}

interface BudgetFormData {
  subject: string;
  description: string;
  fixed_date: string;
  base_amount: number;
}

interface ProjectSettingsTabProps {
  project: Project;
  onRefresh: () => void;
}

export const ProjectSettingsTab: React.FC<ProjectSettingsTabProps> = ({ project, onRefresh }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: project.name || '',
    identifier: project.identifier || '',
    description: project.description || '',
    start_date: project.start_date ? new Date(project.start_date).toISOString().split('T')[0] : '',
    due_date: project.due_date ? new Date(project.due_date).toISOString().split('T')[0] : '',
    progress: project.progress || 0,
    is_public: project.is_public || false,
    status: project.status || 'active'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  // Budget state
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loadingBudgets, setLoadingBudgets] = useState(false);
  const [budgetDialogOpen, setBudgetDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [budgetFormData, setBudgetFormData] = useState<BudgetFormData>({
    subject: '',
    description: '',
    fixed_date: '',
    base_amount: 0
  });
  const [savingBudget, setSavingBudget] = useState(false);

  // Google Integration state
  const [googleSpaces, setGoogleSpaces] = useState<GoogleSpace[]>([]);
  const [loadingSpaces, setLoadingSpaces] = useState(false);
  const [selectedSpace, setSelectedSpace] = useState<GoogleSpace | null>(null);
  const [syncStatus, setSyncStatus] = useState<any>(null);
  const [loadingSyncStatus, setLoadingSyncStatus] = useState(false);
  const [linkingSpace, setLinkingSpace] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  // Delete confirmation state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteSyncInfo, setDeleteSyncInfo] = useState<{
    hasGoogleSync: boolean;
    hasChatSpace: boolean;
    chatSpaceName: string | null;
    taskListCount: number;
  } | null>(null);
  const [loadingDeleteInfo, setLoadingDeleteInfo] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Fetch budgets for this project
  const fetchBudgets = useCallback(async () => {
    if (!project.project_uuid) return;
    
    setLoadingBudgets(true);
    try {
      const response = await openProjectService.getBudgets({ project_uuid: project.project_uuid });
      if (response.success) {
        setBudgets(Array.isArray(response.data) ? response.data : []);
      }
    } catch (err) {
      console.error('Error fetching budgets:', err);
    } finally {
      setLoadingBudgets(false);
    }
  }, [project.project_uuid]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  // Fetch Google sync status
  const fetchSyncStatus = useCallback(async () => {
    if (!project.project_uuid) return;
    
    setLoadingSyncStatus(true);
    setGoogleError(null);
    try {
      const response = await openProjectService.getGoogleSyncStatus(project.project_uuid);
      if (response.success) {
        setSyncStatus(response.data);
      }
    } catch (err: any) {
      console.error('Error fetching sync status:', err);
    } finally {
      setLoadingSyncStatus(false);
    }
  }, [project.project_uuid]);

  // Fetch user's Google Spaces
  const fetchGoogleSpaces = async () => {
    setLoadingSpaces(true);
    setGoogleError(null);
    try {
      const response = await openProjectService.getUserGoogleSpaces();
      if (response.success && response.data?.spaces) {
        setGoogleSpaces(response.data.spaces);
      }
    } catch (err: any) {
      console.error('Error fetching Google spaces:', err);
      setGoogleError(err.response?.data?.error?.message || 'Failed to fetch Google Chat Spaces. Please re-authenticate with Google.');
    } finally {
      setLoadingSpaces(false);
    }
  };

  useEffect(() => {
    fetchSyncStatus();
  }, [fetchSyncStatus]);

  // Link project to Google Space
  const handleLinkSpace = async () => {
    if (!project.project_uuid || !selectedSpace) return;
    
    setLinkingSpace(true);
    setGoogleError(null);
    try {
      await openProjectService.linkProjectToGoogleSpace(project.project_uuid, {
        google_space_id: selectedSpace.space_full_name,
        google_space_name: selectedSpace.space_name
      });
      await fetchSyncStatus();
      setSelectedSpace(null);
    } catch (err: any) {
      console.error('Error linking space:', err);
      setGoogleError(err.response?.data?.error?.message || 'Failed to link Google Chat Space');
    } finally {
      setLinkingSpace(false);
    }
  };

  // Unlink project from Google Space
  const handleUnlinkSpace = async () => {
    if (!project.project_uuid) return;
    if (!window.confirm('Are you sure you want to unlink this project from Google Chat Space?')) return;
    
    setLinkingSpace(true);
    try {
      await openProjectService.unlinkProjectFromGoogleSpace(project.project_uuid);
      await fetchSyncStatus();
    } catch (err: any) {
      console.error('Error unlinking space:', err);
      setGoogleError(err.response?.data?.error?.message || 'Failed to unlink Google Chat Space');
    } finally {
      setLinkingSpace(false);
    }
  };

  // Toggle sync enabled
  const handleToggleSync = async (enabled: boolean) => {
    if (!project.project_uuid) return;
    
    try {
      await openProjectService.toggleProjectGoogleSync(project.project_uuid, enabled);
      await fetchSyncStatus();
    } catch (err: any) {
      console.error('Error toggling sync:', err);
      setGoogleError(err.response?.data?.error?.message || 'Failed to toggle sync');
    }
  };

  const handleOpenBudgetDialog = (budget?: Budget) => {
    if (budget) {
      setEditingBudget(budget);
      setBudgetFormData({
        subject: budget.subject || '',
        description: budget.description || '',
        fixed_date: budget.fixed_date ? budget.fixed_date.split('T')[0] : '',
        base_amount: budget.base_amount || 0
      });
    } else {
      setEditingBudget(null);
      setBudgetFormData({
        subject: '',
        description: '',
        fixed_date: '',
        base_amount: 0
      });
    }
    setBudgetDialogOpen(true);
  };

  const handleCloseBudgetDialog = () => {
    setBudgetDialogOpen(false);
    setEditingBudget(null);
  };

  const handleSaveBudget = async () => {
    if (!budgetFormData.subject.trim()) {
      return;
    }
    
    setSavingBudget(true);
    try {
      if (editingBudget) {
        await openProjectService.updateBudget(editingBudget.budget_uuid, {
          subject: budgetFormData.subject,
          description: budgetFormData.description || undefined,
          fixed_date: budgetFormData.fixed_date || undefined,
          base_amount: Number(budgetFormData.base_amount) || 0
        });
      } else {
        await openProjectService.createBudget({
          project_uuid: project.project_uuid!,
          subject: budgetFormData.subject,
          description: budgetFormData.description || undefined,
          fixed_date: budgetFormData.fixed_date || undefined,
          base_amount: Number(budgetFormData.base_amount) || 0
        });
      }
      
      handleCloseBudgetDialog();
      fetchBudgets();
    } catch (err) {
      console.error('Error saving budget:', err);
    } finally {
      setSavingBudget(false);
    }
  };

  const handleDeleteBudget = async (budgetUuid: string) => {
    if (!window.confirm('Are you sure you want to delete this budget?')) {
      return;
    }
    
    try {
      await openProjectService.deleteBudget(budgetUuid);
      fetchBudgets();
    } catch (err) {
      console.error('Error deleting budget:', err);
    }
  };

  // Delete project handlers
  const handleOpenDeleteDialog = async () => {
    setDeleteDialogOpen(true);
    setLoadingDeleteInfo(true);
    
    try {
      const response = await openProjectService.getProjectGoogleSyncInfo(project.project_uuid!);
      if (response.success) {
        setDeleteSyncInfo(response.data);
      }
    } catch (err) {
      console.error('Error fetching sync info:', err);
      setDeleteSyncInfo(null);
    } finally {
      setLoadingDeleteInfo(false);
    }
  };

  const handleCloseDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setDeleteSyncInfo(null);
  };

  const handleConfirmDelete = async () => {
    if (!project.project_uuid) return;
    
    setDeleting(true);
    try {
      const hasGoogleResources = deleteSyncInfo?.hasChatSpace || (deleteSyncInfo?.taskListCount || 0) > 0;
      await openProjectService.deleteProject(project.project_uuid, hasGoogleResources);
      handleCloseDeleteDialog();
      navigate('/openProjects');
    } catch (err) {
      console.error('Error deleting project:', err);
      setError('Failed to delete project');
    } finally {
      setDeleting(false);
    }
  };

  const handleChange = (field: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [field]: event.target.type === 'checkbox' 
        ? (event.target as HTMLInputElement).checked 
        : event.target.value,
    });
    setSuccess(false);
  };

  const handleSave = async () => {
    if (!project.project_uuid) return;

    try {
      setLoading(true);
      setError(null);
      setSuccess(false);

      // Prepare payload with proper type coercion and validation
      const payload: any = {
        name: formData.name,
        identifier: formData.identifier,
        description: formData.description,
        progress: Number(formData.progress) || 0,
        is_public: formData.is_public,
        status: formData.status,
      };

      // Only include dates if they have values (avoid empty strings)
      if (formData.start_date) {
        payload.start_date = formData.start_date;
      }
      if (formData.due_date) {
        payload.due_date = formData.due_date;
      }

      await openProjectService.updateProject(project.project_uuid, payload);
      
      setSuccess(true);
      onRefresh();
    } catch (err: any) {
      console.error('Error updating settings:', err);
      setError(err.response?.data?.error?.message || 'Failed to update settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          Settings updated successfully
        </Alert>
      )}

      <Card sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 3 }}>
          Project Settings
        </Typography>

        <Grid container spacing={3}>
          {/* Basic Information */}
          <Grid item xs={12}>
            <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
              Basic Information
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Project Name"
              value={formData.name}
              onChange={handleChange('name')}
              required
              helperText="The display name of the project"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Identifier"
              value={formData.identifier}
              onChange={handleChange('identifier')}
              helperText="URL-safe unique identifier (lowercase, hyphens)"
              inputProps={{ style: { fontFamily: 'monospace' } }}
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              rows={4}
              label="Description"
              value={formData.description}
              onChange={handleChange('description')}
              helperText="Detailed project description"
            />
          </Grid>

          {/* Dates & Progress */}
          <Grid item xs={12} sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
              Schedule & Progress
            </Typography>
          </Grid>

          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              type="date"
              label="Start Date"
              value={formData.start_date}
              onChange={handleChange('start_date')}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              type="date"
              label="Due Date"
              value={formData.due_date}
              onChange={handleChange('due_date')}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              type="number"
              label="Progress (%)"
              value={formData.progress}
              onChange={handleChange('progress')}
              inputProps={{ min: 0, max: 100 }}
              helperText={`${formData.progress}% complete`}
            />
          </Grid>

          {/* Status & Visibility */}
          <Grid item xs={12} sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
              Status & Visibility
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Status"
              value={formData.status}
              onChange={handleChange('status')}
            >
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="on_hold">On Hold</MenuItem>
              <MenuItem value="archived">Archived</MenuItem>
            </TextField>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Switch
                  checked={formData.is_public}
                  onChange={handleChange('is_public')}
                />
              }
              label="Public Project (visible to all users)"
            />
          </Grid>

          {/* Actions */}
          <Grid item xs={12} sx={{ mt: 2 }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                variant="contained"
                startIcon={loading ? <CircularProgress size={20} /> : <SaveIcon />}
                onClick={handleSave}
                disabled={loading}
              >
                Save Changes
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Card>

      {/* Budgets Section */}
      <Card sx={{ p: 3, mt: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <MoneyIcon color="primary" />
            <Typography variant="h6">Project Budgets</Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenBudgetDialog()}
            size="small"
          >
            Add Budget
          </Button>
        </Box>

        {loadingBudgets ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : budgets.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <MoneyIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
            <Typography variant="body1" color="text.secondary">
              No budgets created yet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Create a budget to track planned vs actual costs
            </Typography>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => handleOpenBudgetDialog()}
            >
              Create First Budget
            </Button>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Subject</TableCell>
                  <TableCell>Fixed Date</TableCell>
                  <TableCell align="right">Base Amount</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {budgets.map((budget) => (
                  <TableRow key={budget.budget_uuid} hover>
                    <TableCell>
                      <Stack>
                        <Typography variant="body2" fontWeight={600}>
                          {budget.subject}
                        </Typography>
                        {budget.description && (
                          <Typography variant="caption" color="text.secondary">
                            {budget.description}
                          </Typography>
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      {budget.fixed_date ? new Date(budget.fixed_date).toLocaleDateString() : '-'}
                    </TableCell>
                    <TableCell align="right">
                      {fCurrency(budget.base_amount || 0)}
                    </TableCell>
                    <TableCell align="right">
                      <Chip 
                        label={fCurrency(budget.total_amount || budget.base_amount || 0)}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenBudgetDialog(budget)}
                        color="primary"
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteBudget(budget.budget_uuid)}
                        color="error"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Google Integration Section */}
      <Card sx={{ p: 3, mt: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SyncIcon color="primary" />
            <Typography variant="h6">Google Workspace Integration</Typography>
          </Box>
          <Tooltip title="Refresh sync status">
            <IconButton onClick={fetchSyncStatus} disabled={loadingSyncStatus} size="small">
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>

        {googleError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setGoogleError(null)}>
            {googleError}
          </Alert>
        )}

        {loadingSyncStatus ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : syncStatus?.isLinked ? (
          <Box>
            <Alert severity="success" sx={{ mb: 2 }}>
              This project is linked to Google Chat Space: <strong>{syncStatus.googleChatSpaceName || syncStatus.googleChatSpaceId}</strong>
            </Alert>
            
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">Space Name</Typography>
                <Typography variant="body1" fontWeight="medium">
                  {syncStatus.googleChatSpaceName || 'Unknown Space'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">Sync Status</Typography>
                <Chip 
                  label={syncStatus.syncEnabled ? 'Sync Enabled' : 'Sync Disabled'}
                  color={syncStatus.syncEnabled ? 'success' : 'default'}
                  size="small"
                />
              </Grid>
              <Grid item xs={12}>
                <Typography variant="body2" color="text.secondary">Space ID</Typography>
                <Typography variant="body1" sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                  {syncStatus.googleChatSpaceId}
                </Typography>
              </Grid>
            </Grid>

            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mt: 2 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={syncStatus.syncEnabled || false}
                    onChange={(e) => handleToggleSync(e.target.checked)}
                  />
                }
                label="Auto-sync work packages to Google"
              />
              <Button
                variant="outlined"
                color="error"
                startIcon={<LinkOffIcon />}
                onClick={handleUnlinkSpace}
                disabled={linkingSpace}
                size="small"
              >
                Unlink Space
              </Button>
            </Box>
          </Box>
        ) : (
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Link this project to a Google Chat Space to enable automatic syncing of work packages 
              to Google Tasks and Calendar, with notifications sent to the space.
            </Typography>

            <Stack direction="row" spacing={2} alignItems="flex-start">
              <Autocomplete
                sx={{ minWidth: 300 }}
                options={googleSpaces}
                getOptionLabel={(option) => option.space_name}
                value={selectedSpace}
                onChange={(_, newValue) => setSelectedSpace(newValue)}
                onOpen={() => {
                  if (googleSpaces.length === 0) {
                    fetchGoogleSpaces();
                  }
                }}
                loading={loadingSpaces}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Google Chat Space"
                    placeholder="Choose a space..."
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loadingSpaces ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
                renderOption={(props, option) => (
                  <li {...props} key={option.space_id}>
                    <Box>
                      <Typography variant="body2">{option.space_name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {option.member_count} members
                      </Typography>
                    </Box>
                  </li>
                )}
              />
              <Button
                variant="contained"
                startIcon={linkingSpace ? <CircularProgress size={16} /> : <LinkIcon />}
                onClick={handleLinkSpace}
                disabled={!selectedSpace || linkingSpace}
              >
                Link Space
              </Button>
            </Stack>
          </Box>
        )}
      </Card>

      {/* Budget Dialog */}
      <Dialog open={budgetDialogOpen} onClose={handleCloseBudgetDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingBudget ? 'Edit Budget' : 'Create Budget'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Subject"
              value={budgetFormData.subject}
              onChange={(e) => setBudgetFormData({ ...budgetFormData, subject: e.target.value })}
              required
              placeholder="e.g., Q1 2025 Development Budget"
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Description"
              value={budgetFormData.description}
              onChange={(e) => setBudgetFormData({ ...budgetFormData, description: e.target.value })}
              placeholder="Optional description of the budget"
            />
            <TextField
              fullWidth
              type="date"
              label="Fixed Date"
              value={budgetFormData.fixed_date}
              onChange={(e) => setBudgetFormData({ ...budgetFormData, fixed_date: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              fullWidth
              type="number"
              label="Base Amount"
              value={budgetFormData.base_amount}
              onChange={(e) => setBudgetFormData({ ...budgetFormData, base_amount: Number(e.target.value) || 0 })}
              inputProps={{ min: 0, step: 0.01 }}
              InputProps={{
                startAdornment: <Typography sx={{ mr: 1 }}>$</Typography>
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseBudgetDialog}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveBudget}
            disabled={savingBudget || !budgetFormData.subject.trim()}
            startIcon={savingBudget ? <CircularProgress size={16} /> : <SaveIcon />}
          >
            {editingBudget ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <Card sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, color: 'error.main' }}>
          Danger Zone
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Once you archive or delete a project, there is no going back. Please be certain.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="outlined" color="warning">
            Archive Project
          </Button>
          <Button 
            variant="outlined" 
            color="error"
            onClick={handleOpenDeleteDialog}
            startIcon={<DeleteIcon />}
          >
            Delete Project
          </Button>
        </Box>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={handleCloseDeleteDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ color: 'error.main' }}>
          Delete Project
        </DialogTitle>
        <DialogContent>
          <Alert severity="error" sx={{ mb: 2 }}>
            This action cannot be undone. This will permanently delete the project "{project.name}" and all its data.
          </Alert>

          {loadingDeleteInfo ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
              <CircularProgress size={24} />
            </Box>
          ) : deleteSyncInfo && (deleteSyncInfo.hasChatSpace || deleteSyncInfo.taskListCount > 0) ? (
            <Alert severity="warning" sx={{ mb: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                This will also delete the following Google resources:
              </Typography>
              <Box component="ul" sx={{ m: 0, pl: 2 }}>
                {deleteSyncInfo.hasChatSpace && (
                  <li>
                    <Typography variant="body2">
                      Google Chat Space: <strong>{deleteSyncInfo.chatSpaceName || 'Linked Space'}</strong>
                    </Typography>
                  </li>
                )}
                {deleteSyncInfo.taskListCount > 0 && (
                  <li>
                    <Typography variant="body2">
                      <strong>{deleteSyncInfo.taskListCount}</strong> Google Task List{deleteSyncInfo.taskListCount > 1 ? 's' : ''} (one per member)
                    </Typography>
                  </li>
                )}
              </Box>
            </Alert>
          ) : null}

          <Typography variant="body2" color="text.secondary">
            All work packages, members, budgets, and associated data will be permanently removed.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDeleteDialog} disabled={deleting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDelete}
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={16} /> : <DeleteIcon />}
          >
            {deleting ? 'Deleting...' : 'Yes, Delete Project'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

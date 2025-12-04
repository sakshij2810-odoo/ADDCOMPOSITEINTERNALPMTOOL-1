import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Container,
  Stack,
  Button,
  IconButton,
  Grid,
  Chip,
  Avatar,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tooltip,
  Paper,
  Divider,
  ToggleButton,
  ToggleButtonGroup,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab,
  LinearProgress,
} from '@mui/material';
import {
  AttachMoney as CostsIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Assessment,
  AccountBalance,
  Receipt,
  FilterList,
  Download,
} from '@mui/icons-material';
import { useDispatch } from 'react-redux';
import { openSnackbarDialog } from 'src/redux/child-reducers/loading-and-snackbar/loading-and-snackbar.reducer';
import { openProjectService, Project, WorkPackage } from 'src/services/openProjectService';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { fCurrency } from 'src/utils/format-number';
import { MuiFormFields } from 'src/mui-components';

const stringToColor = (string: string) => {
  let hash = 0;
  for (let i = 0; i < string.length; i += 1) {
    hash = string.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = '#';
  for (let i = 0; i < 3; i += 1) {
    const value = (hash >> (i * 8)) & 0xff;
    color += `00${value.toString(16)}`.slice(-2);
  }
  return color;
};

interface CostType {
  id: number;
  name: string;
  unit: string;
  unit_plural: string;
  is_default: boolean;
}

interface CostEntry {
  id: number;
  entry_uuid: string;
  work_package_id?: number;
  project_id?: number;
  user_uuid: string;
  cost_type_id: number;
  units: number;
  cost_per_unit: number;
  total_cost: number;
  comments?: string;
  spent_on: string;
  work_package_subject?: string;
  wp_uuid?: string;
  project_name?: string;
  project_uuid?: string;
  cost_type_name?: string;
  cost_type_unit?: string;
  user_name?: string;
  user_photo?: string;
}

interface Budget {
  id: number;
  budget_uuid: string;
  project_id: number;
  subject: string;
  description?: string;
  fixed_date?: string;
  base_amount: number;
  project_name?: string;
  project_uuid?: string;
  created_by_name?: string;
  planned_labor_cost: number;
  planned_unit_cost: number;
  total_planned: number;
  spent_labor_cost: number;
  spent_unit_cost: number;
  total_spent: number;
}

interface CostReport {
  group_by: string;
  labor_summary: any[];
  unit_summary: any[];
  totals: {
    total_hours: number;
    total_labor_cost: number;
    total_unit_cost: number;
    grand_total: number;
  };
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel: React.FC<TabPanelProps> = ({ children, value, index }) => (
  <div role="tabpanel" hidden={value !== index}>
    {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
  </div>
);

const formatDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const CostEntryDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onSave: (entry: Partial<CostEntry & { project_uuid?: string; wp_uuid?: string }>) => void;
  entry?: CostEntry | null;
  costTypes: CostType[];
}> = ({ open, onClose, onSave, entry, costTypes }) => {
  const [formData, setFormData] = useState({
    cost_type_id: entry?.cost_type_id || '',
    units: entry?.units || 1,
    cost_per_unit: entry?.cost_per_unit || 0,
    comments: entry?.comments || '',
    spent_on: entry?.spent_on || formatDateKey(new Date()),
  });
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedWorkPackage, setSelectedWorkPackage] = useState<WorkPackage | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingWorkPackages, setLoadingWorkPackages] = useState(false);

  useEffect(() => {
    if (open) {
      fetchProjects();
    }
  }, [open]);

  useEffect(() => {
    if (entry) {
      setFormData({
        cost_type_id: entry.cost_type_id,
        units: entry.units,
        cost_per_unit: entry.cost_per_unit,
        comments: entry.comments || '',
        spent_on: entry.spent_on,
      });
      if (entry.project_uuid) {
        const proj = projects.find(p => p.project_uuid === entry.project_uuid);
        setSelectedProject(proj || null);
      }
    } else {
      setFormData({
        cost_type_id: costTypes.find(ct => ct.is_default)?.id || 0,
        units: 1,
        cost_per_unit: 0,
        comments: '',
        spent_on: formatDateKey(new Date()),
      });
      setSelectedProject(null);
      setSelectedWorkPackage(null);
    }
  }, [entry, costTypes, projects]);

  useEffect(() => {
    if (selectedProject?.project_uuid) {
      fetchWorkPackages(selectedProject.project_uuid);
    } else {
      setWorkPackages([]);
      setSelectedWorkPackage(null);
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    setLoadingProjects(true);
    try {
      const response = await openProjectService.getProjects({ limit: 100, status: 'ACTIVE' });
      if (response.success) {
        setProjects(response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      setLoadingProjects(false);
    }
  };

  const fetchWorkPackages = async (projectUuid: string) => {
    setLoadingWorkPackages(true);
    try {
      const response = await openProjectService.getWorkPackages(projectUuid, { limit: 100 });
      if (response.success) {
        setWorkPackages(response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch work packages:', error);
    } finally {
      setLoadingWorkPackages(false);
    }
  };

  const selectedCostType = costTypes.find(ct => ct.id === formData.cost_type_id);
  const totalCost = formData.units * formData.cost_per_unit;

  const handleSubmit = () => {
    onSave({
      ...formData,
      cost_type_id: typeof formData.cost_type_id === 'number' ? formData.cost_type_id : Number(formData.cost_type_id),
      project_uuid: selectedProject?.project_uuid,
      wp_uuid: selectedWorkPackage?.wp_uuid,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{entry ? 'Edit Cost Entry' : 'Log Cost'}</DialogTitle>
      <DialogContent>
        <Stack spacing={3} sx={{ mt: 2 }}>
          <MuiFormFields.MuiAutocomplete
            name="project"
            label="Project"
            placeholder="Select a project"
            value={selectedProject}
            onChange={(_, value) => setSelectedProject(value as Project | null)}
            options={projects}
            getOptionLabel={(option) => (option as Project).name || ''}
            loading={loadingProjects}
            renderOption={(props, option) => (
              <li {...props}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Avatar
                    sx={{ width: 24, height: 24, bgcolor: stringToColor((option as Project).name), fontSize: 12 }}
                  >
                    {(option as Project).name.charAt(0)}
                  </Avatar>
                  <Typography variant="body2">{(option as Project).name}</Typography>
                </Stack>
              </li>
            )}
          />
          
          <MuiFormFields.MuiAutocomplete
            name="work_package"
            label="Work Package"
            placeholder={selectedProject ? "Select a work package" : "Select a project first"}
            value={selectedWorkPackage}
            onChange={(_, value) => setSelectedWorkPackage(value as WorkPackage | null)}
            options={workPackages}
            getOptionLabel={(option) => `#${(option as WorkPackage).wp_number || (option as WorkPackage).id} ${(option as WorkPackage).subject}`}
            loading={loadingWorkPackages}
            disabled={!selectedProject}
            renderOption={(props, option) => (
              <li {...props}>
                <Stack>
                  <Typography variant="body2" fontWeight={600}>
                    #{(option as WorkPackage).wp_number || (option as WorkPackage).id} {(option as WorkPackage).subject}
                  </Typography>
                  {(option as WorkPackage).type_name && (
                    <Typography variant="caption" color="text.secondary">
                      {(option as WorkPackage).type_name}
                    </Typography>
                  )}
                </Stack>
              </li>
            )}
          />
          
          <FormControl fullWidth required>
            <InputLabel>Cost Type</InputLabel>
            <Select
              value={formData.cost_type_id}
              onChange={(e) => setFormData({ ...formData, cost_type_id: e.target.value as number })}
              label="Cost Type"
            >
              {costTypes.map((ct) => (
                <MenuItem key={ct.id} value={ct.id}>
                  {ct.name} ({ct.unit})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <MuiFormFields.MuiDatePickerV3
            label="Date"
            value={formData.spent_on || ''}
            onChange={(date) => setFormData({ ...formData, spent_on: date || '' })}
          />
          
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <MuiFormFields.MuiNumberField
                name="units"
                label={`Units (${selectedCostType?.unit_plural || 'units'})`}
                value={formData.units}
                onChange={(e) => setFormData({ ...formData, units: parseFloat(e.target.value) || 0 })}
                inputProps={{ min: 0.01, step: 0.01 }}
              />
            </Grid>
            <Grid item xs={6}>
              <MuiFormFields.MuiNumberField
                name="cost_per_unit"
                label="Cost per Unit"
                value={formData.cost_per_unit}
                onChange={(e) => setFormData({ ...formData, cost_per_unit: parseFloat(e.target.value) || 0 })}
                inputProps={{ min: 0, step: 0.01 }}
              />
            </Grid>
          </Grid>
          <Box sx={{ p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Total Cost
            </Typography>
            <Typography variant="h5" color="primary.main">
              {fCurrency(totalCost)}
            </Typography>
          </Box>
          <MuiFormFields.MuiTextField
            name="comments"
            label="Comments"
            value={formData.comments}
            onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
            multiline
            rows={2}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={!formData.cost_type_id || formData.units <= 0}
        >
          {entry ? 'Update' : 'Log Cost'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const CostsView: React.FC = () => {
  const dispatch = useDispatch();
  const [tabIndex, setTabIndex] = useState(0);
  const [costTypes, setCostTypes] = useState<CostType[]>([]);
  const [costEntries, setCostEntries] = useState<CostEntry[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [costReport, setCostReport] = useState<CostReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<CostEntry | null>(null);
  const [reportGroupBy, setReportGroupBy] = useState<'project' | 'user' | 'work_package'>('project');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [typesRes, entriesRes, budgetsRes, reportRes] = await Promise.all([
        openProjectService.getCostTypes(),
        openProjectService.getCostEntries({ limit: 100 }),
        openProjectService.getBudgets({ limit: 100 }),
        openProjectService.getCostReport({ group_by: reportGroupBy }),
      ]);

      if (typesRes.success && Array.isArray(typesRes.data)) setCostTypes(typesRes.data);
      if (entriesRes.success && Array.isArray(entriesRes.data)) setCostEntries(entriesRes.data);
      if (budgetsRes.success && Array.isArray(budgetsRes.data)) setBudgets(budgetsRes.data);
      if (reportRes.success && reportRes.data) setCostReport(reportRes.data);
    } catch (error) {
      console.error('Error fetching costs data:', error);
      dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to load costs data' }));
    } finally {
      setLoading(false);
    }
  }, [reportGroupBy, dispatch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveEntry = async (entryData: Partial<CostEntry & { project_uuid?: string; wp_uuid?: string }>) => {
    try {
      if (selectedEntry) {
        const response = await openProjectService.updateCostEntry(selectedEntry.entry_uuid, {
          cost_type_id: entryData.cost_type_id,
          units: entryData.units,
          cost_per_unit: entryData.cost_per_unit,
          comments: entryData.comments,
          spent_on: entryData.spent_on,
        });
        if (response.success) {
          dispatch(openSnackbarDialog({ variant: 'success', message: 'Cost entry updated' }));
        }
      } else {
        const response = await openProjectService.createCostEntry({
          cost_type_id: entryData.cost_type_id!,
          units: entryData.units!,
          cost_per_unit: entryData.cost_per_unit,
          comments: entryData.comments,
          spent_on: entryData.spent_on!,
          project_uuid: entryData.project_uuid,
          wp_uuid: entryData.wp_uuid,
        });
        if (response.success) {
          dispatch(openSnackbarDialog({ variant: 'success', message: 'Cost entry created' }));
        }
      }
      setDialogOpen(false);
      fetchData();
    } catch (error) {
      dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to save cost entry' }));
    }
  };

  const handleDeleteEntry = async (entry: CostEntry) => {
    if (window.confirm('Are you sure you want to delete this cost entry?')) {
      try {
        const response = await openProjectService.deleteCostEntry(entry.entry_uuid);
        if (response.success) {
          dispatch(openSnackbarDialog({ variant: 'success', message: 'Cost entry deleted' }));
          fetchData();
        }
      } catch (error) {
        dispatch(openSnackbarDialog({ variant: 'error', message: 'Failed to delete cost entry' }));
      }
    }
  };

  const totalCostEntries = (costEntries || []).reduce((sum, e) => sum + (e.total_cost || 0), 0);

  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <CustomBreadcrumbs
          heading="Time & Costs"
          links={[
            { name: 'Dashboard', href: '/' },
            { name: 'Time & Costs' },
          ]}
          action={
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setSelectedEntry(null);
                setDialogOpen(true);
              }}
            >
              Log Cost
            </Button>
          }
        />

        <Grid container spacing={3}>
          <Grid item xs={12} md={3}>
            <Card sx={{ bgcolor: 'primary.main', color: 'primary.contrastText' }}>
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <CostsIcon sx={{ fontSize: 40 }} />
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.8 }}>
                      Total Costs
                    </Typography>
                    <Typography variant="h4">
                      {fCurrency(costReport?.totals.grand_total || 0)}
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Receipt sx={{ fontSize: 40, color: 'info.main' }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Labor Costs
                    </Typography>
                    <Typography variant="h5">
                      {fCurrency(costReport?.totals.total_labor_cost || 0)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {costReport?.totals.total_hours.toFixed(1) || 0} hours
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Assessment sx={{ fontSize: 40, color: 'warning.main' }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Unit Costs
                    </Typography>
                    <Typography variant="h5">
                      {fCurrency(costReport?.totals.total_unit_cost || 0)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {costEntries.length} entries
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <AccountBalance sx={{ fontSize: 40, color: 'success.main' }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Active Budgets
                    </Typography>
                    <Typography variant="h5">
                      {budgets.length}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {fCurrency(budgets.reduce((sum, b) => sum + b.total_planned, 0))} planned
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Card>
          <Tabs value={tabIndex} onChange={(_, v) => setTabIndex(v)} sx={{ px: 3, pt: 2 }}>
            <Tab label="Cost Entries" icon={<Receipt />} iconPosition="start" />
            <Tab label="Budgets" icon={<AccountBalance />} iconPosition="start" />
            <Tab label="Reports" icon={<Assessment />} iconPosition="start" />
          </Tabs>

          <TabPanel value={tabIndex} index={0}>
            <CardContent>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : (
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Date</TableCell>
                        <TableCell>Cost Type</TableCell>
                        <TableCell>Project</TableCell>
                        <TableCell align="right">Units</TableCell>
                        <TableCell align="right">Rate</TableCell>
                        <TableCell align="right">Total</TableCell>
                        <TableCell>User</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {costEntries.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                            <Typography color="text.secondary">No cost entries yet</Typography>
                          </TableCell>
                        </TableRow>
                      ) : (
                        costEntries.map((entry) => (
                          <TableRow key={entry.entry_uuid} hover>
                            <TableCell>{entry.spent_on}</TableCell>
                            <TableCell>
                              <Chip label={entry.cost_type_name} size="small" />
                            </TableCell>
                            <TableCell>{entry.project_name || '-'}</TableCell>
                            <TableCell align="right">
                              {entry.units} {entry.cost_type_unit}
                            </TableCell>
                            <TableCell align="right">{fCurrency(entry.cost_per_unit)}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 600 }}>
                              {fCurrency(entry.total_cost)}
                            </TableCell>
                            <TableCell>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Avatar
                                  src={entry.user_photo}
                                  sx={{ width: 24, height: 24, bgcolor: stringToColor(entry.user_name || '') }}
                                >
                                  {entry.user_name?.charAt(0)}
                                </Avatar>
                                <Typography variant="body2">{entry.user_name}</Typography>
                              </Stack>
                            </TableCell>
                            <TableCell>
                              <Stack direction="row" spacing={0.5}>
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    setSelectedEntry(entry);
                                    setDialogOpen(true);
                                  }}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                                <IconButton size="small" onClick={() => handleDeleteEntry(entry)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </TabPanel>

          <TabPanel value={tabIndex} index={1}>
            <CardContent>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : budgets.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <AccountBalance sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary">
                    No budgets created yet
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Create a budget from the project settings to track planned vs actual costs
                  </Typography>
                </Box>
              ) : (
                <Grid container spacing={3}>
                  {budgets.map((budget) => {
                    const spentPercent = budget.total_planned > 0
                      ? Math.min((budget.total_spent / budget.total_planned) * 100, 100)
                      : 0;
                    const isOverBudget = budget.total_spent > budget.total_planned;

                    return (
                      <Grid item xs={12} md={6} lg={4} key={budget.budget_uuid}>
                        <Card variant="outlined">
                          <CardContent>
                            <Stack spacing={2}>
                              <Box>
                                <Typography variant="h6">{budget.subject}</Typography>
                                <Typography variant="body2" color="text.secondary">
                                  {budget.project_name}
                                </Typography>
                              </Box>
                              <Divider />
                              <Grid container spacing={2}>
                                <Grid item xs={6}>
                                  <Typography variant="caption" color="text.secondary">
                                    Planned
                                  </Typography>
                                  <Typography variant="h6">
                                    {fCurrency(budget.total_planned)}
                                  </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                  <Typography variant="caption" color="text.secondary">
                                    Spent
                                  </Typography>
                                  <Typography
                                    variant="h6"
                                    color={isOverBudget ? 'error.main' : 'success.main'}
                                  >
                                    {fCurrency(budget.total_spent)}
                                  </Typography>
                                </Grid>
                              </Grid>
                              <Box>
                                <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                                  <Typography variant="caption" color="text.secondary">
                                    Budget Usage
                                  </Typography>
                                  <Typography variant="caption" fontWeight={600}>
                                    {spentPercent.toFixed(1)}%
                                  </Typography>
                                </Stack>
                                <LinearProgress
                                  variant="determinate"
                                  value={spentPercent}
                                  color={isOverBudget ? 'error' : spentPercent > 80 ? 'warning' : 'primary'}
                                  sx={{ height: 8, borderRadius: 4 }}
                                />
                              </Box>
                            </Stack>
                          </CardContent>
                        </Card>
                      </Grid>
                    );
                  })}
                </Grid>
              )}
            </CardContent>
          </TabPanel>

          <TabPanel value={tabIndex} index={2}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
                <Typography variant="h6">Cost Report</Typography>
                <Stack direction="row" spacing={2}>
                  <FormControl size="small" sx={{ minWidth: 150 }}>
                    <InputLabel>Group By</InputLabel>
                    <Select
                      value={reportGroupBy}
                      onChange={(e) => setReportGroupBy(e.target.value as any)}
                      label="Group By"
                    >
                      <MenuItem value="project">Project</MenuItem>
                      <MenuItem value="user">User</MenuItem>
                      <MenuItem value="work_package">Work Package</MenuItem>
                    </Select>
                  </FormControl>
                  <Button variant="outlined" startIcon={<Download />}>
                    Export
                  </Button>
                </Stack>
              </Stack>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : costReport ? (
                <Stack spacing={4}>
                  <Box>
                    <Typography variant="subtitle1" gutterBottom>
                      Labor Costs by {reportGroupBy === 'project' ? 'Project' : reportGroupBy === 'user' ? 'User' : 'Work Package'}
                    </Typography>
                    <TableContainer component={Paper} variant="outlined">
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Name</TableCell>
                            <TableCell align="right">Hours</TableCell>
                            <TableCell align="right">Cost</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {costReport.labor_summary.map((item, index) => (
                            <TableRow key={index}>
                              <TableCell>{item.group_name || 'Unknown'}</TableCell>
                              <TableCell align="right">{parseFloat(item.total_hours || 0).toFixed(1)}h</TableCell>
                              <TableCell align="right">{fCurrency(item.labor_cost || 0)}</TableCell>
                            </TableRow>
                          ))}
                          <TableRow sx={{ bgcolor: 'grey.100' }}>
                            <TableCell sx={{ fontWeight: 700 }}>Total</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {costReport.totals.total_hours.toFixed(1)}h
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {fCurrency(costReport.totals.total_labor_cost)}
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>

                  <Box>
                    <Typography variant="subtitle1" gutterBottom>
                      Unit Costs by {reportGroupBy === 'project' ? 'Project' : reportGroupBy === 'user' ? 'User' : 'Work Package'}
                    </Typography>
                    <TableContainer component={Paper} variant="outlined">
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Name</TableCell>
                            <TableCell align="right">Cost</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {costReport.unit_summary.map((item, index) => (
                            <TableRow key={index}>
                              <TableCell>{item.group_name || 'Unknown'}</TableCell>
                              <TableCell align="right">{fCurrency(item.unit_cost || 0)}</TableCell>
                            </TableRow>
                          ))}
                          <TableRow sx={{ bgcolor: 'grey.100' }}>
                            <TableCell sx={{ fontWeight: 700 }}>Total</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {fCurrency(costReport.totals.total_unit_cost)}
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>

                  <Paper variant="outlined" sx={{ p: 3 }}>
                    <Grid container spacing={3}>
                      <Grid item xs={12} md={4}>
                        <Typography variant="body2" color="text.secondary">
                          Total Labor Cost
                        </Typography>
                        <Typography variant="h5" color="info.main">
                          {fCurrency(costReport.totals.total_labor_cost)}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} md={4}>
                        <Typography variant="body2" color="text.secondary">
                          Total Unit Cost
                        </Typography>
                        <Typography variant="h5" color="warning.main">
                          {fCurrency(costReport.totals.total_unit_cost)}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} md={4}>
                        <Typography variant="body2" color="text.secondary">
                          Grand Total
                        </Typography>
                        <Typography variant="h4" color="primary.main">
                          {fCurrency(costReport.totals.grand_total)}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Paper>
                </Stack>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Assessment sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                  <Typography color="text.secondary">No data available for report</Typography>
                </Box>
              )}
            </CardContent>
          </TabPanel>
        </Card>

        <CostEntryDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onSave={handleSaveEntry}
          entry={selectedEntry}
          costTypes={costTypes}
        />
      </Stack>
    </Container>
  );
};

export default CostsView;

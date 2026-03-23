import React from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  ListItemText,
  Tooltip,
  Stack,
  Card,
  Divider,
  Drawer,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  FilterList as FilterListIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import { ProjectAutoSearch } from 'src/components/AutoCompleteSearches/ProjectAutoSearch';
import { WorkPackageAutoSearch } from 'src/components/AutoCompleteSearches/WorkPackageAutoSearch';
import { TaskAutoSearch } from 'src/components/AutoCompleteSearches/TaskAutoSearch';
import { SubTaskAutoSearch } from 'src/components/AutoCompleteSearches/SubTaskAutoSearch';
import { Project, WorkPackageGroup, WorkPackage } from 'src/services/openProjectService';

export interface HierarchySearchFiltersProps {
  selectedProject: Project | null;
  setSelectedProject: (value: Project | null) => void;
  selectedWorkPackage: WorkPackageGroup | null;
  setSelectedWorkPackage: (value: WorkPackageGroup | null) => void;
  selectedTask: WorkPackage | null;
  setSelectedTask: (value: WorkPackage | null) => void;
  selectedSubTask: WorkPackage | null;
  setSelectedSubTask: (value: WorkPackage | null) => void;
  filterValues: {
    status?: string[];
    priority?: string[];
    owner?: string[];
    collaborator?: string[];
    dateRange?: { startDate?: string; endDate?: string };
    showAdvanced?: boolean;
  };
  setFilterValues: (values: any) => void;
  allUsers?: Array<{ user_uuid: string; first_name?: string; last_name?: string; email?: string }>;
  onRefresh?: () => void;
  onClearAll?: () => void;
  loading?: boolean;
  showProjectSearch?: boolean;
  showWorkPackageSearch?: boolean;
  showTaskSearch?: boolean;
  showSubTaskSearch?: boolean;
  statusOptions?: string[];
  priorityOptions?: string[];
  compact?: boolean;
}

const DEFAULT_STATUS_OPTIONS = [
  'Active', 'On Track', 'At Risk', 'Off Track', 'On Hold', 
  'Not Assigned', 'Assigned', 'Working On It', 'Done', 'Cancelled'
];

const DEFAULT_PRIORITY_OPTIONS = ['Critical', 'High', 'Normal', 'Low'];

export const HierarchySearchFilters: React.FC<HierarchySearchFiltersProps> = ({
  selectedProject,
  setSelectedProject,
  selectedWorkPackage,
  setSelectedWorkPackage,
  selectedTask,
  setSelectedTask,
  selectedSubTask,
  setSelectedSubTask,
  filterValues,
  setFilterValues,
  allUsers = [],
  onRefresh,
  onClearAll,
  loading = false,
  showProjectSearch = true,
  showWorkPackageSearch = true,
  showTaskSearch = true,
  showSubTaskSearch = true,
  statusOptions = DEFAULT_STATUS_OPTIONS,
  priorityOptions = DEFAULT_PRIORITY_OPTIONS,
  compact = false,
}) => {
  const hasActiveFilters = 
    selectedProject || 
    selectedWorkPackage || 
    selectedTask || 
    selectedSubTask || 
    (filterValues.status && filterValues.status.length > 0) ||
    (filterValues.priority && filterValues.priority.length > 0) ||
    (filterValues.owner && filterValues.owner.length > 0) ||
    (filterValues.collaborator && filterValues.collaborator.length > 0);

  const handleClearAllFilters = () => {
    setSelectedProject(null);
    setSelectedWorkPackage(null);
    setSelectedTask(null);
    setSelectedSubTask(null);
    setFilterValues({ 
      status: [], 
      priority: [], 
      owner: [], 
      collaborator: [], 
      dateRange: {},
      showAdvanced: false 
    });
    if (onClearAll) {
      onClearAll();
    }
  };

  return (
    <>
      <Card sx={{ mb: 2, p: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
          {showProjectSearch && (
            <ProjectAutoSearch
              value={selectedProject}
              onChange={setSelectedProject}
              disabled={loading}
              size="small"
              sx={{ minWidth: compact ? 160 : 200, flex: 1 }}
            />
          )}
          
          {showWorkPackageSearch && (
            <WorkPackageAutoSearch
              value={selectedWorkPackage}
              onChange={setSelectedWorkPackage}
              projectUuid={selectedProject?.project_uuid}
              disabled={loading}
              size="small"
              sx={{ minWidth: compact ? 140 : 180, flex: 1 }}
            />
          )}
          
          {showTaskSearch && (
            <TaskAutoSearch
              value={selectedTask}
              onChange={setSelectedTask}
              projectUuid={selectedProject?.project_uuid}
              workPackageGroupUuid={selectedWorkPackage?.group_uuid}
              disabled={loading}
              size="small"
              sx={{ minWidth: compact ? 160 : 200, flex: 1 }}
            />
          )}
          
          {showSubTaskSearch && (
            <SubTaskAutoSearch
              value={selectedSubTask}
              onChange={setSelectedSubTask}
              projectUuid={selectedProject?.project_uuid}
              parentTaskUuid={selectedTask?.wp_uuid}
              disabled={loading}
              size="small"
              sx={{ minWidth: compact ? 160 : 200, flex: 1 }}
            />
          )}
          
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Status</InputLabel>
            <Select
              label="Status"
              multiple
              value={filterValues.status || []}
              onChange={(e) => setFilterValues({ ...filterValues, status: e.target.value as string[] })}
              renderValue={(selected) => (selected as string[]).join(', ')}
            >
              {statusOptions.map((status) => (
                <MenuItem key={status} value={status}>
                  <Checkbox checked={(filterValues.status || []).includes(status)} size="small" />
                  <ListItemText primary={status} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <Button
            size="small"
            startIcon={<FilterListIcon />}
            onClick={() => setFilterValues({ ...filterValues, showAdvanced: !filterValues.showAdvanced })}
            sx={{ textTransform: 'none' }}
          >
            Filters
          </Button>
          
          {onRefresh && (
            <IconButton size="small" onClick={onRefresh} disabled={loading}>
              <RefreshIcon sx={{ fontSize: 20 }} />
            </IconButton>
          )}
          
          {hasActiveFilters && (
            <Tooltip title="Clear All Filters">
              <IconButton
                size="small"
                onClick={handleClearAllFilters}
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
              >
                <CloseIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Card>

      <Drawer
        anchor="right"
        open={filterValues.showAdvanced === true}
        onClose={() => setFilterValues({ ...filterValues, showAdvanced: false })}
        PaperProps={{
          sx: { width: 320, p: 3 }
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6">Advanced Filters</Typography>
          <IconButton onClick={() => setFilterValues({ ...filterValues, showAdvanced: false })}>
            <CloseIcon />
          </IconButton>
        </Box>
        
        <Divider sx={{ mb: 3 }} />
        
        <FormControl fullWidth size="small" sx={{ mb: 3 }}>
          <InputLabel>Priority</InputLabel>
          <Select
            label="Priority"
            multiple
            value={filterValues.priority || []}
            onChange={(e) => setFilterValues({ ...filterValues, priority: e.target.value as string[] })}
            renderValue={(selected) => (selected as string[]).join(', ')}
          >
            {priorityOptions.map((priority) => (
              <MenuItem key={priority} value={priority}>
                <Checkbox checked={(filterValues.priority || []).includes(priority)} size="small" />
                <ListItemText primary={priority} />
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        
        {allUsers.length > 0 && (
          <>
            <FormControl fullWidth size="small" sx={{ mb: 3 }}>
              <InputLabel>Owner</InputLabel>
              <Select
                label="Owner"
                multiple
                value={filterValues.owner || []}
                onChange={(e) => setFilterValues({ ...filterValues, owner: e.target.value as string[] })}
                renderValue={(selected) => (selected as string[]).map(uuid => {
                  const u = allUsers.find(x => x.user_uuid === uuid);
                  return u ? (`${u.first_name || ''} ${u.last_name || ''}`).trim() || u.email || uuid : uuid;
                }).join(', ')}
              >
                {allUsers.map((user) => (
                  <MenuItem key={user.user_uuid} value={user.user_uuid}>
                    <Checkbox checked={(filterValues.owner || []).includes(user.user_uuid)} size="small" />
                    <ListItemText primary={`${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            <FormControl fullWidth size="small" sx={{ mb: 3 }}>
              <InputLabel>Collaborator</InputLabel>
              <Select
                label="Collaborator"
                multiple
                value={filterValues.collaborator || []}
                onChange={(e) => setFilterValues({ ...filterValues, collaborator: e.target.value as string[] })}
                renderValue={(selected) => (selected as string[]).map(uuid => {
                  const u = allUsers.find(x => x.user_uuid === uuid);
                  return u ? (`${u.first_name || ''} ${u.last_name || ''}`).trim() || u.email || uuid : uuid;
                }).join(', ')}
              >
                {allUsers.map((user) => (
                  <MenuItem key={user.user_uuid} value={user.user_uuid}>
                    <Checkbox checked={(filterValues.collaborator || []).includes(user.user_uuid)} size="small" />
                    <ListItemText primary={`${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </>
        )}
        
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Timeline</Typography>
        <Stack spacing={2} sx={{ mb: 3 }}>
          <DatePicker
            label="Start Date"
            value={filterValues.dateRange?.startDate ? dayjs(filterValues.dateRange.startDate) : null}
            onChange={(date) => setFilterValues({
              ...filterValues,
              dateRange: { ...filterValues.dateRange, startDate: date?.format('YYYY-MM-DD') }
            })}
            slotProps={{ textField: { size: 'small', fullWidth: true } }}
          />
          <DatePicker
            label="End Date"
            value={filterValues.dateRange?.endDate ? dayjs(filterValues.dateRange.endDate) : null}
            onChange={(date) => setFilterValues({
              ...filterValues,
              dateRange: { ...filterValues.dateRange, endDate: date?.format('YYYY-MM-DD') }
            })}
            slotProps={{ textField: { size: 'small', fullWidth: true } }}
          />
        </Stack>
        
        <Divider sx={{ mb: 3 }} />
        
        <Stack direction="row" spacing={2}>
          <Button
            variant="outlined"
            fullWidth
            onClick={() => setFilterValues({
              status: [],
              priority: [],
              owner: [],
              collaborator: [],
              dateRange: {},
              showAdvanced: true
            })}
          >
            Clear All
          </Button>
          <Button
            variant="contained"
            fullWidth
            onClick={() => setFilterValues({ ...filterValues, showAdvanced: false })}
          >
            Apply
          </Button>
        </Stack>
      </Drawer>
    </>
  );
};

export default HierarchySearchFilters;

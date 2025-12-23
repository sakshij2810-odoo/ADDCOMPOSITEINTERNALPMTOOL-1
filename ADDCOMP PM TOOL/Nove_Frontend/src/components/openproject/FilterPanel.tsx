import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Button,
  IconButton,
  Tooltip,
  TextField,
  InputAdornment,
  Chip,
  Drawer,
  Typography,
  Stack,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  ListItemText,
  Autocomplete,
  useTheme,
  FormControlLabel,
  Switch,
  Collapse,
  Badge,
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  ViewColumn as ColumnsIcon,
  Refresh as RefreshIcon,
  Close as CloseIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Clear as ClearIcon,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs, { Dayjs } from 'dayjs';

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

export interface FilterGroup {
  id: string;
  label: string;
  type: 'select' | 'multiselect' | 'date' | 'daterange' | 'search' | 'boolean';
  options?: FilterOption[];
  placeholder?: string;
  defaultValue?: any;
  quickFilter?: boolean;
}

export interface FilterValues {
  [key: string]: any;
}

interface FilterPanelProps {
  filters: FilterGroup[];
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  onRefresh?: () => void;
  onColumnToggle?: () => void;
  loading?: boolean;
  showSearch?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  activeFilterCount?: number;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  values,
  onChange,
  onRefresh,
  onColumnToggle,
  loading = false,
  showSearch = true,
  searchPlaceholder = 'Search...',
  searchValue = '',
  onSearchChange,
  activeFilterCount = 0,
}) => {
  const theme = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const quickFilters = filters.filter((f) => f.quickFilter);
  const advancedFilters = filters.filter((f) => !f.quickFilter);

  const handleFilterChange = (filterId: string, value: any) => {
    onChange({ ...values, [filterId]: value });
  };

  const handleClearFilter = (filterId: string) => {
    const filter = filters.find((f) => f.id === filterId);
    const defaultValue = filter?.defaultValue ?? (filter?.type === 'multiselect' ? [] : '');
    onChange({ ...values, [filterId]: defaultValue });
  };

  const handleClearAllFilters = () => {
    const clearedValues: FilterValues = {};
    filters.forEach((filter) => {
      clearedValues[filter.id] = filter.defaultValue ?? (filter.type === 'multiselect' ? [] : '');
    });
    onChange(clearedValues);
  };

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const countActiveFilters = () => {
    return filters.reduce((count, filter) => {
      const value = values[filter.id];
      const defaultValue = filter.defaultValue ?? (filter.type === 'multiselect' ? [] : '');
      
      if (filter.type === 'multiselect') {
        return count + (Array.isArray(value) && value.length > 0 && JSON.stringify(value) !== JSON.stringify(defaultValue) ? 1 : 0);
      }
      if (filter.type === 'daterange') {
        return count + (value?.start || value?.end ? 1 : 0);
      }
      return count + (value && value !== defaultValue ? 1 : 0);
    }, 0);
  };

  const activeFilters = activeFilterCount || countActiveFilters();

  const renderFilterControl = (filter: FilterGroup, compact: boolean = false) => {
    const value = values[filter.id];

    switch (filter.type) {
      case 'select':
        return (
          <FormControl size="small" sx={{ minWidth: compact ? 120 : 180 }}>
            <InputLabel>{filter.label}</InputLabel>
            <Select
              value={value || filter.defaultValue || ''}
              onChange={(e) => handleFilterChange(filter.id, e.target.value)}
              label={filter.label}
            >
              {filter.options?.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                  {opt.count !== undefined && (
                    <Chip size="small" label={opt.count} sx={{ ml: 1, height: 20 }} />
                  )}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        );

      case 'multiselect':
        return (
          <FormControl size="small" sx={{ minWidth: compact ? 150 : 200 }}>
            <InputLabel>{filter.label}</InputLabel>
            <Select
              multiple
              value={value || []}
              onChange={(e) => handleFilterChange(filter.id, e.target.value)}
              label={filter.label}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {(selected as string[]).slice(0, 2).map((val) => (
                    <Chip
                      key={val}
                      label={filter.options?.find((o) => o.value === val)?.label || val}
                      size="small"
                    />
                  ))}
                  {(selected as string[]).length > 2 && (
                    <Chip label={`+${(selected as string[]).length - 2}`} size="small" />
                  )}
                </Box>
              )}
            >
              {filter.options?.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  <Checkbox checked={(value || []).includes(opt.value)} size="small" />
                  <ListItemText primary={opt.label} />
                  {opt.count !== undefined && (
                    <Chip size="small" label={opt.count} sx={{ ml: 1, height: 20 }} />
                  )}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        );

      case 'date':
        return (
          <DatePicker
            label={filter.label}
            value={value ? dayjs(value) : null}
            onChange={(date) => handleFilterChange(filter.id, date?.toISOString() || null)}
            slotProps={{
              textField: {
                size: 'small',
                sx: { minWidth: compact ? 140 : 180 },
              },
            }}
          />
        );

      case 'daterange':
        return (
          <Stack direction="row" spacing={1} alignItems="center">
            <DatePicker
              label={`${filter.label} From`}
              value={value?.start ? dayjs(value.start) : null}
              onChange={(date) =>
                handleFilterChange(filter.id, { ...value, start: date?.toISOString() || null })
              }
              slotProps={{
                textField: {
                  size: 'small',
                  sx: { minWidth: 140 },
                },
              }}
            />
            <Typography variant="body2" color="text.secondary">to</Typography>
            <DatePicker
              label={`${filter.label} To`}
              value={value?.end ? dayjs(value.end) : null}
              onChange={(date) =>
                handleFilterChange(filter.id, { ...value, end: date?.toISOString() || null })
              }
              slotProps={{
                textField: {
                  size: 'small',
                  sx: { minWidth: 140 },
                },
              }}
            />
          </Stack>
        );

      case 'boolean':
        return (
          <FormControlLabel
            control={
              <Switch
                checked={!!value}
                onChange={(e) => handleFilterChange(filter.id, e.target.checked)}
                size="small"
              />
            }
            label={filter.label}
          />
        );

      case 'search':
        return (
          <TextField
            size="small"
            placeholder={filter.placeholder || filter.label}
            value={value || ''}
            onChange={(e) => handleFilterChange(filter.id, e.target.value)}
            sx={{ minWidth: compact ? 150 : 200 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: value && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => handleClearFilter(filter.id)}>
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        );

      default:
        return null;
    }
  };

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          flexWrap: 'wrap',
          py: 1,
        }}
      >
        {showSearch && onSearchChange && (
          <TextField
            size="small"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            sx={{ minWidth: 220, maxWidth: 300 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
              endAdornment: searchValue && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => onSearchChange('')}>
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        )}

        {quickFilters.map((filter) => (
          <Box key={filter.id}>{renderFilterControl(filter, true)}</Box>
        ))}

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {advancedFilters.length > 0 && (
            <Tooltip title="Advanced Filters">
              <Badge badgeContent={activeFilters} color="primary" invisible={activeFilters === 0}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<FilterIcon />}
                  onClick={() => setDrawerOpen(true)}
                  sx={{ 
                    textTransform: 'none',
                    borderColor: activeFilters > 0 ? 'primary.main' : 'divider',
                  }}
                >
                  Filters
                </Button>
              </Badge>
            </Tooltip>
          )}

          {onColumnToggle && (
            <Tooltip title="Toggle Columns">
              <Button
                variant="text"
                size="small"
                startIcon={<ColumnsIcon />}
                onClick={onColumnToggle}
                sx={{ textTransform: 'none', color: 'text.secondary' }}
              >
                Columns
              </Button>
            </Tooltip>
          )}

          {onRefresh && (
            <Tooltip title="Refresh">
              <IconButton onClick={onRefresh} disabled={loading} size="small">
                <RefreshIcon
                  fontSize="small"
                  sx={{
                    animation: loading ? 'spin 1s linear infinite' : 'none',
                    '@keyframes spin': {
                      '0%': { transform: 'rotate(0deg)' },
                      '100%': { transform: 'rotate(360deg)' },
                    },
                  }}
                />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </Box>

      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: { width: { xs: '100%', sm: 400 }, p: 2 },
        }}
      >
        <Stack spacing={2}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6">Advanced Filters</Typography>
            <IconButton onClick={() => setDrawerOpen(false)} size="small">
              <CloseIcon />
            </IconButton>
          </Box>

          <Divider />

          {activeFilters > 0 && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                size="small"
                startIcon={<ClearIcon />}
                onClick={handleClearAllFilters}
                color="error"
              >
                Clear All Filters
              </Button>
            </Box>
          )}

          <Stack spacing={2}>
            {advancedFilters.map((filter) => (
              <Box key={filter.id}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    py: 1,
                  }}
                  onClick={() => toggleGroup(filter.id)}
                >
                  <Typography variant="subtitle2" color="text.secondary">
                    {filter.label}
                  </Typography>
                  <IconButton size="small">
                    {expandedGroups[filter.id] !== false ? (
                      <ExpandLessIcon fontSize="small" />
                    ) : (
                      <ExpandMoreIcon fontSize="small" />
                    )}
                  </IconButton>
                </Box>
                <Collapse in={expandedGroups[filter.id] !== false}>
                  <Box sx={{ pl: 1, py: 1 }}>{renderFilterControl(filter, false)}</Box>
                </Collapse>
              </Box>
            ))}
          </Stack>

          <Box sx={{ mt: 'auto', pt: 2 }}>
            <Button
              variant="contained"
              fullWidth
              onClick={() => setDrawerOpen(false)}
            >
              Apply Filters
            </Button>
          </Box>
        </Stack>
      </Drawer>
    </>
  );
};

export default FilterPanel;

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Box, CircularProgress, Autocomplete, Typography, InputAdornment } from '@mui/material';
import { Assignment as AssignmentIcon } from '@mui/icons-material';
import { debounce } from 'lodash';
import { CustomTextField } from 'src/mui-components/formsComponents';
import openProjectService, { WorkPackageGroup } from 'src/services/openProjectService';

export interface WorkPackageAutoSearchProps {
  label?: string;
  placeholder?: string;
  sx?: any;
  value: WorkPackageGroup | null;
  onChange: (workPackage: WorkPackageGroup | null) => void;
  disabled?: boolean;
  error?: string;
  width?: number | string;
  projectUuid?: string;
  limit?: number;
  size?: 'small' | 'medium';
  debounceMs?: number;
}

export const WorkPackageAutoSearch: React.FC<WorkPackageAutoSearchProps> = ({
  label = 'Search by Work Package',
  placeholder = 'WP name...',
  sx,
  value,
  onChange,
  disabled = false,
  error,
  width = '100%',
  projectUuid,
  limit = 50,
  size = 'small',
  debounceMs = 300,
}) => {
  const [allWorkPackages, setAllWorkPackages] = useState<WorkPackageGroup[]>([]);
  const [filteredOptions, setFilteredOptions] = useState<WorkPackageGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [inputValue, setInputValue] = useState('');
  const requestIdRef = useRef<number>(0);
  
  const projectUuidRef = useRef(projectUuid);
  const limitRef = useRef(limit);

  useEffect(() => {
    projectUuidRef.current = projectUuid;
    limitRef.current = limit;
  }, [projectUuid, limit]);

  const fetchWorkPackagesInternal = useCallback(async (searchTerm: string = '') => {
    const currentRequestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const response = await openProjectService.getWorkPackageGroups({
        search: searchTerm || undefined,
        project_uuid: projectUuidRef.current,
        limit: limitRef.current,
      });

      if (currentRequestId === requestIdRef.current && response.success) {
        const workPackages = response.data || [];
        setAllWorkPackages(workPackages);
      }
    } catch (err) {
      console.error('Failed to fetch work packages:', err);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const debouncedFetch = useMemo(
    () => debounce((searchTerm: string) => {
      fetchWorkPackagesInternal(searchTerm);
    }, debounceMs),
    [fetchWorkPackagesInternal, debounceMs]
  );

  useEffect(() => {
    fetchWorkPackagesInternal();
  }, [fetchWorkPackagesInternal]);

  useEffect(() => {
    debouncedFetch(searchText);
    return () => {
      debouncedFetch.cancel();
    };
  }, [projectUuid, debouncedFetch, searchText]);

  const prevSearchLengthRef = useRef<number>(0);

  useEffect(() => {
    const prevLength = prevSearchLengthRef.current;
    const currentLength = searchText.length;

    if (currentLength >= 2) {
      debouncedFetch(searchText);
    } else if (currentLength < 2 && prevLength >= 2) {
      debouncedFetch('');
    }

    prevSearchLengthRef.current = currentLength;

    return () => {
      debouncedFetch.cancel();
    };
  }, [searchText, debouncedFetch]);

  useEffect(() => {
    if (searchText.length === 0) {
      setFilteredOptions(allWorkPackages);
    } else if (searchText.length === 1) {
      const filtered = allWorkPackages.filter((wp) =>
        (wp.name || '').toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredOptions(filtered);
    } else {
      setFilteredOptions(allWorkPackages);
    }
  }, [allWorkPackages, searchText]);

  const getOptionLabel = useCallback((option: WorkPackageGroup | string): string => {
    if (typeof option === 'string') return option;
    return option.name || '';
  }, []);

  const selectedValue = useMemo(() => {
    if (!value?.group_uuid) return null;
    return allWorkPackages.find((option) => option.group_uuid === value.group_uuid) || value;
  }, [allWorkPackages, value]);

  const handleInputChange = useCallback((_event: React.SyntheticEvent, newInputValue: string, reason: string) => {
    setInputValue(newInputValue);
    setSearchText(newInputValue);
    if (reason === 'clear') {
      setFilteredOptions(allWorkPackages);
      onChange(null);
    }
  }, [allWorkPackages, onChange]);

  const handleChange = useCallback((_event: React.SyntheticEvent, newValue: WorkPackageGroup | null) => {
    onChange(newValue);
  }, [onChange]);

  return (
    <Autocomplete
      id="workpackage-autosearch"
      fullWidth
      disabled={disabled || loading}
      options={filteredOptions}
      value={selectedValue}
      inputValue={inputValue}
      loading={loading}
      filterOptions={(x) => x}
      autoComplete
      includeInputInList
      clearOnBlur={false}
      size={size}
      onFocus={() => {
        if (allWorkPackages.length === 0 && !loading) {
          fetchWorkPackagesInternal();
        }
      }}
      onInputChange={handleInputChange}
      onChange={handleChange}
      getOptionLabel={getOptionLabel}
      isOptionEqualToValue={(option, val) => option.group_uuid === val?.group_uuid}
      noOptionsText={searchText.length > 0 ? `No work package found for "${searchText}"` : 'No work packages available'}
      renderOption={(props, option) => (
        <li {...props} key={option.group_uuid}>
          <Box>
            <Typography variant="body2">{option.name}</Typography>
            {option.project_name && (
              <Typography variant="caption" color="text.secondary">
                {option.project_name}
              </Typography>
            )}
          </Box>
        </li>
      )}
      sx={{
        width,
        minWidth: 140,
        flex: 1,
        ...sx,
      }}
      renderInput={(params) => (
        <CustomTextField
          {...params}
          label={label}
          fullWidth
          placeholder={placeholder}
          size={size}
          InputProps={{
            ...params.InputProps,
            startAdornment: (
              <>
                <InputAdornment position="start">
                  <AssignmentIcon sx={{ fontSize: 18, color: 'text.disabled' }} />
                </InputAdornment>
                {params.InputProps.startAdornment}
              </>
            ),
            endAdornment: (
              <>
                {loading && <CircularProgress color="inherit" size={16} />}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
          disabled={disabled}
          error={!!error}
          helperText={error}
        />
      )}
    />
  );
};

export default WorkPackageAutoSearch;

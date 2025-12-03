import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Box, Stack, CircularProgress, Autocomplete, Typography } from '@mui/material';
import { debounce } from 'lodash';
import { CustomTextField } from 'src/mui-components/formsComponents';
import openProjectService, { Project } from 'src/services/openProjectService';

export interface OpenProjectAutoSearchProps {
  label?: string;
  placeholder?: string;
  sx?: any;
  value: Project | null;
  onChange: (project: Project | null) => void;
  onProjectsLoaded?: (projects: Project[]) => void;
  disabled?: boolean;
  error?: string;
  width?: number | string;
  status?: 'active' | 'archived' | 'on_hold' | 'all';
  limit?: number;
  showIdentifier?: boolean;
}

export const OpenProjectAutoSearch: React.FC<OpenProjectAutoSearchProps> = ({
  label = 'Select Project',
  placeholder = 'Search projects...',
  sx,
  value,
  onChange,
  onProjectsLoaded,
  disabled = false,
  error,
  width = 350,
  status = 'all',
  limit = 100,
  showIdentifier = true,
}) => {
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [filteredOptions, setFilteredOptions] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [inputValue, setInputValue] = useState('');
  const requestIdRef = useRef<number>(0);

  const fetchAllProjects = useCallback(async (searchTerm: string = '') => {
    const currentRequestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const response = await openProjectService.getProjects({
        search: searchTerm || undefined,
        limit,
        status: status === 'all' ? undefined : status,
      });

      if (currentRequestId === requestIdRef.current && response.success) {
        const projects = response.data || [];
        setAllProjects(projects);
        onProjectsLoaded?.(projects);
      }
    } catch (err) {
      console.error('Failed to fetch OpenProject projects:', err);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [limit, status]);

  useEffect(() => {
    fetchAllProjects();
  }, [fetchAllProjects]);

  const debouncedSearch = useMemo(
    () =>
      debounce((searchTerm: string) => {
        fetchAllProjects(searchTerm);
      }, 300),
    [fetchAllProjects]
  );

  const prevSearchLengthRef = useRef<number>(0);

  useEffect(() => {
    const prevLength = prevSearchLengthRef.current;
    const currentLength = searchText.length;

    if (currentLength >= 2) {
      debouncedSearch(searchText);
    } else if (currentLength < 2 && prevLength >= 2) {
      fetchAllProjects();
    }

    prevSearchLengthRef.current = currentLength;

    return () => {
      debouncedSearch.cancel();
    };
  }, [searchText, debouncedSearch, fetchAllProjects]);

  useEffect(() => {
    if (searchText.length === 0) {
      setFilteredOptions(allProjects);
    } else if (searchText.length === 1) {
      const filtered = allProjects.filter((project) =>
        (project.name || '').toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredOptions(filtered);
    } else {
      setFilteredOptions(allProjects);
    }
  }, [allProjects, searchText]);

  useEffect(() => {
    if (value?.project_uuid && allProjects.length > 0) {
      const existsInAll = allProjects.find((p) => p.project_uuid === value.project_uuid);
      const existsInFiltered = filteredOptions.find((p) => p.project_uuid === value.project_uuid);

      if (!existsInAll && !existsInFiltered && value) {
        setFilteredOptions((prev) => [value, ...prev]);
      }
    }
  }, [value, allProjects, filteredOptions]);

  const getOptionLabel = useCallback((option: Project | string): string => {
    if (typeof option === 'string') return option;
    return option.name || '';
  }, []);

  const selectedValue = useMemo(() => {
    if (!value?.project_uuid) return null;
    return allProjects.find((option) => option.project_uuid === value.project_uuid) || value;
  }, [allProjects, value]);

  const handleInputChange = useCallback((_event: React.SyntheticEvent, newInputValue: string, reason: string) => {
    setInputValue(newInputValue);
    setSearchText(newInputValue);
    if (reason === 'clear') {
      setFilteredOptions(allProjects);
    }
  }, [allProjects]);

  const handleChange = useCallback((_event: React.SyntheticEvent, newValue: Project | null) => {
    onChange(newValue);
  }, [onChange]);

  return (
    <Stack direction="row" justifyContent="space-between" spacing={1} sx={sx}>
      <Autocomplete
        id="openproject-autosearch"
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
        onFocus={() => {
          if (allProjects.length === 0 && !loading) {
            fetchAllProjects();
          }
        }}
        onInputChange={handleInputChange}
        onChange={handleChange}
        getOptionLabel={getOptionLabel}
        isOptionEqualToValue={(option, val) => option.project_uuid === val?.project_uuid}
        noOptionsText={searchText.length > 0 ? `No project found for "${searchText}"` : 'No projects available'}
        renderOption={(props, option) => (
          <li {...props} key={option.project_uuid}>
            <Box>
              <Typography variant="body2">{option.name}</Typography>
              {showIdentifier && option.identifier && (
                <Typography variant="caption" color="text.secondary">
                  {option.identifier}
                </Typography>
              )}
            </Box>
          </li>
        )}
        sx={{
          width,
          '.MuiOutlinedInput-root': {
            paddingTop: '2px',
            paddingBottom: '2px',
            fontSize: '0.875rem',
            color: 'rgb(38, 38, 38)',
            backgroundColor: disabled ? '#f8f9fb' : 'inherit',
          },
        }}
        renderInput={(params) => (
          <CustomTextField
            {...params}
            label={label}
            fullWidth
            placeholder={placeholder}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {loading && <CircularProgress color="inherit" size={20} />}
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
    </Stack>
  );
};

export default OpenProjectAutoSearch;

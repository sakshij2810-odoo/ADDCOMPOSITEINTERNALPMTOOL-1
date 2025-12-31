import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Box, CircularProgress, Autocomplete, Typography, InputAdornment } from '@mui/material';
import { Folder as FolderIcon } from '@mui/icons-material';
import { debounce } from 'lodash';
import { CustomTextField } from 'src/mui-components/formsComponents';
import openProjectService, { Project } from 'src/services/openProjectService';

export interface ProjectAutoSearchProps {
  label?: string;
  placeholder?: string;
  sx?: any;
  value: Project | null;
  onChange: (project: Project | null) => void;
  disabled?: boolean;
  error?: string;
  width?: number | string;
  status?: 'active' | 'archived' | 'on_hold' | 'all';
  limit?: number;
  size?: 'small' | 'medium';
  debounceMs?: number;
}

export const ProjectAutoSearch: React.FC<ProjectAutoSearchProps> = ({
  label = 'Search by Project',
  placeholder = 'Project name...',
  sx,
  value,
  onChange,
  disabled = false,
  error,
  width = '100%',
  status = 'all',
  limit = 50,
  size = 'small',
  debounceMs = 300,
}) => {
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [filteredOptions, setFilteredOptions] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [inputValue, setInputValue] = useState('');
  const requestIdRef = useRef<number>(0);

  const fetchProjects = useCallback(async (searchTerm: string = '') => {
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
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [limit, status]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const debouncedSearch = useMemo(
    () =>
      debounce((searchTerm: string) => {
        fetchProjects(searchTerm);
      }, debounceMs),
    [fetchProjects, debounceMs]
  );

  const prevSearchLengthRef = useRef<number>(0);

  useEffect(() => {
    const prevLength = prevSearchLengthRef.current;
    const currentLength = searchText.length;

    if (currentLength >= 2) {
      debouncedSearch(searchText);
    } else if (currentLength < 2 && prevLength >= 2) {
      fetchProjects();
    }

    prevSearchLengthRef.current = currentLength;

    return () => {
      debouncedSearch.cancel();
    };
  }, [searchText, debouncedSearch, fetchProjects]);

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
      onChange(null);
    }
  }, [allProjects, onChange]);

  const handleChange = useCallback((_event: React.SyntheticEvent, newValue: Project | null) => {
    onChange(newValue);
  }, [onChange]);

  return (
    <Autocomplete
      id="project-autosearch"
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
        if (allProjects.length === 0 && !loading) {
          fetchProjects();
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
            {option.identifier && (
              <Typography variant="caption" color="text.secondary">
                {option.identifier}
              </Typography>
            )}
          </Box>
        </li>
      )}
      sx={{
        width,
        minWidth: 160,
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
                  <FolderIcon sx={{ fontSize: 18, color: 'text.disabled' }} />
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

export default ProjectAutoSearch;

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Box, CircularProgress, Autocomplete, Typography, InputAdornment } from '@mui/material';
import { SubdirectoryArrowRight as SubdirectoryArrowRightIcon } from '@mui/icons-material';
import { debounce } from 'lodash';
import { CustomTextField } from 'src/mui-components/formsComponents';
import openProjectService, { WorkPackage } from 'src/services/openProjectService';

export interface SubTaskAutoSearchProps {
  label?: string;
  placeholder?: string;
  sx?: any;
  value: WorkPackage | null;
  onChange: (subTask: WorkPackage | null) => void;
  disabled?: boolean;
  error?: string;
  width?: number | string;
  projectUuid?: string;
  parentTaskUuid?: string;
  limit?: number;
  size?: 'small' | 'medium';
  debounceMs?: number;
}

export const SubTaskAutoSearch: React.FC<SubTaskAutoSearchProps> = ({
  label = 'Search by Sub-Task',
  placeholder = 'Sub-task subject...',
  sx,
  value,
  onChange,
  disabled = false,
  error,
  width = '100%',
  projectUuid,
  parentTaskUuid,
  limit = 50,
  size = 'small',
  debounceMs = 300,
}) => {
  const [allSubTasks, setAllSubTasks] = useState<WorkPackage[]>([]);
  const [filteredOptions, setFilteredOptions] = useState<WorkPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [inputValue, setInputValue] = useState('');
  const requestIdRef = useRef<number>(0);
  
  const projectUuidRef = useRef(projectUuid);
  const parentTaskUuidRef = useRef(parentTaskUuid);
  const limitRef = useRef(limit);

  useEffect(() => {
    projectUuidRef.current = projectUuid;
    parentTaskUuidRef.current = parentTaskUuid;
    limitRef.current = limit;
  }, [projectUuid, parentTaskUuid, limit]);

  const fetchSubTasksInternal = useCallback(async (searchTerm: string = '') => {
    const currentRequestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const response = await openProjectService.getAllWorkPackages({
        search: searchTerm || undefined,
        project_uuid: projectUuidRef.current,
        limit: limitRef.current,
      });

      if (currentRequestId === requestIdRef.current && response.success) {
        let subTasks = response.data || [];
        subTasks = subTasks.filter(task => task.parent_task_uuid);
        if (parentTaskUuidRef.current) {
          subTasks = subTasks.filter(task => task.parent_task_uuid === parentTaskUuidRef.current);
        }
        setAllSubTasks(subTasks);
      }
    } catch (err) {
      console.error('Failed to fetch sub-tasks:', err);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const debouncedFetch = useMemo(
    () => debounce((searchTerm: string) => {
      fetchSubTasksInternal(searchTerm);
    }, debounceMs),
    [fetchSubTasksInternal, debounceMs]
  );

  useEffect(() => {
    fetchSubTasksInternal();
  }, [fetchSubTasksInternal]);

  useEffect(() => {
    debouncedFetch(searchText);
    return () => {
      debouncedFetch.cancel();
    };
  }, [projectUuid, parentTaskUuid, debouncedFetch, searchText]);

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
      setFilteredOptions(allSubTasks);
    } else if (searchText.length === 1) {
      const filtered = allSubTasks.filter((task) =>
        (task.subject || '').toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredOptions(filtered);
    } else {
      setFilteredOptions(allSubTasks);
    }
  }, [allSubTasks, searchText]);

  const getOptionLabel = useCallback((option: WorkPackage | string): string => {
    if (typeof option === 'string') return option;
    return option.subject || '';
  }, []);

  const selectedValue = useMemo(() => {
    if (!value?.wp_uuid) return null;
    return allSubTasks.find((option) => option.wp_uuid === value.wp_uuid) || value;
  }, [allSubTasks, value]);

  const handleInputChange = useCallback((_event: React.SyntheticEvent, newInputValue: string, reason: string) => {
    setInputValue(newInputValue);
    setSearchText(newInputValue);
    if (reason === 'clear') {
      setFilteredOptions(allSubTasks);
      onChange(null);
    }
  }, [allSubTasks, onChange]);

  const handleChange = useCallback((_event: React.SyntheticEvent, newValue: WorkPackage | null) => {
    onChange(newValue);
  }, [onChange]);

  return (
    <Autocomplete
      id="subtask-autosearch"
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
        if (allSubTasks.length === 0 && !loading) {
          fetchSubTasksInternal();
        }
      }}
      onInputChange={handleInputChange}
      onChange={handleChange}
      getOptionLabel={getOptionLabel}
      isOptionEqualToValue={(option, val) => option.wp_uuid === val?.wp_uuid}
      noOptionsText={searchText.length > 0 ? `No sub-task found for "${searchText}"` : 'No sub-tasks available'}
      renderOption={(props, option) => (
        <li {...props} key={option.wp_uuid}>
          <Box>
            <Typography variant="body2">{option.subject}</Typography>
            <Typography variant="caption" color="text.secondary">
              {option.parent_subject ? `Parent: ${option.parent_subject}` : option.project_name || ''}
            </Typography>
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
                  <SubdirectoryArrowRightIcon sx={{ fontSize: 18, color: 'text.disabled' }} />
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

export default SubTaskAutoSearch;

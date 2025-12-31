import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Box, CircularProgress, Autocomplete, Typography, InputAdornment } from '@mui/material';
import { Check as CheckIcon } from '@mui/icons-material';
import { debounce } from 'lodash';
import { CustomTextField } from 'src/mui-components/formsComponents';
import openProjectService, { WorkPackage } from 'src/services/openProjectService';

export interface TaskAutoSearchProps {
  label?: string;
  placeholder?: string;
  sx?: any;
  value: WorkPackage | null;
  onChange: (task: WorkPackage | null) => void;
  disabled?: boolean;
  error?: string;
  width?: number | string;
  projectUuid?: string;
  workPackageGroupUuid?: string;
  limit?: number;
  size?: 'small' | 'medium';
  debounceMs?: number;
  excludeSubTasks?: boolean;
}

export const TaskAutoSearch: React.FC<TaskAutoSearchProps> = ({
  label = 'Search by Task',
  placeholder = 'Task subject...',
  sx,
  value,
  onChange,
  disabled = false,
  error,
  width = '100%',
  projectUuid,
  workPackageGroupUuid,
  limit = 50,
  size = 'small',
  debounceMs = 300,
  excludeSubTasks = true,
}) => {
  const [allTasks, setAllTasks] = useState<WorkPackage[]>([]);
  const [filteredOptions, setFilteredOptions] = useState<WorkPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [inputValue, setInputValue] = useState('');
  const requestIdRef = useRef<number>(0);
  
  const projectUuidRef = useRef(projectUuid);
  const workPackageGroupUuidRef = useRef(workPackageGroupUuid);
  const excludeSubTasksRef = useRef(excludeSubTasks);
  const limitRef = useRef(limit);

  useEffect(() => {
    projectUuidRef.current = projectUuid;
    workPackageGroupUuidRef.current = workPackageGroupUuid;
    excludeSubTasksRef.current = excludeSubTasks;
    limitRef.current = limit;
  }, [projectUuid, workPackageGroupUuid, excludeSubTasks, limit]);

  const fetchTasksInternal = useCallback(async (searchTerm: string = '') => {
    const currentRequestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const response = await openProjectService.getAllWorkPackages({
        search: searchTerm || undefined,
        project_uuid: projectUuidRef.current,
        work_package_group_uuid: workPackageGroupUuidRef.current,
        limit: limitRef.current,
      });

      if (currentRequestId === requestIdRef.current && response.success) {
        let tasks = response.data || [];
        if (excludeSubTasksRef.current) {
          tasks = tasks.filter(task => !task.parent_task_uuid);
        }
        setAllTasks(tasks);
      }
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const debouncedFetch = useMemo(
    () => debounce((searchTerm: string) => {
      fetchTasksInternal(searchTerm);
    }, debounceMs),
    [fetchTasksInternal, debounceMs]
  );

  useEffect(() => {
    fetchTasksInternal();
  }, [fetchTasksInternal]);

  useEffect(() => {
    debouncedFetch(searchText);
    return () => {
      debouncedFetch.cancel();
    };
  }, [projectUuid, workPackageGroupUuid, excludeSubTasks, debouncedFetch, searchText]);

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
      setFilteredOptions(allTasks);
    } else if (searchText.length === 1) {
      const filtered = allTasks.filter((task) =>
        (task.subject || '').toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredOptions(filtered);
    } else {
      setFilteredOptions(allTasks);
    }
  }, [allTasks, searchText]);

  const getOptionLabel = useCallback((option: WorkPackage | string): string => {
    if (typeof option === 'string') return option;
    return option.subject || '';
  }, []);

  const selectedValue = useMemo(() => {
    if (!value?.wp_uuid) return null;
    return allTasks.find((option) => option.wp_uuid === value.wp_uuid) || value;
  }, [allTasks, value]);

  const handleInputChange = useCallback((_event: React.SyntheticEvent, newInputValue: string, reason: string) => {
    setInputValue(newInputValue);
    setSearchText(newInputValue);
    if (reason === 'clear') {
      setFilteredOptions(allTasks);
      onChange(null);
    }
  }, [allTasks, onChange]);

  const handleChange = useCallback((_event: React.SyntheticEvent, newValue: WorkPackage | null) => {
    onChange(newValue);
  }, [onChange]);

  return (
    <Autocomplete
      id="task-autosearch"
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
        if (allTasks.length === 0 && !loading) {
          fetchTasksInternal();
        }
      }}
      onInputChange={handleInputChange}
      onChange={handleChange}
      getOptionLabel={getOptionLabel}
      isOptionEqualToValue={(option, val) => option.wp_uuid === val?.wp_uuid}
      noOptionsText={searchText.length > 0 ? `No task found for "${searchText}"` : 'No tasks available'}
      renderOption={(props, option) => (
        <li {...props} key={option.wp_uuid}>
          <Box>
            <Typography variant="body2">{option.subject}</Typography>
            <Typography variant="caption" color="text.secondary">
              {option.project_name || option.work_package_group_name || ''}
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
                  <CheckIcon sx={{ fontSize: 18, color: 'text.disabled' }} />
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

export default TaskAutoSearch;

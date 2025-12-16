import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import { openProjectService, WorkPackageGroup } from 'src/services/openProjectService';
import { MuiFormFields } from 'src/mui-components';
import debounce from 'lodash/debounce';

interface WorkPackageGroupAutocompleteProps {
  projectUuid: string;
  value: WorkPackageGroup | null;
  onChange: (group: WorkPackageGroup | null) => void;
  label?: string;
  disabled?: boolean;
}

export const WorkPackageGroupAutocomplete: React.FC<WorkPackageGroupAutocompleteProps> = ({
  projectUuid,
  value,
  onChange,
  label = 'Work Package Group',
  disabled = false,
}) => {
  const [options, setOptions] = useState<WorkPackageGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const fetchGroups = useCallback(async (search?: string) => {
    if (!projectUuid) {
      setOptions([]);
      return;
    }
    
    setLoading(true);
    try {
      const response = await openProjectService.getWorkPackageGroups({
        project_uuid: projectUuid,
        search,
        limit: 20,
        sort_by: 'name',
        sort_order: 'asc',
      });
      if (response.success) {
        setOptions(response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch work package groups:', error);
      setOptions([]);
    } finally {
      setLoading(false);
    }
  }, [projectUuid]);

  const debouncedFetchGroups = useMemo(
    () => debounce((search: string) => fetchGroups(search), 300),
    [fetchGroups]
  );

  useEffect(() => {
    return () => {
      debouncedFetchGroups.cancel();
    };
  }, [debouncedFetchGroups]);

  useEffect(() => {
    if (projectUuid) {
      fetchGroups();
    }
  }, [projectUuid, fetchGroups]);

  const handleInputChange = (_event: any, newInputValue: string) => {
    setInputValue(newInputValue);
    debouncedFetchGroups(newInputValue);
  };

  const handleChange = (_event: any, newValue: WorkPackageGroup | null) => {
    onChange(newValue);
  };

  return (
    <MuiFormFields.MuiAutocomplete
      name="work_package_group"
      label={label}
      value={value}
      onChange={handleChange}
      inputValue={inputValue}
      onInputChange={handleInputChange}
      options={options}
      getOptionLabel={(option: WorkPackageGroup) => option.name || ''}
      isOptionEqualToValue={(option: WorkPackageGroup, val: WorkPackageGroup) => 
        option.group_uuid === val.group_uuid
      }
      loading={loading}
      disabled={disabled}
      renderOption={(props, option: WorkPackageGroup) => (
        <li {...props} key={option.group_uuid}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                backgroundColor: option.color || '#1976d2',
                flexShrink: 0,
              }}
            />
            <Box>
              <Typography variant="body2">{option.name}</Typography>
              {option.task_count !== undefined && (
                <Typography variant="caption" color="text.secondary">
                  {option.task_count} task{option.task_count !== 1 ? 's' : ''}
                </Typography>
              )}
            </Box>
          </Box>
        </li>
      )}
    />
  );
};

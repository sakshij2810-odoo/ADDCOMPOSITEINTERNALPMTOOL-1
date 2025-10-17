/* eslint-disable react-hooks/exhaustive-deps */
import React from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import { debounce } from 'lodash';
import { Box, Stack, CircularProgress } from '@mui/material';
import axios_base_api from 'src/utils/axios-base-api';
import { MuiFormFields } from 'src/mui-components';

export interface IDepartment {
  department_id?: number | null;
  department_name: string;
  status?: string;
  create_ts?: string;
  user_count?: number;
}

const INITIAL_STATE: IDepartment = {
  department_id: null,
  department_name: '',
  status: 'ACTIVE',
};

export interface IDepartmentAutoSearchProps {
  label: string;
  placeholder?: string;
  hiddenLabel?: boolean;
  value: string | null;
  onSelect: (department_name: string) => void;
  disabled?: boolean;
  error?: string;
}

export const DepartmentAutoSearch: React.FC<IDepartmentAutoSearchProps> = (props) => {
  const { label, value, onSelect, disabled, error, placeholder, hiddenLabel } = props;
  const [options, setOptions] = React.useState<readonly IDepartment[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [search, setSearchText] = React.useState<any>('');

  const fetchSuggestion = async (searchableValue: string) => {
    setLoading(true);
    try {
      const res = await axios_base_api.get(`/api/v1/departments/get-departments`, {
        params: {
          ...(searchableValue?.length > 0 && {
            search: searchableValue,
          }),
        },
      });
      const finalData: IDepartment[] = res.data.data || [];
      setOptions(finalData);
    } catch (error) {
      console.error('Error fetching departments:', error);
    } finally {
      setLoading(false);
    }
  };
  const debounceFn = React.useCallback(debounce(fetchSuggestion, 800), []);

  React.useEffect(() => {
    if (search && search !== value && search.length > 2) {
      debounceFn(search);
    }
  }, [search]);

  React.useEffect(() => {
    fetchSuggestion('');
  }, []);

  React.useEffect(() => {
    if (value && value.length > 0) {
      const option: IDepartment = {
        ...INITIAL_STATE,
        department_name: value,
      };
      setOptions([option]);
    }
  }, [value]);

  const inputMinWidth = value ? value.length * 8 + 100 : 0;
  
  return (
    <>
      <Stack direction={'row'} justifyContent={'space-between'} spacing={1}>
        <Autocomplete
          id="department-auto-search"
          fullWidth
          sx={{ minWidth: 150 }}
          disabled={disabled}
          getOptionLabel={(option) => option.department_name}
          isOptionEqualToValue={(option, value) =>
            typeof option === 'string'
              ? option === value //@ts-ignore
              : option.department_name === value.department_name
          }
          options={options}
          value={options?.find((option) => option.department_name === value) || null}
          loading={loading}
          noOptionsText="No Department Found"
          onChange={(event, newValue) => {
            if (newValue) {
              onSelect(newValue.department_name);
            } else {
              onSelect('');
            }
          }}
          onInputChange={(event, newInputValue) => {
            if ((event && event.type === 'change') || !newInputValue) {
              setSearchText(newInputValue);
            }
          }}
          renderInput={(params) => (
            <MuiFormFields.MuiTextField
              {...params}
              label={label}
              name="department-auto-search"
              InputProps={{
                ...params.InputProps,
                endAdornment: (
                  <React.Fragment>
                    {loading && <CircularProgress color="inherit" size={20} />}
                    {params.InputProps.endAdornment}
                  </React.Fragment>
                ),
              }}
              disabled={disabled}
              error={error}
              sx={{ minWidth: inputMinWidth > 150 ? inputMinWidth : 150 }}
            />
          )}
        />
      </Stack>
    </>
  );
};

/* eslint-disable react-hooks/exhaustive-deps */
import React from 'react';
import { Box, CircularProgress, Stack } from '@mui/material';
import Autocomplete from '@mui/material/Autocomplete';
import { ITaskCategory } from 'src/redux/child-reducers/taskCategory/taskCategory.types';
import { initialTaskCategory } from 'src/redux/child-reducers/taskCategory/defaultState';
import { CustomFormLabel, CustomTextField } from 'src/mui-components/formsComponents';
import axios_base_api from 'src/utils/axios-base-api';

const INITIAL_STATE: ITaskCategory = initialTaskCategory;

interface ITaskCategoryAutoSearchV2Props {
  label?: string;
  placeholder?: string;
  value: {
    category_uuid: string;
    category_name?: string;
  };
  onSelect: (data: ITaskCategory) => void;
  disabled?: boolean;
  error?: string;
  sx?: any;
}

export const TaskCategoryAutoSeach: React.FC<ITaskCategoryAutoSearchV2Props> = ({
  label,
  value,
  onSelect,
  disabled,
  error,
  placeholder = '',
}) => {
  const [allCategories, setAllCategories] = React.useState<ITaskCategory[]>([]);
  const [filteredOptions, setFilteredOptions] = React.useState<ITaskCategory[]>([]);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [search, setSearchText] = React.useState<string>('');

  // const { company } = useBillingCompanyContext();
  const company = { customer_uuid: null };

  const fetchCategories = async () => {
    setLoading(true);
    try {
      let query = `status=ACTIVE&pageNo=1&itemPerPage=1000`;
      if (company.customer_uuid) {
        query += `&billing_company_uuid=${company.customer_uuid}`;
      }
      const res = await axios_base_api.get<{ data: ITaskCategory[] }>(
        `/category/get-category?${query}`
      );
      setAllCategories(res.data.data);
    } catch (err) {
      console.error('Failed to fetch task categories:', err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchCategories();
  }, []);

  React.useEffect(() => {
    if (search.length === 0) {
      setFilteredOptions(allCategories);
    } else {
      const filtered = allCategories.filter((cat) =>
        `${cat.category_name || ''}`.toLowerCase().includes(search.toLowerCase())
      );
      setFilteredOptions(filtered);
    }
  }, [search, allCategories]);

  // Keep selected value in options
  React.useEffect(() => {
    if (value?.category_uuid && allCategories.length > 0) {
      const existsInAll = allCategories?.find((c) => c.category_uuid === value.category_uuid);
      const existsInFiltered = filteredOptions?.find(
        (c) => c.category_uuid === value.category_uuid
      );

      if (!existsInAll && !existsInFiltered) {
        setFilteredOptions((prev) => [
          ...prev,
          {
            ...INITIAL_STATE,
            category_uuid: value.category_uuid,
            category_name: value.category_name || '',
          },
        ]);
      }
    }
  }, [value, allCategories]);

  const getOptionLabel = (option: ITaskCategory | string) => {
    if (typeof option === 'string') return option;
    return `${option.category_name || ''}`.trim();
  };

  const selectedValue = React.useMemo(() => {
    return allCategories?.find((option) => option.category_uuid === value?.category_uuid) || null;
  }, [allCategories, value]);

  return (
    <>
      {/* {label && (
        <Box display="flex" justifyContent={"flex-start"} alignItems="center">
          <CustomFormLabel>{label}</CustomFormLabel>
        </Box>
      )} */}

      <Stack direction="row" justifyContent="space-between" spacing={1}>
        <Autocomplete
          id="task-category-autosearch"
          fullWidth
          disabled={disabled || loading}
          options={filteredOptions || []}
          value={selectedValue}
          loading={loading}
          filterOptions={(x) => x}
          autoComplete
          includeInputInList
          onFocus={() => {
            if (!allCategories.length) fetchCategories();
          }}
          onInputChange={(event, newInputValue, reason) => {
            setSearchText(newInputValue);
            if (reason === 'clear') {
              setFilteredOptions(allCategories);
            }
          }}
          onChange={(event: React.ChangeEvent<{}>, newValue: ITaskCategory | null) => {
            if (newValue) {
              onSelect(newValue);
            } else {
              onSelect(INITIAL_STATE);
            }
          }}
          getOptionLabel={getOptionLabel}
          isOptionEqualToValue={(option, val) => option.category_uuid === val?.category_uuid}
          noOptionsText={
            search.length > 0 ? `No category found for "${search}"` : 'No categories available'
          }
          renderOption={(props, option) => (
            <li {...props} key={option.category_uuid}>
              {getOptionLabel(option)}
            </li>
          )}
          sx={{
            '.MuiOutlinedInput-root': {
              paddingTop: '2px',
              paddingBottom: '2px',
              fontSize: '0.8rem',
              color: 'rgb(38, 38, 38)',
              width: '100%',
              backgroundColor: disabled ? '#f8f9fb' : 'inherit',
            },
          }}
          renderInput={(params) => (
            <CustomTextField
              {...params}
              label={label}
              // labelId={label}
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
    </>
  );
};

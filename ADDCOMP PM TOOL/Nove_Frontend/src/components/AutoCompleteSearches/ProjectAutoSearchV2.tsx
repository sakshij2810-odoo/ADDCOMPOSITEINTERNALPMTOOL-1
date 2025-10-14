/* eslint-disable react-hooks/exhaustive-deps */

import { Box, Stack, CircularProgress, Autocomplete, Typography } from '@mui/material';
import AddCircleIcon from '@mui/icons-material/AddCircle';

import { debounce } from 'lodash';
import React from 'react';

import axios_base_api from 'src/utils/axios-base-api';
import { CustomFormLabel, CustomTextField } from 'src/mui-components/formsComponents';
import { IProject } from 'src/types/project';
import { initialProject } from 'src/redux';

const INITIAL_STATE: IProject = initialProject;

export interface IProjectAutoSearchProps {
  label?: string;
  placeholder?: string;
  sx?: any;
  hideAddButton?: boolean;
  value: {
    project_name: string;
    project_uuid: string;
  };
  onSelect: (data: IProject) => void;
  disabled?: boolean;
  error?: string;
}

export const ProjectAutoSearchV2: React.FC<IProjectAutoSearchProps> = (props) => {
  const { label, value, onSelect, disabled, error, hideAddButton, placeholder = '' } = props;

  //   const [allProjects, setAllUsers] = React.useState<IUser[]>([]);
  const [allProjects, setAllProjects] = React.useState<IProject[]>([]);
  const [filteredOptions, setFilteredOptions] = React.useState<IProject[]>([]);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [search, setSearchText] = React.useState<string>('');
  const [openCreateUser, setOpenCreateUser] = React.useState<'QUICK' | 'FULL' | null>(null);
  // const { company } = useBillingCompanyContext();
  const company = { customer_uuid: null };
  const requestIdRef = React.useRef<number>(0);

  const fetchAllProjects = async (searchTerm: string = '') => {
    const currentRequestId = ++requestIdRef.current;
    setLoading(true);
    try {
      let query = `status=ACTIVE&pageNo=1&itemPerPage=50`;

      if (company.customer_uuid) {
        query += `&billing_company_uuid=${company.customer_uuid}`;
      }

      if (searchTerm.trim()) {
        query += `&search=${encodeURIComponent(searchTerm)}`;
      }

      const res = await axios_base_api.get<{ data: IProject[] }>(`/api/v1/project/get-projects?${query}`);
      
      if (currentRequestId === requestIdRef.current) {
        setAllProjects(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  React.useEffect(() => {
    fetchAllProjects();
  }, []);

  const debouncedSearch = React.useMemo(
    () =>
      debounce((searchTerm: string) => {
        fetchAllProjects(searchTerm);
      }, 500),
    []
  );

  const prevSearchLengthRef = React.useRef<number>(0);

  React.useEffect(() => {
    const prevLength = prevSearchLengthRef.current;
    const currentLength = search.length;

    if (currentLength >= 2) {
      debouncedSearch(search);
    } else if (currentLength < 2 && prevLength >= 2) {
      fetchAllProjects();
    }

    prevSearchLengthRef.current = currentLength;
    
    return () => {
      debouncedSearch.cancel();
    };
  }, [search]);

  React.useEffect(() => {
    if (search.length === 0) {
      setFilteredOptions(Array.isArray(allProjects) ? allProjects : []);
    } else if (search.length === 1) {
      const filtered = (Array.isArray(allProjects) ? allProjects : []).filter((project) =>
        `${project.project_name}`.toLowerCase().includes(search.toLowerCase())
      );
      setFilteredOptions(filtered);
    } else {
      setFilteredOptions(Array.isArray(allProjects) ? allProjects : []);
    }
  }, [allProjects, search]);

  //   React.useEffect(() => {
  //     if (value?.project_uuid && allProjects.length > 0) {
  //       const exists = allProjects.find(
  //         (u) => u.project_uuid === value.project_uuid
  //       );
  //       if (!exists) {
  //         const fullName = value.project_name;
  //         setFilteredOptions((prev) => [
  //           ...prev,
  //           {
  //             ...INITIAL_STATE,
  //             project_uuid: value.project_uuid,
  //             project_name: value.project_name,
  //           },
  //         ]);
  //       }
  //     }
  //   }, [value, allProjects]);
  React.useEffect(() => {
    if (value?.project_uuid && Array.isArray(allProjects) && allProjects.length > 0) {
      const existsInAll = allProjects.find((p) => p.project_uuid === value.project_uuid);
      const existsInFiltered = (Array.isArray(filteredOptions) ? filteredOptions : []).find((p) => p.project_uuid === value.project_uuid);

      if (!existsInAll && !existsInFiltered) {
        setFilteredOptions((prev) => [
          ...prev,
          {
            ...INITIAL_STATE,
            project_uuid: value.project_uuid,
            project_name: value.project_name,
          },
        ]);
      }
    }
  }, [value, allProjects]);

  const getOptionLabel = (option: IProject | string) => {
    if (typeof option === 'string') return option;
    return `${option.project_name || ''}`.trim();
  };

  const selectedValue = React.useMemo(() => {
    return (Array.isArray(allProjects) ? allProjects : []).find((option) => option.project_uuid === value?.project_uuid) || null;
  }, [allProjects, value]);

  console.log('filtered options outer', filteredOptions);

  return (
    <>
      {label && (
        <Box display="flex" justifyContent={'flex-start'} alignItems="center">
          {/* {!hideAddButton &&
            search.length > 0 &&
            filteredOptions.length === 0 &&
            !loading && (
              <Box
                sx={{
                  paddingLeft: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-start",
                  marginTop: 1,
                  cursor: "pointer",
                  position: "relative",
                  zIndex: 1000,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenCreateUser("QUICK");
                }}
              >
                <AddCircleIcon fontSize="small" color="primary" />
                <Typography
                  variant="h6"
                  color="primary"
                  marginLeft={0.5}
                  marginTop={0.3}
                  fontWeight={500}
                >
                  Add User
                </Typography>
              </Box>
            )} */}
        </Box>
      )}

      <Stack direction="row" justifyContent="space-between" spacing={1}>
        <Autocomplete
          id="user-autosearch"
          fullWidth
          disabled={disabled || loading}
          options={filteredOptions}
          value={selectedValue}
          loading={loading}
          filterOptions={(x) => x}
          autoComplete
          includeInputInList
          onFocus={() => {
            if ((!allProjects || allProjects.length === 0) && !loading) fetchAllProjects();
          }}
          onInputChange={(event, newInputValue, reason) => {
            setSearchText(newInputValue);
            if (reason === 'clear') {
              setFilteredOptions(allProjects || []);
            }
          }}
          onChange={(event: React.ChangeEvent<{}>, newValue: IProject | null) => {
            if (newValue) {
              onSelect(newValue);
            } else {
              onSelect(INITIAL_STATE);
            }
          }}
          getOptionLabel={getOptionLabel}
          isOptionEqualToValue={(option, value) => option.project_uuid === value?.project_uuid}
          noOptionsText={search.length > 0 ? `No user found for "${search}"` : 'No users available'}
          renderOption={(props, option) => (
            <li {...props} key={option.project_uuid}>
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

export const ProjectAutoSearch = ProjectAutoSearchV2;
export default ProjectAutoSearchV2;

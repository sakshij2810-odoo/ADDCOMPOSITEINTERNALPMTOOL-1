/* eslint-disable react-hooks/exhaustive-deps */
import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import {
  Checkbox,
  Chip,
  Popper,
  PopperProps,
  ListSubheader,
  TextField,
  useTheme,
  Button,
  Badge,
  Box,
  ClickAwayListener,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  Divider,
  Portal,
} from '@mui/material';
import { debounce } from 'lodash';
import { CustomTextField } from 'src/mui-components/formsComponents';
import axios_base_api from 'src/utils/axios-base-api';
import { IUser } from 'src/redux/UserProfileList/userProfile.types';
import { useAuthContext as useAuth } from 'src/auth/hooks';
import { useLoggedInUserInfo } from 'src/hooks';

interface IUsers {
  user_uuid: string;
  user_name: string;
  user_email: string;
  _group?: string; // used for grouping
}

export interface IUserAutoSearchMultiSelect {
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  value: IUsers[];
  onSelect?: (data: IUsers[]) => void;
  error?: boolean;
  role?: 'USER' | 'EMPLOYEE';
  mode?: 'default' | 'button';
  buttonLabel?: string;
}

const CustomPopper = (props: PopperProps) => (
  <Popper
    placeholder={undefined}
    onResize={undefined}
    onResizeCapture={undefined}
    onPointerEnterCapture={undefined}
    onPointerLeaveCapture={undefined}
    {...props}
    style={{ width: 'auto', minWidth: 200, ...props.style }}
    placement="bottom-start"
  />
);

const filterOptions = (options: IUsers[], state: { inputValue: string }) => {
  const input = state.inputValue.trim().toLowerCase();
  return options.filter((option) => option.user_name.toLowerCase().startsWith(input));
};

export const UserAutoSearchMultiSelect: React.FC<IUserAutoSearchMultiSelect> = (props) => {
  const {
    value,
    label,
    disabled,
    error,
    placeholder,
    role,
    onSelect,
    mode = 'default',
    buttonLabel = 'Assignee',
  } = props;
  const { userInfo } = useAuth();
  const { email: loginedUserEmail } = useLoggedInUserInfo();
  // const { company } = useBillingCompanyContext();
  const company = { customer_uuid: null };
  const theme = useTheme();

  const [usersList, setUsersList] = useState<IUsers[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const buttonRef = useRef<HTMLButtonElement>(null);

  const searchCache = useRef<Map<string, IUsers[]>>(new Map());

  const fetchUsersAsync = useCallback(
    debounce(async (search: string, role?: string) => {
      const cacheKey = search.toLowerCase().trim();

      if (searchCache.current.has(cacheKey)) {
        setUsersList(searchCache.current.get(cacheKey)!);
        return;
      }

      try {
        const res = await axios_base_api.get('/user/get-user', {
          params: {
            ...(role && { role_group: role }),
            ...(search?.length > 0 && { columns: 'full_name', value: search }),
            pageNo: 1,
            itemPerPage: 1000,
            billing_company_uuid: company?.customer_uuid,
          },
        });

        const data: IUsers[] = res.data.data.map((user: IUser) => ({
          user_uuid: user.user_uuid,
          user_name: `${user.first_name} ${user.last_name ?? ''}`.trim(),
          user_email: user.email,
          _group: 'Others',
        }));
        searchCache.current.set(cacheKey, data);
        setUsersList(data);
      } catch (err) {
        console.error('Error fetching users:', err);
      }
    }, 400),
    []
  );

  useEffect(() => {
    fetchUsersAsync('', role);
  }, []);

  useEffect(() => {
    const searchText = inputValue.trim();
    if (searchText.length === 0 || searchText.length > 3) {
      fetchUsersAsync(searchText, role);
    }
  }, [inputValue, role, fetchUsersAsync]);

  const assignToMeOption: IUsers = useMemo(
    () => ({
      user_uuid: userInfo?.user.user_uuid ?? 'current-user',
      user_name: 'Assign to me',
      user_email: loginedUserEmail ?? '',
      _group: 'Assign to me',
    }),
    [userInfo, loginedUserEmail]
  );

  // Helper function to check if user is selected
  const isUserSelected = (user: IUsers) => {
    return value.some((u) => u.user_uuid === user.user_uuid);
  };

  const combinedOptions: IUsers[] = useMemo(() => {
    const others = usersList.filter((u) => u.user_uuid !== assignToMeOption.user_uuid);
    return [assignToMeOption, ...others];
  }, [usersList, assignToMeOption]);

  // Filter users based on search value
  const filteredUsers = useMemo(() => {
    if (!searchValue.trim()) {
      return combinedOptions;
    }

    const searchLower = searchValue.toLowerCase();
    return combinedOptions.filter(
      (user) =>
        user.user_name.toLowerCase().includes(searchLower) ||
        user.user_email.toLowerCase().includes(searchLower)
    );
  }, [combinedOptions, searchValue]);

  // Sort users with "Assign to me" always on top, then selected users, then unselected users alphabetically
  const sortedUsers = useMemo(() => {
    const assignToMeUser = filteredUsers.find(
      (user) => user.user_uuid === assignToMeOption.user_uuid
    );
    const otherUsers = filteredUsers.filter(
      (user) => user.user_uuid !== assignToMeOption.user_uuid
    );

    const selectedOtherUsers = otherUsers
      .filter((user) => isUserSelected(user))
      .sort((a, b) => a.user_name.localeCompare(b.user_name));
    const unselectedOtherUsers = otherUsers
      .filter((user) => !isUserSelected(user))
      .sort((a, b) => a.user_name.localeCompare(b.user_name));

    // "Assign to me" always first, then selected users, then unselected users
    return [
      ...(assignToMeUser ? [assignToMeUser] : []),
      ...selectedOtherUsers,
      ...unselectedOtherUsers,
    ];
  }, [filteredUsers, value, assignToMeOption.user_uuid]);

  // Common autocomplete component
  const AutocompleteComponent = (
    <Autocomplete
      multiple
      size="small"
      disabled={disabled}
      disableCloseOnSelect
      options={combinedOptions}
      PopperComponent={CustomPopper}
      groupBy={(option) => option._group ?? ''}
      renderGroup={(params) => (
        <React.Fragment key={params.key}>
          {params.group === 'Others' && <ListSubheader disableSticky>Others</ListSubheader>}
          {params.children}
        </React.Fragment>
      )}
      filterOptions={filterOptions}
      getOptionLabel={(option) => option?.user_name || ''}
      isOptionEqualToValue={(option, val) => option.user_uuid === val.user_uuid}
      inputValue={inputValue}
      onInputChange={(_, newInput) => setInputValue(newInput)}
      value={value}
      onChange={(_, newValue) => {
        const resolved = newValue.map((v) =>
          v.user_uuid === assignToMeOption.user_uuid && v.user_name === 'Assign to me'
            ? {
                ...v,
                user_name: `${userInfo.user.first_name} ${userInfo.user.last_name ?? ''}`.trim(),
              }
            : v
        );
        onSelect?.(resolved);
      }}
      renderOption={(props, option, { selected }) => (
        <li {...props}>
          <Checkbox style={{ marginRight: 8 }} checked={selected} />
          {option.user_name}
        </li>
      )}
      renderTags={(selected, getTagProps) =>
        selected.map((option, index) => (
          <Chip
            size="small"
            variant="outlined"
            label={option.user_name}
            {...getTagProps({ index })}
          />
        ))
      }
      renderInput={(params) => (
        <CustomTextField
          {...params}
          label={label}
          placeholder={placeholder}
          error={!!error}
          helperText={error}
          size="small"
          InputLabelProps={{
            shrink: value && value.length > 0 ? true : undefined,
          }}
          sx={{
            '& .MuiInputLabel-root': {
              fontSize: '0.85rem',
              top: '-1px',
            },
          }}
        />
      )}
    />
  );

  // Helper function to toggle user selection
  const toggleUserSelection = (user: IUsers) => {
    if (isUserSelected(user)) {
      // Remove user from selection
      const newValue = value.filter((u) => u.user_uuid !== user.user_uuid);
      onSelect?.(newValue);
    } else {
      // Add user to selection
      const resolvedUser =
        user.user_uuid === assignToMeOption.user_uuid && user.user_name === 'Assign to me'
          ? {
              ...user,
              user_name: `${userInfo.user.first_name} ${userInfo.user.last_name ?? ''}`.trim(),
            }
          : user;
      onSelect?.([...value, resolvedUser]);
    }
  };

  // Handle dropdown close
  const handleDropdownClose = () => {
    setDropdownOpen(false);
    setSearchValue('');
  };

  // Button mode UI
  if (mode === 'button') {
    return (
      <ClickAwayListener onClickAway={handleDropdownClose}>
        <Box sx={{ display: 'inline-block' }}>
          <Badge
            badgeContent={value.length}
            color="secondary"
            sx={{
              '& .MuiBadge-badge': {
                right: 4,
                top: 4,
                minWidth: 20,
                height: 20,
                borderRadius: '50%',
                fontSize: '0.75rem',
                fontWeight: 'bold',
              },
            }}
          >
            <Button
              ref={buttonRef}
              variant="contained"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              disabled={disabled}
              sx={{
                minWidth: 120,
                height: 40,
                textTransform: 'none',
                borderColor: error ? theme.palette.error.main : undefined,
                color: error ? theme.palette.error.main : undefined,
                '&:hover': {
                  borderColor: error ? theme.palette.error.dark : undefined,
                },
              }}
            >
              {buttonLabel}
            </Button>
          </Badge>

          <Portal>
            <Popper
              placeholder={undefined}
              onResize={undefined}
              onResizeCapture={undefined}
              onPointerEnterCapture={undefined}
              onPointerLeaveCapture={undefined}
              open={dropdownOpen}
              anchorEl={buttonRef.current}
              placement="bottom-start"
              sx={{
                zIndex: 9999,
                mt: 1,
              }}
            >
              <Box
                sx={{
                  backgroundColor: 'white',
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                  boxShadow: theme.shadows[3],
                  maxHeight: 400,
                  overflow: 'hidden',
                  minWidth: 300,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Search Input */}
                <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                  <TextField
                    size="small"
                    placeholder="Search users..."
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    fullWidth
                    variant="outlined"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        fontSize: '0.875rem',
                      },
                    }}
                  />
                </Box>

                {/* User List */}
                <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
                  <List dense>
                    {sortedUsers.map((user) => (
                      <ListItem key={user.user_uuid} disablePadding>
                        <ListItemButton
                          onClick={() => toggleUserSelection(user)}
                          dense
                          sx={{
                            backgroundColor: isUserSelected(user)
                              ? theme.palette.action.selected
                              : 'transparent',
                            '&:hover': {
                              backgroundColor: isUserSelected(user)
                                ? theme.palette.action.hover
                                : theme.palette.action.hover,
                            },
                          }}
                        >
                          <Checkbox checked={isUserSelected(user)} size="small" sx={{ mr: 1 }} />
                          <ListItemText
                            primary={user.user_name}
                            secondary={user.user_email}
                            primaryTypographyProps={{
                              fontSize: '0.875rem',
                              fontWeight: isUserSelected(user) ? 600 : 400,
                            }}
                            secondaryTypographyProps={{
                              fontSize: '0.75rem',
                            }}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                    {sortedUsers.length === 0 && (
                      <ListItem>
                        <ListItemText
                          primary="No users found"
                          sx={{ textAlign: 'center', color: 'text.secondary' }}
                        />
                      </ListItem>
                    )}
                  </List>
                </Box>
              </Box>
            </Popper>
          </Portal>
        </Box>
      </ClickAwayListener>
    );
  }

  // Default mode
  return AutocompleteComponent;
};

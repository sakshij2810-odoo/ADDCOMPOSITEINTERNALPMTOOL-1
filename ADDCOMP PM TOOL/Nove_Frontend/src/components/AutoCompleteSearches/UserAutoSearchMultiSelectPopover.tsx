import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Avatar,
  Box,
  Chip,
  Popover,
  TextField,
  Typography,
  InputAdornment,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemButton,
  ListSubheader,
  Checkbox,
  Divider,
  AvatarGroup,
  Stack,
  useTheme,
  Tooltip,
  SxProps,
} from '@mui/material';
import { Search, Close, PersonAdd } from '@mui/icons-material';
import { debounce } from 'lodash';
import axios_base_api from 'src/utils/axios-base-api';
import { IUser } from 'src/redux/UserProfileList/userProfile.types';
import { useAuthContext as useAuth } from 'src/auth/hooks';
import { useLoggedInUserInfo } from 'src/hooks';
import GroupIcon from '@mui/icons-material/Group';

interface IUsers {
  user_uuid: string;
  user_name: string;
  user_email: string;
  _group?: string;
}

interface IUserAutoSearchMultiSelect {
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  value: IUsers[];
  onSelect?: (data: IUsers[]) => void;
  error?: boolean;
  role?: 'USER' | 'EMPLOYEE';
  iconClick?: boolean;
  iconMode?: boolean; // NEW PROP
  sx?: SxProps;
  showClearIcon?: boolean;
  maxAvatars?: number;
}

export const UserAutoSearchMultiSelectPopover: React.FC<IUserAutoSearchMultiSelect> = ({
  label,
  placeholder = 'EMPTY',
  disabled = false,
  error = false,
  value,
  onSelect,
  role,
  iconClick = false,
  iconMode = false, // NEW
  sx,
  showClearIcon = true,
  maxAvatars = 4,
}) => {
  // const { company } = useBillingCompanyContext();
  const company = { customer_uuid: null };
  const { userInfo } = useAuth();
  const { email: loginedUserEmail } = useLoggedInUserInfo();

  const [usersList, setUsersList] = useState<IUsers[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);
  const theme = useTheme();

  const searchCache = useRef<Map<string, IUsers[]>>(new Map());

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!disabled) setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
    setInputValue('');
  };

  const handleRemoveUser = (userToRemove: IUsers) => {
    const newSelected = value.filter((user) => user.user_uuid !== userToRemove.user_uuid);
    onSelect?.(newSelected);
  };

  const isUserSelected = (user: IUsers) => {
    return value.some((u) => u.user_uuid === user.user_uuid);
  };

  const handleUserToggle = (user: IUsers) => {
    if (isUserSelected(user)) {
      onSelect?.(value.filter((u) => u.user_uuid !== user.user_uuid));
    } else {
      onSelect?.([...value, user]);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((word) => word[0])
      .join('')
      .toUpperCase();
  };

  const getAvatarColor = (index: number) => {
    const colors = ['#1976d2', '#9c27b0', '#f57c00', '#388e3c', '#d32f2f'];
    return colors[index % colors.length];
  };

  const assignToMeOption: IUsers = useMemo(
    () => ({
      user_uuid: userInfo?.user.user_uuid ?? 'current-user',
      user_name: `${userInfo?.user.first_name ?? ''} ${userInfo?.user.last_name ?? ''}`.trim(),
      user_email: loginedUserEmail ?? '',
      _group: 'Me',
    }),
    [userInfo, loginedUserEmail]
  );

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
            status: 'ACTIVE',
          },
        });

        const apiData = Array.isArray(res.data.data) ? res.data.data : [];
        const data: IUsers[] = apiData.map((user: IUser) => ({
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
    }, 300),
    []
  );

  useEffect(() => {
    fetchUsersAsync('', role);
  }, []);

  useEffect(() => {
    const searchText = inputValue.trim();
    if (searchText.length === 0 || searchText.length > 1) {
      fetchUsersAsync(searchText, role);
    }
  }, [inputValue, role, fetchUsersAsync]);

  const combinedOptions: IUsers[] = useMemo(() => {
    const others = usersList.filter((u) => u.user_uuid !== assignToMeOption.user_uuid);
    return [assignToMeOption, ...others];
  }, [usersList, assignToMeOption]);

  // ----------- UI: ICON MODE OR STACK MODE -----------------
  return (
    <>
      {iconMode ? (
        // --------- ICON MODE ----------
        <Stack
          onClick={handleClick}
          width={'max-content'}
          direction={'row'}
          alignItems={'center'}
          justifyContent={'flex-end'}
          sx={{
            cursor: 'pointer',
            px: 1,
            py: 0.5,
            gap: 0.5,
            backgroundColor: value.length === 0 ? undefined : theme.palette.grey[100],
            borderRadius: '5px',
            border: value.length === 0 ? undefined : theme.palette.grey[900],
          }}
        >
          {value.length === 0 ? (
            <GroupIcon color="primary" fontSize="small" />
          ) : value.length === 1 ? (
            <>
              <Avatar
                sx={{
                  bgcolor: getAvatarColor(0),
                  width: 26,
                  height: 26,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {getInitials(value[0]._group === 'Me' ? 'Me' : value[0].user_name)}
              </Avatar>
              <Box
                sx={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 120,
                  fontSize: 12,
                  alignItems: 'center',
                }}
              >
                {value[0].user_name}
              </Box>
            </>
          ) : (
            <AvatarGroup
              max={4}
              sx={{
                '& .MuiAvatar-root': {
                  fontSize: 12,
                  width: 26,
                  height: 26,
                  fontWeight: 500,
                  border: '2px solid #fff',
                },
              }}
            >
              {value.map((user, idx) => (
                <Tooltip key={user.user_uuid} title={user.user_name} placement="top" arrow>
                  <Avatar
                    sx={{
                      bgcolor: getAvatarColor(idx),
                    }}
                  >
                    {getInitials(user._group === 'Me' ? 'Me' : user.user_name)}
                  </Avatar>
                </Tooltip>
              ))}
            </AvatarGroup>
          )}
        </Stack>
      ) : (
        // ----------- STACK MODE ----------
        <Stack
          onClick={handleClick}
          width={'100%'}
          direction={'row'}
          alignItems={'center'}
          borderRadius={1}
          border="1px solid"
          borderColor="divider"
          // justifyContent={"flex-end"}
        >
          {value.length > 0 ? (
            <AvatarGroup
              max={maxAvatars}
              sx={{
                width: '100%',
                alignItems: 'center',
                ...sx,
                '& .MuiAvatar-root': {
                  width: 30,
                  height: 30,
                  fontSize: 12,
                  fontWeight: 600,
                },
                '& .MuiAvatar-root:last-of-type': {
                  width: 30,
                  height: 30,
                  fontSize: 12,
                  fontWeight: 600,
                },
              }}
            >
              {value.map((user, index) => (
                <Box
                  key={user.user_uuid}
                  sx={{
                    position: 'relative',
                    '&:hover .remove-icon': {
                      opacity: 1,
                    },
                  }}
                >
                  <Avatar
                    sx={{
                      width: 34,
                      height: 34,
                      bgcolor: getAvatarColor(index),
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {getInitials(user._group === 'Me' ? 'Me' : user.user_name)}
                  </Avatar>

                  {/* Cross Icon on Hover */}
                  <IconButton
                    className="remove-icon"
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveUser(user);
                    }}
                    sx={{
                      position: 'absolute',
                      top: 0,
                      right: 0,
                      backgroundColor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'divider',
                      p: 0,
                      opacity: 0,
                      transition: 'opacity 0.2s',
                      '&:hover': {
                        backgroundColor: 'error.main',
                        color: '#fff',
                      },
                    }}
                  >
                    <Close sx={{ fontSize: 12 }} />
                  </IconButton>
                </Box>
              ))}
            </AvatarGroup>
          ) : (
            <Stack
              // width="100%"
              direction="row"
              alignItems="center"
              sx={{
                borderRadius: '5px',
                p: 0.4,
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 1,
                cursor: 'pointer',
              }}
            >
              <IconButton
                size="small"
                sx={{
                  backgroundColor: 'primary.main',
                  color: 'white',
                  '&:hover': {
                    backgroundColor: 'primary.main', // darker shade on hover
                    color: 'white', // keep icon white
                  },
                }}
              >
                <GroupIcon fontSize="small" />
              </IconButton>
              <Typography fontWeight={600} variant="body2" color="textSecondary">
                {label}
              </Typography>
            </Stack>
          )}

          {value.length > 0 && showClearIcon && (
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onSelect?.([]);
              }}
              sx={{ ml: 'auto', p: 0.5, width: 'fit-content' }}
            >
              <Close fontSize="small" />
            </IconButton>
          )}
        </Stack>
      )}

      {/* ------------------- POPOVER ------------------- */}
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: {
            mt: 1.5,
            width: 350,
            maxHeight: 400,
            borderRadius: 2,
            boxShadow: '0px 4px 12px rgba(0,0,0,0.08)',
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
          },
        }}
      >
        <Box sx={{ p: 2, pt: 1 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search or enter email..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ fontSize: 20, color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '999px',
                fontSize: 14,
              },
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: 'divider',
              },
              mb: 1,
            }}
          />
        </Box>

        <List sx={{ py: 0, maxHeight: 280, overflow: 'auto' }}>
          <ListSubheader sx={{ bgcolor: 'background.paper', px: 2 }}>Assignees</ListSubheader>

          {combinedOptions.map((user, index) => (
            <ListItem key={user.user_uuid} disablePadding>
              <ListItemButton
                onClick={() => handleUserToggle(user)}
                sx={{
                  px: 2,
                  py: 1,
                  mx: 1,
                  borderRadius: 1,
                  '&:hover': {
                    bgcolor: 'action.hover',
                  },
                }}
              >
                <Checkbox checked={isUserSelected(user)} sx={{ mr: 1, p: 0.5 }} size="small" />
                <ListItemAvatar sx={{ minWidth: 40 }}>
                  <Avatar
                    sx={{
                      bgcolor: getAvatarColor(index),
                      width: 36,
                      height: 36,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {getInitials(user._group === 'Me' ? 'Me' : user.user_name)}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={user._group === 'Me' ? 'Me' : user.user_name}
                  primaryTypographyProps={{
                    fontSize: 14,
                    fontWeight: 500,
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}

          <Divider sx={{ my: 1 }} />

          <ListItem disablePadding>
            <ListItemButton
              sx={{
                px: 2,
                py: 1.25,
                mx: 1,
                borderRadius: 1,
                '&:hover': {
                  bgcolor: 'action.hover',
                },
              }}
            >
              <ListItemAvatar sx={{ minWidth: 40 }}>
                <Avatar
                  sx={{
                    bgcolor: 'primary.light',
                    color: 'primary.main',
                    width: 36,
                    height: 36,
                  }}
                >
                  <PersonAdd sx={{ fontSize: 16 }} />
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary="Invite people via email"
                primaryTypographyProps={{
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'primary.main',
                }}
              />
            </ListItemButton>
          </ListItem>
        </List>
      </Popover>
    </>
  );
};

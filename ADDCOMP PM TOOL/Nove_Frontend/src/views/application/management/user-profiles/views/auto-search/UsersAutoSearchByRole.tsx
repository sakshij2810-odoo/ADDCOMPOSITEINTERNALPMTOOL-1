/* eslint-disable react-hooks/exhaustive-deps */
import React from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import { defaultUserProfile, IUserProfile } from 'src/redux';
import axios_base_api from 'src/utils/axios-base-api';
import { TextField, SxProps, Theme } from '@mui/material';

const INITIAL_STATE: IUserProfile = defaultUserProfile;

export interface IUsersAutoSearchByRole {
  label?: string;
  id?: string;
  roleId?: number;
  value: any;
  selectionBy?: 'user_uuid';
  onSelect?: (data: IUserProfile) => void;
  onChange?: (value: string | null, uuid: string | null) => void;
  disabled?: boolean;
  error?: boolean;
  helperText?: string | undefined;
  placeholder?: string;
  sx?: SxProps<Theme>;
}

export const UsersAutoSearchByRole: React.FC<IUsersAutoSearchByRole> = (props) => {
  const { roleId, value, label, selectionBy = 'user_uuid', disabled, error, helperText, placeholder, sx, onChange } = props;
  const [usersList, setUsersList] = React.useState<IUserProfile[]>([]);

  const fetchUsers = async () => {
    try {
      let url = '';
      if (roleId) {
        url = '?role_id=' + roleId;
      }
      const res = await axios_base_api.get(`/api/v1/user/get-user?status=ACTIVE`);
      const data: IUserProfile[] = res.data.data;
      const finalData: IUserProfile[] = [];
      for (const user of data) {
        finalData.push(user);
      }
      setUsersList(finalData);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const getOptionLabel = (option: IUserProfile) => {
    return `${option.first_name} ${option?.last_name || ''}`;
  };

  const getValue = () => {
    return usersList.find((option) => option.user_uuid === value) || null;
  };

  React.useEffect(() => {
    fetchUsers();
  }, []);

  React.useEffect(() => {
    getValue();
  }, [value]);

  return (
    <>
      <Autocomplete
        options={usersList}
        sx={{
          '.MuiOutlinedInput-root': {
            paddingTop: '8px',
            paddingBottom: '8px',
            fontSize: '0.8rem',
            color: 'rgb(38, 38, 38)',
          },
          ...sx,
        }}
        value={getValue()}
        defaultValue={value}
        getOptionLabel={getOptionLabel}
        onChange={(e, newValue) => {
          if (newValue) {
            if (onChange) {
              const fullName = `${newValue.first_name} ${newValue.last_name || ''}`.trim();
              onChange(fullName, newValue.user_uuid);
              return;
            }
            if (props.onSelect) {
              props.onSelect(newValue);
              return;
            }
          }
          if (onChange) {
            onChange(null, null);
          }
          if (props.onSelect) {
            props.onSelect(INITIAL_STATE);
          }
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label={label}
            placeholder={placeholder}
            fullWidth
            value={value}
            disabled={disabled}
            error={error}
            helperText={error && helperText}
          />
        )}
      />
    </>
  );
};

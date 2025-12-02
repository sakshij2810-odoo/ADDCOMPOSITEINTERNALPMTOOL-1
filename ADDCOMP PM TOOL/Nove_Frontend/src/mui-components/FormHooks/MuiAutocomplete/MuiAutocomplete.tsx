import React from 'react';
import Autocomplete, { AutocompleteProps } from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import CircularProgress from '@mui/material/CircularProgress';

export interface MuiAutocompleteProps<T> extends Omit<AutocompleteProps<T, false, false, false>, 'renderInput'> {
  name: string;
  label?: string;
  error?: string;
  placeholder?: string;
  helperText?: string;
  required?: boolean;
  variant?: 'outlined' | 'filled' | 'standard';
}

export function MuiAutocomplete<T>({
  name,
  label,
  error,
  placeholder,
  helperText,
  required,
  variant = 'outlined',
  loading,
  ...other
}: MuiAutocompleteProps<T>) {
  return (
    <Autocomplete
      id={`${name}-autocomplete`}
      loading={loading}
      {...other}
      renderInput={(params) => (
        <TextField
          {...params}
          name={name}
          label={label}
          placeholder={placeholder}
          error={!!error}
          helperText={error || helperText}
          required={required}
          variant={variant}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? <CircularProgress color="inherit" size={20} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}

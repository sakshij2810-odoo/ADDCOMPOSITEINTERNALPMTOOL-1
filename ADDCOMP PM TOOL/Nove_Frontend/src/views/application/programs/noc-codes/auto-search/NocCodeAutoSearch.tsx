import { Autocomplete, TextField } from '@mui/material';

interface NocCodeAutoSearchProps {
  value?: string | null;
  onChange?: (value: string | null) => void;
  label?: string;
  error?: boolean;
  helperText?: string;
}

export function NocCodeAutoSearch({
  value,
  onChange,
  label = 'NOC Code',
  error,
  helperText,
}: NocCodeAutoSearchProps) {
  return (
    <Autocomplete
      value={value || null}
      onChange={(_, newValue) => onChange?.(newValue)}
      options={[]}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          error={error}
          helperText={helperText}
        />
      )}
    />
  );
}

export default NocCodeAutoSearch;

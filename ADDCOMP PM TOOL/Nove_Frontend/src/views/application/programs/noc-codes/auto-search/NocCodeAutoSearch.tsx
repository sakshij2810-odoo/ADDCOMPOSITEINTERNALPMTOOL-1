import { Autocomplete, TextField } from '@mui/material';

interface NocCodeValue {
  uuid?: string;
  title?: string;
  code?: string;
}

interface NocCodeResult {
  noc_codes_uuid?: string;
  noc_codes_groups_title?: string;
  noc_unit_groups_code?: string;
}

interface NocCodeAutoSearchProps {
  value?: string | NocCodeValue | null;
  onChange?: (value: string | null) => void;
  onSelect?: (value: NocCodeResult) => void;
  label?: string;
  error?: boolean | string;
  helperText?: string;
}

export function NocCodeAutoSearch({
  value,
  onChange,
  onSelect,
  label = 'NOC Code',
  error,
  helperText,
}: NocCodeAutoSearchProps) {
  const displayValue = typeof value === 'object' ? value?.title || '' : value || '';
  
  return (
    <Autocomplete
      value={displayValue}
      freeSolo
      onChange={(_, newValue) => {
        if (typeof newValue === 'string') {
          onChange?.(newValue);
          onSelect?.({
            noc_codes_uuid: '',
            noc_codes_groups_title: newValue,
            noc_unit_groups_code: '',
          });
        }
      }}
      options={[]}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          error={!!error}
          helperText={typeof error === 'string' ? error : helperText}
        />
      )}
    />
  );
}

export default NocCodeAutoSearch;

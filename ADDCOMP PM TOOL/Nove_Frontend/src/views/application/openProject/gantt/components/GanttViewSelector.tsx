import React from 'react';
import {
  Box,
  FormControl,
  Select,
  MenuItem,
  Typography,
  SelectChangeEvent,
} from '@mui/material';
import { GanttViewMode, GANTT_VIEW_OPTIONS } from '../types';

interface GanttViewSelectorProps {
  value: GanttViewMode;
  onChange: (view: GanttViewMode) => void;
}

export const GanttViewSelector: React.FC<GanttViewSelectorProps> = ({
  value,
  onChange,
}) => {
  const handleChange = (event: SelectChangeEvent<GanttViewMode>) => {
    onChange(event.target.value as GanttViewMode);
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
        View:
      </Typography>
      <FormControl size="small" sx={{ minWidth: 160 }}>
        <Select
          value={value}
          onChange={handleChange}
          displayEmpty
          sx={{
            '& .MuiSelect-select': {
              py: 0.75,
            },
          }}
        >
          {GANTT_VIEW_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              <Box>
                <Typography variant="body2">{option.label}</Typography>
              </Box>
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
};

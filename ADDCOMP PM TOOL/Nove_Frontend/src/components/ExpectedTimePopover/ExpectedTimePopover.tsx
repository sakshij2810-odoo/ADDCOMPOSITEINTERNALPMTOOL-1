import { Box, IconButton, Popover, Stack, Typography, useTheme } from '@mui/material';
import React, { useState } from 'react';
import { Close } from '@mui/icons-material';

import { formatDuration } from '../../helpers';
import { CustomDurationPicker } from '../formsComponents/CustomDurationPicker';

interface IEditableDatePicker {
  label: string;
  value: string; // e.g., "4.5"
  onChange: (value: string) => void;
  placeholder?: string;
}

/** Convert decimal hours "4.5" → "4h 30m" */

/** Parse decimal string to { hours, minutes } */
function parseDuration(decimal: string | number) {
  const num = typeof decimal === 'string' ? parseFloat(decimal) : decimal;
  if (isNaN(num) || num < 0) return { hours: 0, minutes: 0 };
  return {
    hours: Math.floor(num),
    minutes: Math.round((num - Math.floor(num)) * 60),
  };
}

export const ExpectedTimePopover: React.FC<IEditableDatePicker> = ({
  label,
  value,
  onChange,
  placeholder = 'Select expected time',
}) => {
  const theme = useTheme();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(''); // ✅ clear via onChange
    handleClose();
  };

  return (
    <>
      {/* Clickable display */}
      <Stack
        onClick={handleClick}
        width="100%"
        direction="row"
        alignItems="center"
        justifyContent="flex-start"
        sx={{
          backgroundColor: value ? 'transparent' : theme.palette.grey[200],
          borderRadius: 1,
          p: 1,
          cursor: 'pointer',
          minHeight: 36,
          userSelect: 'none',
        }}
      >
        {value ? (
          <Typography variant="body2" color="textPrimary">
            {formatDuration(value)}
          </Typography>
        ) : (
          <Typography variant="body2" color="textSecondary">
            {placeholder}
          </Typography>
        )}
        {value && (
          <IconButton size="small" onClick={handleClear} sx={{ ml: 'auto', p: 0.5 }}>
            <Close fontSize="small" />
          </IconButton>
        )}
      </Stack>

      {/* Popover */}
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
            borderRadius: 2,
            boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.08)',
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
          },
        }}
      >
        <Box p={2}>
          <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 'bold' }}>
            {label}
          </Typography>
          <CustomDurationPicker
            value={parseDuration(value)}
            fullWidth
            onChange={(val) => {
              const decimalHours = val.hours + val.minutes / 60;
              const decimalString = decimalHours.toFixed(2); // e.g., "4.50"
              onChange(decimalString); // ✅ notify parent
              handleClose();
            }}
          />
        </Box>
      </Popover>
    </>
  );
};

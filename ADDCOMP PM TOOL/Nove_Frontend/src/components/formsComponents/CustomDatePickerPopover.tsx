import React, { useState, useRef } from 'react';
import { Stack, IconButton, Typography } from '@mui/material';
import { Close, CalendarToday } from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { Dayjs } from 'dayjs';

type CustomDatePickerProps = {
  /** ISO date string, e.g. "2025-08-13" or null */
  value: string | null;
  /** Returns ISO date string or null when changed */
  onChange: (newValue: string | null) => void;
  /** Optional display format for typography only */
  displayFormat?: string;
  showClearIcon?: boolean;
};

export const CustomDatePickerPopover: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  displayFormat = 'DD/MM/YYYY', // only for display purposes
  showClearIcon = true,
}) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement | HTMLSpanElement | null>(null);

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);
  const handleClear = () => {
    onChange(null); // clear at parent
    setOpen(false); // also close popper
  };

  return (
    <>
      <Stack direction="row" alignItems="center" px={0.5} py={1}>
        {value ? (
          <Typography
            variant="body1"
            sx={{ cursor: 'pointer' }}
            onClick={handleOpen}
            title="Click to change date"
            ref={anchorRef as React.RefObject<HTMLSpanElement>}
          >
            {dayjs(value).format(displayFormat)}
          </Typography>
        ) : (
          <IconButton
            ref={anchorRef as React.RefObject<HTMLButtonElement>}
            onClick={handleOpen}
            aria-label="select date"
          >
            <CalendarToday fontSize="small" color="primary" />
          </IconButton>
        )}

        {value && showClearIcon && (
          <IconButton onClick={handleClear} aria-label="clear date" size="small" color="error">
            <Close fontSize="small" />
          </IconButton>
        )}
      </Stack>

      <DatePicker
        open={open}
        onClose={handleClose}
        value={value ? dayjs(value) : null}
        onChange={(newValue: Dayjs | null) => {
          // Only update if a date was actually picked
          if (newValue) {
            onChange(newValue.toISOString());
          }
          handleClose();
        }}
        slots={{ textField: () => null }}
        slotProps={{
          popper: {
            anchorEl: anchorRef.current,
            modifiers: [{ name: 'offset', options: { offset: [0, 10] } }],
          },
        }}
      />
    </>
  );
};

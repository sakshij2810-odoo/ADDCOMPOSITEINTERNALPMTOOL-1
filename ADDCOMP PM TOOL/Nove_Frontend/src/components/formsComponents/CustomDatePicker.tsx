import React from 'react';
import dayjs from 'dayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker, renderTimeViewClock } from '@mui/x-date-pickers';
import { Typography } from '@mui/material';
import { toDayjs, formatDate } from 'src/utils/dateAdapter';

export const CustomDatePicker: React.FC<{
  value: string | null;
  placeholder?: string;
  sx?: any;
  disabled?: boolean;
  views?: ('day' | 'month' | 'year')[];
  inputFormat?: string;
  fullWidth?: boolean;
  errorMessage?: string;
  minDate?: any;
  maxDate?: any;
  onChange: (value: string | null, timeWithSeconds: string | null, dayjsObject: any) => void;
}> = (props) => {
  const {
    value,
    sx,
    placeholder,
    views = ['year', 'month', 'day'],
    inputFormat = 'DD-MM-YYYY',
    fullWidth,
    disabled,
    errorMessage,
    minDate,
    maxDate,
  } = props;

  const dateValue = toDayjs(value);
  const minDateValue = toDayjs(minDate);
  const maxDateValue = toDayjs(maxDate);

  return (
    <>
      <DatePicker
        views={views}
        label={placeholder}
        disabled={disabled}
        format={inputFormat}
        sx={{
          width: fullWidth ? '100%' : 'unset',
          '& .MuiInputLabel-root': {
            fontSize: '0.8rem',
            marginTop: '-0.4rem',
          },
          '& .MuiInputLabel-shrink': {
            fontSize: '0.85rem',
            fontWeight: 600,
            marginTop: '0.1rem',
          },
          '& .MuiOutlinedInput-input': {
            padding: '9px 13px',
            fontSize: '0.8rem',
            color: 'rgb(38, 38, 38)',
          },
          ...sx,
        }}
        minDate={minDateValue ?? undefined}
        maxDate={maxDateValue ?? undefined}
        value={dateValue ?? undefined}
        onChange={(newValue) => {
          if (newValue && dayjs(newValue).isValid()) {
            const newDate = dayjs(newValue).format('YYYY-MM-DD');
            props.onChange(newDate, newDate, newValue);
          } else {
            props.onChange(null, null, null);
          }
        }}
      />
      {errorMessage && <Typography variant="caption" color="error">{errorMessage}</Typography>}
    </>
  );
};

export const CustomTimePicker: React.FC<{
  value: any;
  sx?: any;
  fullWidth?: boolean;
  onChange: (value: any) => void;
  onClear?: () => void;
  disabled?: boolean;
  iconDisable?: boolean;
  format?: 'hh:mm A' | string;
}> = (props) => {
  const { value, sx, fullWidth, disabled, iconDisable, format, onClear } = props;
  const timeString = value;
  const timeValue = timeString ? dayjs(timeString, 'HH:mm:ss') : null;

  return (
    <TimePicker
      value={timeValue && timeValue.isValid() ? timeValue : null}
      disabled={disabled}
      viewRenderers={{
        hours: renderTimeViewClock,
        minutes: renderTimeViewClock,
        seconds: renderTimeViewClock,
      }}
      format={format}
      onChange={(newValue) => {
        if (newValue && dayjs(newValue).isValid()) {
          props.onChange(newValue);
        } else {
          if (onClear) {
            onClear();
          }
        }
      }}
      slots={{
        ...(iconDisable && {
          openPickerIcon: () => null,
          openPickerButton: () => null,
        }),
      }}
      slotProps={{
        textField: {
          InputProps: {
            endAdornment: iconDisable ? null : undefined,
          },
        },
      }}
      sx={{
        width: fullWidth ? '100%' : 'unset',
        '& .MuiOutlinedInput-input': {
          padding: '9px 13px',
          fontSize: '0.8rem',
          color: 'rgb(38, 38, 38)',
        },
        ...sx,
      }}
    />
  );
};

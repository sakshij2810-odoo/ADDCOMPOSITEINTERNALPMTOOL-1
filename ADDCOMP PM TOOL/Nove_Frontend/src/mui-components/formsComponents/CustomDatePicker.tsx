/* eslint-disable react/destructuring-assignment */
import React, { useCallback } from 'react';
import moment, { Moment } from 'moment-timezone';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker, renderTimeViewClock } from '@mui/x-date-pickers';
import { ErrorMessage } from '../ErrorMessage/ErrorMessage';

interface CustomDatePickerProps {
  value: string;
  sx?: any;
  disabled?: boolean;
  views?: ('day' | 'month' | 'year')[];
  inputFormat?: string;
  fullWidth?: boolean;
  errorMessage?: string;
  onChange: (value: any, timeWithSeconds: any, momentObject: Moment | null) => void;
}

const CustomDatePickerComponent: React.FC<CustomDatePickerProps> = (props) => {
  const {
    value,
    sx,
    views = ['year', 'month', 'day'],
    inputFormat = 'MM-DD-YYYY',
    fullWidth,
    disabled,
    errorMessage,
  } = props;

  // Memoized onChange handler to prevent unnecessary re-renders
  const handleDateChange = useCallback((newValue: any) => {
    try {
      console.log('📅 [CustomDatePicker] Date change triggered:', { newValue, type: typeof newValue });
      
      if (newValue) {
        // Validate the date
        if (!moment.isMoment(newValue) && !newValue.isValid?.()) {
          console.warn('⚠️ [CustomDatePicker] Invalid date object:', newValue);
          props.onChange(null, null, null);
          return;
        }

        const momentObj = moment.isMoment(newValue) ? newValue : moment(newValue);
        
        if (!momentObj.isValid()) {
          console.error('❌ [CustomDatePicker] Invalid date value:', newValue);
          console.log('📊 [CustomDatePicker] Moment validation failed - returning null');
          props.onChange(null, null, null);
          return;
        }

        const newDate = momentObj.format('YYYY-MM-DD');
        const newDate1 = momentObj.format('YYYY-MM-DD, HH:mm:ss a');
        console.log('✅ [CustomDatePicker] Date formatted successfully:', { newDate, newDate1 });
        props.onChange(newDate, newDate1, momentObj);
      } else {
        console.log('📅 [CustomDatePicker] Null/undefined date, clearing value');
        props.onChange(null, null, null);
      }
    } catch (error) {
      console.error('❌ [CustomDatePicker] Error in date change handler:', error);
      console.error('📊 [CustomDatePicker] Error details:', { 
        message: (error as Error).message,
        stack: (error as Error).stack 
      });
      props.onChange(null, null, null);
    }
  }, [props.onChange]);

  return (
    <>
      <DatePicker
        views={views}
        disabled={disabled}
        format={inputFormat}
        slotProps={{
          popper: {
            sx: {
              '& .MuiPickersPopper-root': {
                zIndex: 1300,
              },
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
        value={value ? (moment(value) as any) : null}
        onChange={handleDateChange}
      />
      {errorMessage && <ErrorMessage value={errorMessage} />}
    </>
  );
};

// Memoize the component to prevent unnecessary re-renders
export const CustomDatePicker = React.memo(CustomDatePickerComponent);

interface CustomShrinkDatePickerProps {
  value: string;
  label: string;
  sx?: any;
  disabled?: boolean;
  views?: ('day' | 'month' | 'year')[];
  inputFormat?: string;
  fullWidth?: boolean;
  errorMessage?: string;
  onChange: (value: any, timeWithSeconds: any, momentObject: Moment | null) => void;
}

const CustomShrinkDatePickerComponent: React.FC<CustomShrinkDatePickerProps> = (props) => {
  const {
    value,
    sx,
    views = ['year', 'month', 'day'],
    inputFormat = 'MM-DD-YYYY',
    fullWidth,
    disabled,
    errorMessage,
  } = props;

  const handleDateChange = useCallback((newValue: any) => {
    try {
      console.log('📅 [CustomShrinkDatePicker] Date change triggered:', { newValue });
      if (newValue) {
        if (!moment.isMoment(newValue) && !newValue.isValid?.()) {
          console.warn('⚠️ [CustomShrinkDatePicker] Invalid date object');
          props.onChange(null, null, null);
          return;
        }
        const momentObj = moment.isMoment(newValue) ? newValue : moment(newValue);
        if (!momentObj.isValid()) {
          console.error('❌ [CustomShrinkDatePicker] Invalid date value');
          props.onChange(null, null, null);
          return;
        }
        const newDate = momentObj.format('YYYY-MM-DD');
        const newDate1 = momentObj.format('YYYY-MM-DD, HH:mm:ss a');
        console.log('✅ [CustomShrinkDatePicker] Date formatted:', { newDate });
        props.onChange(newDate, newDate1, momentObj);
      } else {
        console.log('📅 [CustomShrinkDatePicker] Clearing date');
        props.onChange(null, null, null);
      }
    } catch (error) {
      console.error('❌ [CustomShrinkDatePicker] Error:', error);
      props.onChange(null, null, null);
    }
  }, [props.onChange]);

  return (
    <>
      <DatePicker
        views={views}
        label={props.label}
        disabled={disabled}
        format={inputFormat}
        sx={{
          width: fullWidth ? '100%' : 'unset',
          '& .MuiInputLabel-shrink': {
            fontSize: '1.3rem',
            fontWeight: 600,
          },
          '& .MuiInputLabel-shrink + .MuiOutlinedInput-root': {
            '& fieldset': {
              legend: {
                maxWidth: '100%',
                fontSize: '1.05rem',
              },
            },
          },
          ...sx,
        }}
        value={value ? (moment(value) as any) : null}
        onChange={handleDateChange}
      />
      {errorMessage && <ErrorMessage value={errorMessage} />}
    </>
  );
};

export const CustomShrinkDatePicker = React.memo(CustomShrinkDatePickerComponent);

interface CustomTimePickerProps {
  value: string | null;
  sx?: any;
  fullWidth?: boolean;
  onChange: (value: string) => void;
  disabled?: boolean;
  format?: 'hh:mm A' | string;
}

const CustomTimePickerComponent: React.FC<CustomTimePickerProps> = (props) => {
  const { value, sx, fullWidth, disabled, format } = props;

  const handleTimeChange = useCallback((newValue: any) => {
    try {
      console.log('⏰ [CustomTimePicker] Time change triggered:', { newValue });
      if (newValue) {
        const formattedTime = newValue.format();
        console.log('✅ [CustomTimePicker] Time formatted:', { formattedTime });
        props.onChange(formattedTime);
      } else {
        console.log('⏰ [CustomTimePicker] Null time value');
      }
    } catch (error) {
      console.error('❌ [CustomTimePicker] Error:', error);
    }
  }, [props.onChange]);

  const timeString = value;
  const momentObject = moment(timeString);

  return (
    <TimePicker
      value={momentObject as any}
      disabled={disabled}
      viewRenderers={{
        hours: renderTimeViewClock,
        minutes: renderTimeViewClock,
        seconds: renderTimeViewClock,
      }}
      format={format}
      onChange={handleTimeChange}
      sx={{
        width: fullWidth ? '100%' : 'unset',
        '& .MuiOutlinedInput-input': {
          padding: '9px 13px',
          fontSize: '0.8rem',
          color: 'rgb(38, 38, 38)',
        },
      }}
    />
  );
};

export const CustomTimePicker = React.memo(CustomTimePickerComponent);

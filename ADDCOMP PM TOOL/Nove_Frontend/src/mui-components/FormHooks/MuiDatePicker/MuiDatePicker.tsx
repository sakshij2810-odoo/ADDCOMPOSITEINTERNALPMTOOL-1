import type { Dayjs } from 'dayjs';
import type { TextFieldProps } from '@mui/material/TextField';
import type { DatePickerProps } from '@mui/x-date-pickers/DatePicker';
import type { MobileDateTimePickerProps } from '@mui/x-date-pickers/MobileDateTimePicker';

import dayjs from 'dayjs';

import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { MobileDateTimePicker } from '@mui/x-date-pickers/MobileDateTimePicker';

import { formatStr } from 'src/utils/format-time';
import { STANDARD_APP_DATE_FORMAT, STANDARD_APP_DATE_TIME_FORMAT, STANDARD_APP_TIME_FORMAT } from 'src/utils/format-date-time';
import { styled } from '@mui/material';
import { TimePicker, TimePickerProps } from '@mui/x-date-pickers';



const CustomDatePicker = styled(DatePicker)(({ theme }) => (theme.palette.mode === "light" && {
    '& .MuiOutlinedInput-root': {
        '& fieldset': {
            borderColor: '#00000082', // Default border color
        },
        // '&:hover fieldset': {
        //     borderColor: 'green', // Border color on hover
        // },
        // '&.Mui-focused fieldset': {
        //     borderColor: 'red', // Border color when focused
        // },
    },
}));

// ----------------------------------------------------------------------
// console.log("date onChage ==> ", {
//     standard_output: newValue,
//     dayjs_standard_output: dayjs(newValue),
//     dayjs_iso_format: dayjs(newValue).toISOString(),
//     dayjs_custom_format: dayjs(newValue).format(STANDARD_APP_DATE_FORMAT),
// })
// ===== Output ==========
// {
//     "standard_output": "2025-01-14T18:30:00.000Z",
//     "dayjs_standard_output": "2025-01-14T18:30:00.000Z",
//     "dayjs_iso_format": "2025-01-14T18:30:00.000Z",
//     "dayjs_custom_format": "01/15/2025"
// }
type IMuiDatePickerProps = {
    name: string;
    size?: TextFieldProps["size"]
    error?: string
    onChange?: (value: string) => void
    format?: string
    value?: Dayjs | null | string
    formattedOutput?: boolean
    label?: string
    disabled?: boolean
    minDate?: Dayjs
    maxDate?: Dayjs
    sx?: any
    slotProps?: any
};

export const MuiDatePicker: React.FC<IMuiDatePickerProps> = (props) => {
    const { name, size, slotProps, error, format, formattedOutput, label, disabled, minDate, maxDate } = props;

    const dateValue = props.value && dayjs(props.value).isValid() ? dayjs(props.value) : null;

    return (
        <DatePicker
            name={name}
            label={label}
            disabled={disabled}
            minDate={minDate}
            maxDate={maxDate}
            value={dateValue}
            onChange={(newValue) => {
                if (!props.onChange) return;
                if (!newValue || !dayjs(newValue).isValid()) {
                    props.onChange('');
                    return;
                }
                if (formattedOutput) {
                    props.onChange(dayjs(newValue).format(format || STANDARD_APP_DATE_FORMAT));
                } else {
                    props.onChange(dayjs(newValue).toISOString());
                }
            }}
            format={format || STANDARD_APP_DATE_FORMAT}
            slotProps={{
                ...slotProps,
                textField: {
                    fullWidth: true,
                    size: size ? size : "small",
                    error: !!error,
                    helperText: error ?? (slotProps?.textField as TextFieldProps)?.error,
                    ...slotProps?.textField,
                },
            }}
        />
    );
}

// ----------------------------------------------------------------------

type IMuiMobileDateTimePickerProps = {
    name: string;
    size?: TextFieldProps["size"]
    error?: string
    onChange?: (value: string) => void
    format?: string
    value?: Dayjs | null | string
    formattedOutput?: boolean
    label?: string
    disabled?: boolean
    slotProps?: any
};

export const MuiMobileDateTimePicker: React.FC<IMuiMobileDateTimePickerProps> = (props) => {
    const { name, value, size, format, error, formattedOutput, slotProps, label, disabled } = props

    const dateTimeValue = value && dayjs(value).isValid() ? dayjs(value) : null;

    return (
        <MobileDateTimePicker
            name={name}
            label={label}
            disabled={disabled}
            value={dateTimeValue}
            onChange={(newValue) => {
                if (!props.onChange) return;
                if (!newValue || !dayjs(newValue).isValid()) {
                    props.onChange('');
                    return;
                }
                if (formattedOutput) {
                    props.onChange(dayjs(newValue).format(format || STANDARD_APP_DATE_FORMAT));
                } else {
                    props.onChange(dayjs(newValue).toISOString());
                }
            }}
            format={format || STANDARD_APP_DATE_TIME_FORMAT}
            slotProps={{
                textField: {
                    fullWidth: true,
                    size: size ? size : "small",
                    error: !!error,
                    helperText: error ?? (slotProps?.textField as TextFieldProps)?.error,
                    ...slotProps?.textField,
                },
                ...slotProps,
            }}
        />
    );
}


type IMuiTimePickerProps = {
    name: string;
    size?: TextFieldProps["size"]
    error?: string
    onChange?: (value: string) => void
    format?: string
    value?: Dayjs | null | string
    formattedOutput?: boolean
    label?: string
    disabled?: boolean
    slotProps?: any
};


export const MuiTimePicker: React.FC<IMuiTimePickerProps> = (props) => {
    const { name, value, size, format, error, formattedOutput, slotProps, label, disabled } = props

    const timeValue = value && dayjs(value).isValid() ? dayjs(value) : null;

    return (
        <TimePicker
            name={name}
            label={label}
            disabled={disabled}
            format={format || STANDARD_APP_TIME_FORMAT}
            value={timeValue}
            onChange={(newValue) => {
                if (!props.onChange) return;
                if (!newValue || !dayjs(newValue).isValid()) {
                    props.onChange('');
                    return;
                }
                if (formattedOutput) {
                    props.onChange(dayjs(newValue).format(format || STANDARD_APP_TIME_FORMAT));
                } else {
                    props.onChange(dayjs(newValue).toISOString());
                }
            }}
            slotProps={{
                textField: {
                    fullWidth: true,
                    size: size ? size : "small",
                    error: !!error,
                    helperText: error ?? (slotProps?.textField as TextFieldProps)?.error,
                    ...slotProps?.textField,
                },
                ...slotProps,
            }}
        />
    );
}
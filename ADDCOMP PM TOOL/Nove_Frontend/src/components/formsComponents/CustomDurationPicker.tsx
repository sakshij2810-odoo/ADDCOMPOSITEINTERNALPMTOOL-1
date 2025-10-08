import React from "react";
import {
  Stack,
  MenuItem,
  Select,
  SelectChangeEvent,
  Typography,
} from "@mui/material";

interface CustomDurationPickerProps {
  value: { hours: number; minutes: number };
  onChange: (value: { hours: number; minutes: number }) => void;
  disabled?: boolean;
  fullWidth?: boolean;
  sx?: any;
}

export const CustomDurationPicker: React.FC<CustomDurationPickerProps> = ({
  value,
  onChange,
  disabled,
  fullWidth,
  sx,
}) => {
  const handleChange =
    (type: "hours" | "minutes") => (e: SelectChangeEvent) => {
      onChange({ ...value, [type]: parseInt(e.target.value, 10) });
    };

  return (
    <Stack
      direction="row"
      spacing={2}
      alignItems="center"
      sx={{
        width: fullWidth ? "100%" : "unset",
        ...sx,
      }}
    >
      <Typography variant="body2">Hours</Typography>
      <Select
        value={value.hours.toString()}
        onChange={handleChange("hours")}
        disabled={disabled}
        size="small"
        sx={{ minWidth: 80 }}
      >
        {[...Array(24)].map((_, i) => (
          <MenuItem key={i} value={i}>
            {i}
          </MenuItem>
        ))}
      </Select>

      <Typography variant="body2">Minutes</Typography>
      <Select
        value={value.minutes.toString()}
        onChange={handleChange("minutes")}
        disabled={disabled}
        size="small"
        sx={{ minWidth: 80 }}
      >
        {[...Array(60)].map((_, i) => (
          <MenuItem key={i} value={i}>
            {i}
          </MenuItem>
        ))}
      </Select>
    </Stack>
  );
};

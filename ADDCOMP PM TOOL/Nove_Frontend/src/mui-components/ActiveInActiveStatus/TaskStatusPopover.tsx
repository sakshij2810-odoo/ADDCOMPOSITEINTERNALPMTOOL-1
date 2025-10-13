import React, { useState } from 'react';
import {
  Box,
  Typography,
  Popover,
  InputBase,
  Divider,
  List,
  ListSubheader,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import { FiberManualRecord as DotIcon, Check as CheckIcon } from '@mui/icons-material';
import { STATUS_CONFIG } from '../../constants/constants';

interface IStatusOption {
  label: string;
  value: string;
  color: string;
  bgColor?: string;
  textColor?: string;
  group?: string | null;
}

interface IActiveInActiveStatusProps {
  status: string;
  onChange: (value: string) => void;
  size?: 'small' | 'medium' | 'large';
  options: IStatusOption[];
}

export const TaskStatusPopover: React.FC<IActiveInActiveStatusProps> = ({
  status,
  size = 'large',
  onChange,
  options,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [search, setSearch] = useState('');

  const { label, color, bgColor, textColor } = STATUS_CONFIG[status] || {
    label: status,
    color: '#9e9e9e',
    bgColor: '#eeeeee',
    textColor: '#1a1a1a',
  };

  const sizeStyles = {
    small: {
      px: 0.6,
      py: 0.3,
      pr: 1,
      fontSize: 9,
      height: 14,
      dotWidth: 5,
      dotHeight: 14,
      dotMarginRight: 0.8,
    },
    medium: {
      px: 0.8,
      py: 0.4,
      pr: 1.5,
      fontSize: 14,
      height: 18,
      dotWidth: 8,
      dotHeight: 18,
      dotMarginRight: 1,
    },
    large: {
      px: 1,
      py: 0.7,
      pr: 2,
      fontSize: 12,
      height: 22,
      dotWidth: 9,
      dotHeight: 22,
      dotMarginRight: 1.2,
    },
  }[size];

  // Handlers
  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
    setSearch('');
  };
  const handleSelect = (val: string) => {
    onChange(val);
    handleClose();
  };

  const safeOptions = Array.isArray(options) ? options : [];
  const filteredOptions = safeOptions.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  const groupedOptions = filteredOptions.reduce(
    (acc, item) => {
      const group = item.group || 'Other';
      acc[group] = [...(acc[group] || []), item];
      return acc;
    },
    {} as Record<string, typeof options>
  );

  const open = Boolean(anchorEl);

  return (
    <>
      {/* Status Box */}
      <Box
        onClick={handleClick}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          borderRadius: '8px',
          px: sizeStyles.px,
          py: sizeStyles.py,
          pr: sizeStyles.pr,
          fontSize: sizeStyles.fontSize,
          fontWeight: 550,
          backgroundColor: bgColor,
          color: textColor || '#1a1a1a',
          cursor: 'pointer',
          '&:hover': { opacity: 0.9 },
        }}
      >
        <Box
          sx={{
            width: sizeStyles.dotWidth,
            height: sizeStyles.dotHeight,
            borderRadius: '4px',
            backgroundColor: color,
            mr: sizeStyles.dotMarginRight,
          }}
        />
        <Typography sx={{ fontWeight: 550, fontSize: sizeStyles.fontSize }}>{label}</Typography>
      </Box>

      {/* Popover */}
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        PaperProps={{
          sx: {
            mt: 1.5,
            minWidth: 220,
            maxHeight: 350,
            overflow: 'auto',
            borderRadius: 2,
          },
        }}
      >
        <Box sx={{ px: 2, pt: 1 }}>
          <InputBase
            placeholder="Search..."
            fullWidth
            value={search}
            onChange={(e: any) => setSearch(e.target.value)}
            sx={{
              border: '1px solid #ccc',
              borderRadius: 1,
              px: 1.5,
              py: 0.5,
              fontSize: 14,
            }}
          />
        </Box>
        <Divider sx={{ my: 1 }} />

        {Object.entries(groupedOptions).map(([group, items]) => (
          <List
            key={group}
            subheader={
              <ListSubheader sx={{ fontSize: 12, lineHeight: 1.5, bgcolor: 'inherit' }}>
                {group}
              </ListSubheader>
            }
            dense
          >
            {items.map((option) => (
              <ListItemButton
                key={option.value}
                selected={option.value === status}
                onClick={() => handleSelect(option.value)}
                sx={{
                  '&.Mui-selected': { backgroundColor: '#fff0f0' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <DotIcon fontSize="small" sx={{ color: option.color }} />
                </ListItemIcon>
                <ListItemText primary={option.label} />
                {option.value === status && <CheckIcon fontSize="small" />}
              </ListItemButton>
            ))}
          </List>
        ))}
      </Popover>
    </>
  );
};

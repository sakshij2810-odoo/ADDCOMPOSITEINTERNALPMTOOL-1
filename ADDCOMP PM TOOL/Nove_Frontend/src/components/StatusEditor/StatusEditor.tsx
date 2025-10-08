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
  SxProps,
  Theme,
  Button,
  Stack,
  Tooltip,
  // Check,
} from '@mui/material';
import {
  FiberManualRecord as DotIcon,
  Check as CheckIcon,
  KeyboardArrowDownOutlined,
} from '@mui/icons-material';
import { formatedText } from '../../helpers/formatText';

interface IStatusBoxProps {
  value: string;
  onChange: (value: string) => void;
  options: {
    label: string;
    value: string;
    color: string;
    group?: string | null;
  }[];
  iconMode?: boolean;
  dropDownMode?: boolean;
}

export const StatusBox: React.FC<IStatusBoxProps> = ({
  value,
  onChange,
  options,
  iconMode = false,
  dropDownMode = true,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [search, setSearch] = useState('');

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
    setSearch('');
  };

  const handleSelect = (selectedValue: string) => {
    onChange(selectedValue);
    handleClose();
  };

  const open = Boolean(anchorEl);
  const currentLabel = options.find((option) => option.value === value) || {
    color: 'primary',
    group: '',
    label: 'Not Started',
    value: '',
  };

  const filteredOptions = options.filter((opt) =>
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

  return (
    <>
      {iconMode ? (
        <Stack direction={'row'} alignItems={'center'} spacing={1} onClick={handleClick}>
          <Tooltip
            arrow
            placement="top"
            title={currentLabel.label.toUpperCase()}
            componentsProps={{
              tooltip: {
                sx: {
                  backgroundColor: currentLabel?.color,
                  color: '#fff',
                  fontSize: 14,
                  fontWeight: 600,
                  textTransform: 'capitalize',
                },
              },
            }}
          >
            <DotIcon fontSize="small" sx={{ color: currentLabel?.color }} />
          </Tooltip>
          {/* <Typography variant="body2" color="textSecondary">
            {currentLabel.label.toLowerCase()}
          </Typography> */}
        </Stack>
      ) : (
        <Box onClick={dropDownMode ? handleClick : undefined}>
          <Button
            size="small"
            variant="contained"
            endIcon={dropDownMode ? <KeyboardArrowDownOutlined /> : undefined}
            sx={{
              backgroundColor: currentLabel?.color,
              textTransform: 'capitalize !important',
            }}
          >
            {currentLabel.label.toLowerCase()}
          </Button>
        </Box>
      )}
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
                selected={option.value === value}
                onClick={() => handleSelect(option.value)}
                sx={{
                  '&.Mui-selected': {
                    backgroundColor: '#fff0f0',
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <DotIcon fontSize="small" sx={{ color: option.color }} />
                </ListItemIcon>
                <ListItemText primary={option.label} />
                {option.value === value && <CheckIcon fontSize="small" />}
              </ListItemButton>
            ))}
          </List>
        ))}
      </Popover>
    </>
  );
};

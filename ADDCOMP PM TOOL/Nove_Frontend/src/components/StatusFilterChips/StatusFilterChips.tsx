 import React, { useState } from 'react';
import { 
  Chip, 
  Menu, 
  MenuItem, 
  Stack, 
  Checkbox, 
  ListItemText,
  FormControl,
  InputLabel
} from '@mui/material';
import { ISelectOption } from 'src/constants/types';

interface StatusFilterChipsProps {
  allStatuses: ISelectOption[];
  selectedStatuses: string[];
  onChange: (selectedValues: string[]) => void;
  primaryStatuses?: string[];
  label?: string;
  fullWidth?: boolean;
  sx?: any;
}

export const StatusFilterChips: React.FC<StatusFilterChipsProps> = ({
  allStatuses,
  selectedStatuses,
  onChange,
  primaryStatuses = ['TODO', 'PROGRESS'],
  label = 'Status',
  fullWidth = false,
  sx = {},
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const visibleStatuses = allStatuses.filter((status) =>
    primaryStatuses.includes(status.value)
  );

  const hiddenStatuses = allStatuses.filter(
    (status) =>
      !primaryStatuses.includes(status.value) &&
      status.value !== '-1' &&
      status.value !== 'ALL_EXCEPT_COMPLETED'
  );

  const hiddenCount = hiddenStatuses.length;

  const handleChipClick = (statusValue: string) => {
    if (selectedStatuses.includes(statusValue)) {
      onChange(selectedStatuses.filter((s) => s !== statusValue));
    } else {
      onChange([...selectedStatuses, statusValue]);
    }
  };

  const handleMoreClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleHiddenStatusClick = (statusValue: string) => {
    if (selectedStatuses.includes(statusValue)) {
      onChange(selectedStatuses.filter((s) => s !== statusValue));
    } else {
      onChange([...selectedStatuses, statusValue]);
    }
  };

  const getChipColor = (statusValue: string) => {
    switch (statusValue) {
      case 'TODO':
        return {
          bgcolor: selectedStatuses.includes(statusValue) ? '#F3F4F6' : '#F9FAFB',
          color: selectedStatuses.includes(statusValue) ? '#374151' : '#6B7280',
          border: selectedStatuses.includes(statusValue) ? '1px solid #9CA3AF' : '1px solid #E5E7EB',
        };
      case 'PROGRESS':
        return {
          bgcolor: selectedStatuses.includes(statusValue) ? '#FEF3C7' : '#FFFBEB',
          color: selectedStatuses.includes(statusValue) ? '#92400E' : '#D97706',
          border: selectedStatuses.includes(statusValue) ? '1px solid #F59E0B' : '1px solid #FCD34D',
        };
      default:
        return {
          bgcolor: '#F3F4F6',
          color: '#6B7280',
          border: '1px solid #E5E7EB',
        };
    }
  };

  const selectedHiddenCount = hiddenStatuses.filter((status) =>
    selectedStatuses.includes(status.value)
  ).length;

  const hasSelection = selectedStatuses.length > 0;

  return (
    <FormControl fullWidth={fullWidth} sx={sx}>
      <InputLabel 
        shrink 
        sx={{ 
          position: 'relative',
          transform: 'none',
          fontSize: '0.875rem',
          color: 'text.primary',
          fontWeight: 500,
          mb: 0.5,
        }}
      >
        {label}
      </InputLabel>
      <Stack 
        direction="row" 
        spacing={0.5} 
        alignItems="center"
        sx={{
          mt: 3,
          minHeight: '40px',
          flexWrap: 'nowrap',
          overflowX: 'auto',
          width: '100%',
          '&::-webkit-scrollbar': {
            height: '4px',
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(0,0,0,0.2)',
            borderRadius: '4px',
          },
        }}
      >
        {!hasSelection && (
          <Chip
            label="Select Status"
            sx={{
              bgcolor: '#F9FAFB',
              color: '#9CA3AF',
              border: '1px solid #E5E7EB',
              fontWeight: 400,
              fontSize: '0.75rem',
              height: '24px',
              borderRadius: '6px',
              cursor: 'default',
              px: 0.5,
              '& .MuiChip-label': {
                px: 0.5,
                py: 0,
              },
            }}
          />
        )}
        {visibleStatuses.map((status) => {
          const colors = getChipColor(status.value);
          return (
            <Chip
              key={status.value}
              label={status.label}
              onClick={() => handleChipClick(status.value)}
              sx={{
                ...colors,
                fontWeight: selectedStatuses.includes(status.value) ? 600 : 500,
                fontSize: '0.75rem',
                height: '24px',
                borderRadius: '6px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                px: 0.5,
                '& .MuiChip-label': {
                  px: 0.5,
                  py: 0,
                },
                '&:hover': {
                  opacity: 0.85,
                },
              }}
            />
          );
        })}

        {hiddenCount > 0 && (
          <>
            <Chip
              label={`+${hiddenCount}`}
              onClick={handleMoreClick}
              sx={{
                bgcolor: selectedHiddenCount > 0 ? '#E0E7FF' : '#F3F4F6',
                color: selectedHiddenCount > 0 ? '#4F46E5' : '#6B7280',
                border: selectedHiddenCount > 0 ? '1px solid #818CF8' : '1px solid #E5E7EB',
                fontWeight: selectedHiddenCount > 0 ? 600 : 500,
                fontSize: '0.75rem',
                height: '24px',
                borderRadius: '6px',
                cursor: 'pointer',
                minWidth: '36px',
                px: 0.5,
                transition: 'all 0.15s ease',
                '& .MuiChip-label': {
                  px: 0.5,
                  py: 0,
                },
                '&:hover': {
                  opacity: 0.85,
                },
              }}
            />

            <Menu
              anchorEl={anchorEl}
              open={open}
              onClose={handleClose}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'left',
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'left',
              }}
              PaperProps={{
                sx: {
                  mt: 1,
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                  minWidth: '180px',
                },
              }}
            >
              {hiddenStatuses.map((status) => (
                <MenuItem
                  key={status.value}
                  onClick={() => handleHiddenStatusClick(status.value)}
                  sx={{
                    py: 0.5,
                    px: 1.5,
                    '&:hover': {
                      bgcolor: '#F3F4F6',
                    },
                  }}
                >
                  <Checkbox
                    checked={selectedStatuses.includes(status.value)}
                    size="small"
                    sx={{ py: 0, px: 0, mr: 1 }}
                  />
                  <ListItemText
                    primary={status.label}
                    primaryTypographyProps={{
                      fontSize: '0.875rem',
                      fontWeight: selectedStatuses.includes(status.value) ? 600 : 400,
                    }}
                  />
                </MenuItem>
              ))}
            </Menu>
          </>
        )}
      </Stack>
    </FormControl>
  );
};

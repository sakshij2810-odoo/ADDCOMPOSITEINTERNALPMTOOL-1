import React, { useState, useMemo } from 'react';
import {
  Box,
  Typography,
  Popover,
  InputBase,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  CircularProgress,
} from '@mui/material';
import { FiberManualRecord as DotIcon, Check as CheckIcon } from '@mui/icons-material';
import { openProjectService } from 'src/services/openProjectService';

type ProjectStatusValue = 'active' | 'archived' | 'on_hold';

interface ProjectStatusOption {
  value: ProjectStatusValue;
  label: string;
  color: string;
  bgColor: string;
}

const PROJECT_STATUS_OPTIONS: ProjectStatusOption[] = [
  { value: 'active', label: 'Active', color: '#4caf50', bgColor: '#e8f5e9' },
  { value: 'on_hold', label: 'On Hold', color: '#ff9800', bgColor: '#fff3e0' },
  { value: 'archived', label: 'Archived', color: '#9e9e9e', bgColor: '#f5f5f5' },
];

interface ProjectStatusPopoverProps {
  status: string;
  projectUuid: string;
  size?: 'small' | 'medium' | 'large';
  onChange?: (status: string) => void;
  onSuccess?: () => void;
  disabled?: boolean;
}

export const ProjectStatusPopover: React.FC<ProjectStatusPopoverProps> = ({
  status,
  projectUuid,
  size = 'medium',
  onChange,
  onSuccess,
  disabled = false,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [search, setSearch] = useState('');
  const [updating, setUpdating] = useState(false);

  const currentStatus = PROJECT_STATUS_OPTIONS.find((s) => s.value === status) || {
    value: status,
    label: status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' '),
    color: '#9e9e9e',
    bgColor: '#f5f5f5',
  };

  const sizeStyles = useMemo(() => ({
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
  }), [])[size];

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (disabled) return;
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
    setSearch('');
  };

  const handleSelect = async (selectedStatus: ProjectStatusOption) => {
    if (selectedStatus.value === status || updating) return;

    setUpdating(true);
    try {
      const response = await openProjectService.updateProject(projectUuid, {
        status: selectedStatus.value,
      });

      if (response.success) {
        onChange?.(selectedStatus.value);
        onSuccess?.();
        handleClose();
      }
    } catch (error) {
      console.error('Failed to update project status:', error);
    } finally {
      setUpdating(false);
    }
  };

  const filteredOptions = PROJECT_STATUS_OPTIONS.filter((option) =>
    option.label.toLowerCase().includes(search.toLowerCase())
  );

  const open = Boolean(anchorEl);

  return (
    <>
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
          backgroundColor: currentStatus.bgColor,
          color: '#1a1a1a',
          cursor: disabled ? 'default' : 'pointer',
          opacity: disabled ? 0.6 : 1,
          '&:hover': disabled ? {} : { opacity: 0.9 },
        }}
      >
        <Box
          sx={{
            width: sizeStyles.dotWidth,
            height: sizeStyles.dotHeight,
            borderRadius: '4px',
            backgroundColor: currentStatus.color,
            mr: sizeStyles.dotMarginRight,
          }}
        />
        <Typography sx={{ fontWeight: 550, fontSize: sizeStyles.fontSize }}>
          {currentStatus.label}
        </Typography>
        {updating && (
          <CircularProgress size={12} sx={{ ml: 1 }} />
        )}
      </Box>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        PaperProps={{
          sx: {
            mt: 1.5,
            minWidth: 180,
            maxHeight: 250,
            overflow: 'auto',
            borderRadius: 2,
          },
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Box sx={{ px: 2, pt: 1 }}>
          <InputBase
            placeholder="Search status..."
            fullWidth
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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

        <List dense>
          {filteredOptions.map((option) => (
            <ListItemButton
              key={option.value}
              selected={option.value === status}
              onClick={() => handleSelect(option)}
              disabled={updating}
              sx={{
                '&.Mui-selected': { backgroundColor: option.bgColor },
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
      </Popover>
    </>
  );
};

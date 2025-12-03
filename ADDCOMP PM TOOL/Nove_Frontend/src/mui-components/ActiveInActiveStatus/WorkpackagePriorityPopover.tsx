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

interface PriorityOption {
  id: number;
  name: string;
  color?: string;
  position?: number;
}

interface WorkpackagePriorityPopoverProps {
  priorityId: number | undefined;
  priorityName: string;
  priorityColor?: string;
  wpIdentifier: string | number;
  size?: 'small' | 'medium' | 'large';
  onChange?: (priorityId: number, priorityName: string) => void;
  onSuccess?: () => void;
  disabled?: boolean;
}

const PRIORITY_COLORS: Record<string, string> = {
  'Immediate': '#d32f2f',
  'Urgent': '#f44336',
  'High': '#ff5722',
  'Normal': '#2196f3',
  'Low': '#4caf50',
};

const PRIORITY_BG_COLORS: Record<string, string> = {
  'Immediate': '#ffebee',
  'Urgent': '#ffebee',
  'High': '#fff3e0',
  'Normal': '#e3f2fd',
  'Low': '#e8f5e9',
};

let cachedPriorities: PriorityOption[] | null = null;

export const WorkpackagePriorityPopover: React.FC<WorkpackagePriorityPopoverProps> = ({
  priorityId,
  priorityName,
  priorityColor,
  wpIdentifier,
  size = 'medium',
  onChange,
  onSuccess,
  disabled = false,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [search, setSearch] = useState('');
  const [priorities, setPriorities] = useState<PriorityOption[]>(cachedPriorities || []);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);

  const color = priorityColor || PRIORITY_COLORS[priorityName] || '#2196f3';
  const bgColor = PRIORITY_BG_COLORS[priorityName] || '#e3f2fd';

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

  const fetchPriorities = async () => {
    if (cachedPriorities) {
      setPriorities(cachedPriorities);
      return;
    }
    setLoading(true);
    try {
      const response = await openProjectService.getPriorities();
      if (response.success) {
        const sortedPriorities = (response.data || []).sort(
          (a: PriorityOption, b: PriorityOption) => (a.position || 0) - (b.position || 0)
        );
        cachedPriorities = sortedPriorities;
        setPriorities(sortedPriorities);
      }
    } catch (error) {
      console.error('Failed to fetch priorities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (disabled) return;
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    fetchPriorities();
  };

  const handleClose = () => {
    setAnchorEl(null);
    setSearch('');
  };

  const handleSelect = async (selectedPriority: PriorityOption) => {
    if (selectedPriority.id === priorityId || updating) return;

    setUpdating(true);
    try {
      const response = await openProjectService.updateWorkPackage(wpIdentifier.toString(), {
        priority_id: selectedPriority.id,
      });

      if (response.success) {
        onChange?.(selectedPriority.id, selectedPriority.name);
        onSuccess?.();
        handleClose();
      }
    } catch (error) {
      console.error('Failed to update work package priority:', error);
    } finally {
      setUpdating(false);
    }
  };

  const filteredPriorities = priorities.filter((priority) =>
    priority.name.toLowerCase().includes(search.toLowerCase())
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
          backgroundColor: bgColor,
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
            backgroundColor: color,
            mr: sizeStyles.dotMarginRight,
          }}
        />
        <Typography sx={{ fontWeight: 550, fontSize: sizeStyles.fontSize }}>
          {priorityName || 'Unknown'}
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
            minWidth: 200,
            maxHeight: 300,
            overflow: 'auto',
            borderRadius: 2,
          },
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Box sx={{ px: 2, pt: 1 }}>
          <InputBase
            placeholder="Search priority..."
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

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <List dense>
            {filteredPriorities.map((priority) => (
              <ListItemButton
                key={priority.id}
                selected={priority.id === priorityId}
                onClick={() => handleSelect(priority)}
                disabled={updating}
                sx={{
                  '&.Mui-selected': { backgroundColor: '#e3f2fd' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <DotIcon
                    fontSize="small"
                    sx={{ color: priority.color || PRIORITY_COLORS[priority.name] || '#2196f3' }}
                  />
                </ListItemIcon>
                <ListItemText primary={priority.name} />
                {priority.id === priorityId && <CheckIcon fontSize="small" />}
              </ListItemButton>
            ))}
          </List>
        )}
      </Popover>
    </>
  );
};

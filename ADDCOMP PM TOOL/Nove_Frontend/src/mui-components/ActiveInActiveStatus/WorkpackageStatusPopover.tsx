import React, { useState, useEffect, useMemo } from 'react';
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
  CircularProgress,
} from '@mui/material';
import { FiberManualRecord as DotIcon, Check as CheckIcon } from '@mui/icons-material';
import { openProjectService } from 'src/services/openProjectService';

interface StatusOption {
  id: number;
  name: string;
  color?: string;
  is_closed?: boolean;
  position?: number;
}

interface WorkpackageStatusPopoverProps {
  statusId: number | undefined;
  statusName: string;
  wpIdentifier: string | number;
  size?: 'small' | 'medium' | 'large';
  onChange?: (statusId: number, statusName: string) => void;
  onSuccess?: () => void;
  disabled?: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  'New': '#2196f3',
  'In Progress': '#ff9800',
  'On Hold': '#9c27b0',
  'In Review': '#00bcd4',
  'Testing': '#3f51b5',
  'Resolved': '#4caf50',
  'Closed': '#9e9e9e',
  'Rejected': '#f44336',
  'Reopened': '#ff5722',
};

const STATUS_BG_COLORS: Record<string, string> = {
  'New': '#e3f2fd',
  'In Progress': '#fff3e0',
  'On Hold': '#f3e5f5',
  'In Review': '#e0f7fa',
  'Testing': '#e8eaf6',
  'Resolved': '#e8f5e9',
  'Closed': '#fafafa',
  'Rejected': '#ffebee',
  'Reopened': '#fbe9e7',
};

export const WorkpackageStatusPopover: React.FC<WorkpackageStatusPopoverProps> = ({
  statusId,
  statusName,
  wpIdentifier,
  size = 'medium',
  onChange,
  onSuccess,
  disabled = false,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [search, setSearch] = useState('');
  const [statuses, setStatuses] = useState<StatusOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [statusesFetched, setStatusesFetched] = useState(false);

  const color = STATUS_COLORS[statusName] || '#9e9e9e';
  const bgColor = STATUS_BG_COLORS[statusName] || '#f5f5f5';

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

  const fetchStatuses = async () => {
    if (statusesFetched) return;
    setLoading(true);
    try {
      const response = await openProjectService.getStatuses();
      if (response.success) {
        const sortedStatuses = (response.data || []).sort(
          (a: StatusOption, b: StatusOption) => (a.position || 0) - (b.position || 0)
        );
        setStatuses(sortedStatuses);
        setStatusesFetched(true);
      }
    } catch (error) {
      console.error('Failed to fetch statuses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (disabled) return;
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    fetchStatuses();
  };

  const handleClose = () => {
    setAnchorEl(null);
    setSearch('');
  };

  const handleSelect = async (selectedStatus: StatusOption) => {
    if (selectedStatus.id === statusId || updating) return;

    setUpdating(true);
    try {
      const response = await openProjectService.updateWorkPackage(wpIdentifier.toString(), {
        status_id: selectedStatus.id,
      });

      if (response.success) {
        onChange?.(selectedStatus.id, selectedStatus.name);
        onSuccess?.();
        handleClose();
      }
    } catch (error) {
      console.error('Failed to update work package status:', error);
    } finally {
      setUpdating(false);
    }
  };

  const filteredStatuses = statuses.filter((status) =>
    status.name.toLowerCase().includes(search.toLowerCase())
  );

  const openStatuses = filteredStatuses.filter((s) => !s.is_closed);
  const closedStatuses = filteredStatuses.filter((s) => s.is_closed);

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
          {statusName || 'Unknown'}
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
            minWidth: 220,
            maxHeight: 350,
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

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <>
            {openStatuses.length > 0 && (
              <List
                subheader={
                  <ListSubheader sx={{ fontSize: 12, lineHeight: 1.5, bgcolor: 'inherit' }}>
                    Open
                  </ListSubheader>
                }
                dense
              >
                {openStatuses.map((status) => (
                  <ListItemButton
                    key={status.id}
                    selected={status.id === statusId}
                    onClick={() => handleSelect(status)}
                    disabled={updating}
                    sx={{
                      '&.Mui-selected': { backgroundColor: '#e3f2fd' },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 28 }}>
                      <DotIcon fontSize="small" sx={{ color: STATUS_COLORS[status.name] || '#2196f3' }} />
                    </ListItemIcon>
                    <ListItemText primary={status.name} />
                    {status.id === statusId && <CheckIcon fontSize="small" />}
                  </ListItemButton>
                ))}
              </List>
            )}

            {closedStatuses.length > 0 && (
              <List
                subheader={
                  <ListSubheader sx={{ fontSize: 12, lineHeight: 1.5, bgcolor: 'inherit' }}>
                    Closed
                  </ListSubheader>
                }
                dense
              >
                {closedStatuses.map((status) => (
                  <ListItemButton
                    key={status.id}
                    selected={status.id === statusId}
                    onClick={() => handleSelect(status)}
                    disabled={updating}
                    sx={{
                      '&.Mui-selected': { backgroundColor: '#e8f5e9' },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 28 }}>
                      <DotIcon fontSize="small" sx={{ color: STATUS_COLORS[status.name] || '#4caf50' }} />
                    </ListItemIcon>
                    <ListItemText primary={status.name} />
                    {status.id === statusId && <CheckIcon fontSize="small" />}
                  </ListItemButton>
                ))}
              </List>
            )}
          </>
        )}
      </Popover>
    </>
  );
};

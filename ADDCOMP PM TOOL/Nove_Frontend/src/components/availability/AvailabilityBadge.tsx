import React from 'react';
import { Box, Tooltip, CircularProgress } from '@mui/material';
import { Circle as CircleIcon } from '@mui/icons-material';

export type AvailabilityStatus = 'available' | 'busy' | 'leave' | 'holiday' | 'weekend' | 'unknown' | 'loading';

interface AvailabilityBadgeProps {
  status: AvailabilityStatus;
  reason?: string;
  size?: 'small' | 'medium' | 'large';
  showTooltip?: boolean;
}

const statusConfig: Record<AvailabilityStatus, { color: string; label: string }> = {
  available: { color: '#4caf50', label: 'Available' },
  busy: { color: '#ff9800', label: 'Busy' },
  leave: { color: '#f44336', label: 'On Leave' },
  holiday: { color: '#9c27b0', label: 'Holiday' },
  weekend: { color: '#607d8b', label: 'Weekend' },
  unknown: { color: '#9e9e9e', label: 'Unknown' },
  loading: { color: '#2196f3', label: 'Checking...' },
};

const sizeMap = {
  small: 8,
  medium: 10,
  large: 12,
};

export const AvailabilityBadge: React.FC<AvailabilityBadgeProps> = ({
  status,
  reason,
  size = 'medium',
  showTooltip = true,
}) => {
  const config = statusConfig[status] || statusConfig.unknown;
  const iconSize = sizeMap[size];

  const badge = (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: iconSize + 4,
        height: iconSize + 4,
      }}
    >
      {status === 'loading' ? (
        <CircularProgress size={iconSize} thickness={4} sx={{ color: config.color }} />
      ) : (
        <CircleIcon
          sx={{
            fontSize: iconSize,
            color: config.color,
            filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.15))',
          }}
        />
      )}
    </Box>
  );

  if (!showTooltip) {
    return badge;
  }

  const tooltipText = reason ? `${config.label}: ${reason}` : config.label;

  return (
    <Tooltip title={tooltipText} arrow placement="top">
      {badge}
    </Tooltip>
  );
};

export default AvailabilityBadge;

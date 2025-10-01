import React from 'react';
import { Popover, MenuItem, MenuList, Typography, Divider } from '@mui/material';
import { DailyTaskStatus } from 'src/redux/child-reducers/tasks';

interface ITaskStatusPopoverProps {
  anchorEl: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  currentStatus: DailyTaskStatus;
  onStatusChange: (status: DailyTaskStatus) => void;
}

export const TaskStatusPopover: React.FC<ITaskStatusPopoverProps> = ({
  anchorEl,
  open,
  onClose,
  currentStatus,
  onStatusChange,
}) => {
  const handleStatusClick = (status: DailyTaskStatus) => {
    onStatusChange(status);
    onClose();
  };

  const statusOptions = [
    { value: DailyTaskStatus.PENDING, label: 'Pending' },
    { value: DailyTaskStatus.IN_PROGRESS, label: 'In Progress' },
    { value: DailyTaskStatus.COMPLETED, label: 'Completed' },
    { value: DailyTaskStatus.CANCELLED, label: 'Cancelled' },
  ];

  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'left',
      }}
    >
      <MenuList>
        <Typography variant="subtitle2" sx={{ px: 2, py: 1 }}>
          Change Status
        </Typography>
        <Divider />
        {statusOptions.map((option) => (
          <MenuItem
            key={option.value}
            onClick={() => handleStatusClick(option.value)}
            selected={option.value === currentStatus}
          >
            {option.label}
          </MenuItem>
        ))}
      </MenuList>
    </Popover>
  );
};

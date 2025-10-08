import {
  Box,
  ClickAwayListener,
  List,
  ListItem,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Popover,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import React, { useRef, useState } from 'react';
import { Flag } from '@mui/icons-material';

interface IPriorityPopover {
  value: string | null;
  onChange: (value: string) => void;
  iconMode?: boolean; // NEW PROP
  position?: 'end' | 'start' | 'center';
}

const levels = [
  { label: 'High', value: 'HIGH', color: '#f44336' }, // Red
  { label: 'Medium', value: 'MEDIUM', color: '#ff9800' }, // Orange
  { label: 'Low', value: 'LOW', color: '#4caf50' }, // Green
];

export const PriorityPopover: React.FC<IPriorityPopover> = ({
  value,
  onChange,
  iconMode = false, // NEW
  position = 'end',
}) => {
  const theme = useTheme();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handlePriority = (value: string) => {
    onChange(value);
    setAnchorEl(null);
  };

  const finalvalue = React.useMemo(() => {
    const item = levels.find((x) => x.value === value);
    return item;
  }, [value]);

  return (
    <>
      {iconMode ? (
        <Stack
          onClick={handleClick}
          width={'max-content'}
          direction={'row'}
          alignItems={'center'}
          justifyContent={'flex-end'}
          sx={{
            cursor: 'pointer',
            px: 1,
            py: 0.5,
            gap: 0.5,
            backgroundColor: theme.palette.grey[100],
            borderRadius: '5px',
            border: theme.palette.grey[900],
          }}
        >
          {finalvalue && (
            <Box
              height={'12px'}
              width={'12px'}
              borderRadius={'100%'}
              sx={{
                backgroundColor: finalvalue.color,
              }}
            ></Box>
          )}
          <Typography fontSize={'0.95rem'} fontWeight={500} textTransform={'capitalize'}>
            {finalvalue ? finalvalue.value : 'Empty'}
          </Typography>
        </Stack>
      ) : (
        <Stack
          width={'100%'}
          sx={{
            backgroundColor: !value ? theme.palette.grey[200] : 'none',
            borderRadius: '5px',
            p: 0.6,
            cursor: 'pointer',
          }}
          direction={'row'}
          justifyContent={!finalvalue ? 'space-between' : position}
          spacing={1}
          onClick={handleClick}
          alignItems={'center'}
        >
          {finalvalue && <Flag fontSize="small" htmlColor={finalvalue.color} />}

          <Typography fontSize={'0.95rem'} fontWeight={500} textTransform={'capitalize'}>
            {finalvalue ? finalvalue.value : 'EMPTY'}
          </Typography>
        </Stack>
      )}

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: {
            mt: 1.5,
            width: 200,
            maxHeight: 400,
            borderRadius: 2,
            boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.08)',
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
          },
        }}
      >
        <List sx={{ py: 0, maxHeight: 280, overflow: 'auto' }}>
          {levels.map((item, index) => (
            <ListItem key={item.value} disablePadding>
              <ListItemButton
                onClick={() => handlePriority(item.value)}
                sx={{
                  px: 2,
                  py: 1,
                  mx: 1,
                  borderRadius: 1,
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <>
                  <Box
                    height={'12px'}
                    width={'12px'}
                    mr={1}
                    borderRadius={'100%'}
                    sx={{
                      backgroundColor: item.color,
                    }}
                  ></Box>
                </>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontSize: 14, fontWeight: 500 }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Popover>
    </>
  );
};

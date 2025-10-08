import { Box, ClickAwayListener, Stack, Typography, useTheme } from '@mui/material';
import React, { useRef } from 'react';
import { formatDate } from '../../helpers';

import { Moment } from 'moment';
import { useClickOutside } from '../../hooks/useClickoutside';
import { CustomDatePicker } from 'src/mui-components/formsComponents/CustomDatePicker';

interface IEditableDatePicker {
  value: string | null;
  disabled?: boolean;
  onChange: (value: any, timeWithSeconds: any, momentObject: Moment | null) => void;
}

export const EditableDatePicker: React.FC<IEditableDatePicker> = ({
  value,
  onChange,
  disabled,
}) => {
  const theme = useTheme();
  const [open, setOpen] = React.useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useClickOutside(containerRef, () => setOpen(false));

  return (
    <>
      <Box width={'100%'} ref={containerRef}>
        {!open ? (
          <Stack
            width={'100%'}
            sx={{
              backgroundColor: !value ? theme.palette.grey[200] : 'none',
              borderRadius: '5px',
              p: 0.8,
            }}
            direction={'row'}
            justifyContent={!value ? 'space-between' : 'end'}
            spacing={2}
            onClick={() => !disabled && setOpen(true)}
          >
            <Typography fontSize={'0.95rem'} fontWeight={500}>
              {value ? formatDate(value) : 'EMPTY'}
            </Typography>
            {/* {value &&<Edit/>

        } */}
          </Stack>
        ) : (
          <>
            <Stack
              onClick={(e: any) => e.stopPropagation()}
              onMouseDown={(e: any) => e.stopPropagation()}
            >
              <CustomDatePicker value={value || ''} onChange={onChange} disabled={disabled} />
            </Stack>
          </>
        )}
      </Box>
    </>
  );
};

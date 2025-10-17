import type { BoxProps } from '@mui/material/Box';
import type { CardProps } from '@mui/material/Card';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { fShortenNumber } from 'src/utils/format-number';

import { Scrollbar } from 'src/components/scrollbar';
import { Iconify } from 'src/components/iconify';

type Props = CardProps & {
  title?: string;
  subheader?: string;
  list: {
    department_id: number;
    department_name: string;
    user_count: number;
  }[];
};

export function AppDepartmentsList({ title, subheader, list, ...other }: Props) {
  return (
    <Card {...other}>
      <CardHeader title={title} subheader={subheader} />

      <Scrollbar sx={{ minHeight: 254 }}>
        <Box
          sx={{
            p: 3,
            gap: 2,
            minWidth: 360,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {list.map((item) => (
            <DepartmentItem key={item.department_id} item={item} />
          ))}
        </Box>
      </Scrollbar>
    </Card>
  );
}

type DepartmentItemProps = BoxProps & {
  item: Props['list'][number];
};

function DepartmentItem({ item, sx, ...other }: DepartmentItemProps) {
  return (
    <Box 
      sx={{ 
        gap: 2, 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'space-between',
        ...sx 
      }} 
      {...other}
    >
      <Box
        sx={{
          gap: 1.5,
          display: 'flex',
          alignItems: 'center',
          flex: 1,
        }}
      >
        <Iconify 
          icon="solar:users-group-rounded-bold" 
          width={24} 
          sx={{ color: 'primary.main' }} 
        />
        <Typography component="span" variant="subtitle2" noWrap>
          {item.department_name}
        </Typography>
      </Box>
      
      <Box
        sx={{
          gap: 0.5,
          display: 'flex',
          alignItems: 'center',
          typography: 'body2',
          color: 'text.secondary',
        }}
      >
        <Iconify icon="solar:user-bold" width={16} />
        {fShortenNumber(item.user_count)} {item.user_count === 1 ? 'user' : 'users'}
      </Box>
    </Box>
  );
}

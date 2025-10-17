import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import Avatar from '@mui/material/Avatar';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import { Iconify } from 'src/components/iconify';
import type { DashboardUser } from './services/dashboard-data.service';

type Props = {
  title?: string;
  subheader?: string;
  list: DashboardUser[];
};

function getInitials(firstName?: string, lastName?: string, fullName?: string): string {
  if (firstName && lastName) {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  }
  
  if (fullName) {
    const parts = fullName.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
    }
    return fullName.charAt(0).toUpperCase();
  }
  
  return '?';
}

function stringToColor(string: string): string {
  let hash = 0;
  let i;

  for (i = 0; i < string.length; i += 1) {
    hash = string.charCodeAt(i) + ((hash << 5) - hash);
  }

  let color = '#';

  for (i = 0; i < 3; i += 1) {
    const value = (hash >> (i * 8)) & 0xff;
    color += `00${value.toString(16)}`.slice(-2);
  }

  return color;
}

export default function AppUsersList({ title, subheader, list }: Props) {
  return (
    <Card>
      <CardHeader title={title} subheader={subheader} />

      <Box
        sx={{
          maxHeight: 400,
          overflowY: 'auto',
          '&::-webkit-scrollbar': {
            width: 8,
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(0, 0, 0, 0.2)',
            borderRadius: 4,
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: 'rgba(0, 0, 0, 0.05)',
          },
        }}
      >
        <List disablePadding sx={{ px: 3, py: 1 }}>
          {list.map((user, index) => (
            <ListItem
              key={user.user_uuid}
              disableGutters
              sx={{
                py: 1.5,
                ...(index !== list.length - 1 && {
                  borderBottom: (theme) => `dashed 1px ${theme.palette.divider}`,
                }),
              }}
            >
              <ListItemAvatar>
                {user.photo ? (
                  <Avatar
                    src={user.photo}
                    alt={user.full_name}
                    sx={{ width: 40, height: 40 }}
                  />
                ) : (
                  <Avatar
                    sx={{
                      width: 40,
                      height: 40,
                      bgcolor: stringToColor(user.full_name || user.email),
                      fontSize: '0.875rem',
                      fontWeight: 600,
                    }}
                  >
                    {getInitials(user.first_name, user.last_name, user.full_name)}
                  </Avatar>
                )}
              </ListItemAvatar>

              <ListItemText
                primary={user.full_name || user.email}
                secondary={user.job_title || user.department || user.role_value}
                primaryTypographyProps={{
                  typography: 'subtitle2',
                  mb: 0.25,
                }}
                secondaryTypographyProps={{
                  typography: 'caption',
                  color: 'text.disabled',
                }}
              />

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Iconify
                  icon="solar:cup-star-bold"
                  width={20}
                  sx={{
                    color: 'warning.main',
                  }}
                />
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {index + 1}
                </Typography>
              </Box>
            </ListItem>
          ))}
        </List>
      </Box>
    </Card>
  );
}

import type { Theme, SxProps, Breakpoint } from '@mui/material/styles';

import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';
import { IconButton, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Typography, Avatar, Divider } from '@mui/material';
import { Icon } from '@iconify/react';
import { useNavigate, useLocation } from 'react-router-dom';

import { varAlpha } from 'src/theme/styles';
import { Logo } from 'src/components/logo';
import { Main } from 'src/layouts/dashboard/main';
import { LayoutSection } from 'src/layouts/core/layout-section';
import { useBoolean } from 'src/hooks/use-boolean';
import clientPortalService from 'src/services/clientPortalService';

const NAV_WIDTH = 280;

type ClientPortalLayoutProps = {
  sx?: SxProps<Theme>;
  children: React.ReactNode;
};

const navItems = [
  { title: 'Dashboard', path: '/client-portal/dashboard', icon: 'solar:home-2-bold-duotone' },
  { title: 'Gantt View', path: '/client-portal/gantt', icon: 'solar:diagram-up-bold-duotone' },
];

export function ClientPortalLayout({ sx, children }: ClientPortalLayoutProps) {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const mobileNavOpen = useBoolean();
  
  const client = clientPortalService.getClientInfo();
  const layoutQuery: Breakpoint = 'lg';

  const handleLogout = () => {
    clientPortalService.logout();
    navigate('/portal');
  };

  const renderNavContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ pl: 3.5, pt: 2.5, pb: 1 }}>
        <Logo width={180} height={75} />
      </Box>

      <Typography
        variant="overline"
        sx={{ px: 3, py: 1.5, color: 'text.secondary' }}
      >
        Client Portal
      </Typography>

      <List sx={{ px: 2, flex: 1 }}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path === '/client-portal/gantt' && location.pathname.startsWith('/client-portal/gantt'));
          
          return (
            <ListItemButton
              key={item.path}
              onClick={() => navigate(item.path)}
              sx={{
                mb: 0.5,
                borderRadius: 1,
                color: isActive ? 'primary.main' : 'text.secondary',
                bgcolor: isActive ? varAlpha(theme.vars.palette.primary.mainChannel, 0.08) : 'transparent',
                '&:hover': {
                  bgcolor: isActive 
                    ? varAlpha(theme.vars.palette.primary.mainChannel, 0.16) 
                    : varAlpha(theme.vars.palette.grey['500Channel'], 0.08),
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>
                <Icon icon={item.icon} width={24} />
              </ListItemIcon>
              <ListItemText 
                primary={item.title}
                primaryTypographyProps={{ fontWeight: isActive ? 600 : 400 }}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Divider />
      
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
          <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36 }}>
            {client?.company_name?.charAt(0) || 'C'}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2" noWrap>
              {client?.company_name || 'Client'}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {client?.email}
            </Typography>
          </Box>
        </Box>
        <ListItemButton
          onClick={handleLogout}
          sx={{ borderRadius: 1, color: 'error.main' }}
        >
          <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>
            <Icon icon="solar:logout-2-bold-duotone" width={24} />
          </ListItemIcon>
          <ListItemText primary="Logout" />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <LayoutSection
      headerSection={
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 2,
            py: 1.5,
            bgcolor: 'background.paper',
            borderBottom: `1px solid ${varAlpha(theme.vars.palette.grey['500Channel'], 0.12)}`,
            [theme.breakpoints.up(layoutQuery)]: {
              display: 'none',
            },
          }}
        >
          <IconButton onClick={mobileNavOpen.onTrue}>
            <Icon icon="solar:hamburger-menu-bold-duotone" width={24} />
          </IconButton>
          <Logo isSingle />
          <Box sx={{ width: 40 }} />
        </Box>
      }
      sidebarSection={
        <>
          <Box
            sx={{
              top: 0,
              left: 0,
              height: 1,
              display: 'none',
              position: 'fixed',
              flexDirection: 'column',
              bgcolor: 'var(--layout-nav-bg)',
              zIndex: 'var(--layout-nav-zIndex)',
              width: NAV_WIDTH,
              borderRight: `1px solid var(--layout-nav-border-color, ${varAlpha(theme.vars.palette.grey['500Channel'], 0.12)})`,
              [theme.breakpoints.up(layoutQuery)]: {
                display: 'flex',
              },
            }}
          >
            {renderNavContent}
          </Box>

          <Drawer
            open={mobileNavOpen.value}
            onClose={mobileNavOpen.onFalse}
            PaperProps={{
              sx: {
                width: NAV_WIDTH,
                bgcolor: 'var(--layout-nav-bg)',
              },
            }}
          >
            {renderNavContent}
          </Drawer>
        </>
      }
      sx={{
        minHeight: 1,
        display: 'flex',
        flexDirection: 'column',
        [`& .layout__main__hasSidebar`]: {
          [theme.breakpoints.up(layoutQuery)]: {
            pl: `${NAV_WIDTH}px`,
          },
        },
        ...sx,
      }}
    >
      <Main>{children}</Main>
    </LayoutSection>
  );
}

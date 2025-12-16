import React from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Toolbar,
  Divider
} from '@mui/material';
import {
  AccessTime as TimeIcon,
  FolderOpen as ProjectsIcon,
  Assignment as WorkPackagesIcon,
  Timeline as GanttIcon,
  Group as TeamIcon,
  ViewKanban as BoardsIcon,
  Event as MeetingsIcon,
  Article as NewsIcon,
  AttachMoney as CostsIcon,
  Newspaper as WikiIcon,
  Forum as ForumIcon
} from '@mui/icons-material';

const DRAWER_WIDTH = 260;

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'time-tracking', label: 'My Time Tracking', icon: <TimeIcon />, path: '/openproject/time-tracking' },
  { id: 'projects', label: 'Projects', icon: <ProjectsIcon />, path: '/openproject/projects' },
  { id: 'work-package-groups', label: 'Work Package Groups', icon: <WorkPackagesIcon />, path: '/openproject/work-package-groups' },
  { id: 'tasks', label: 'Tasks', icon: <WorkPackagesIcon />, path: '/openproject/work-packages' },
  { id: 'gantt', label: 'Gantt Charts', icon: <GanttIcon />, path: '/openproject/gantt' },
  { id: 'teams', label: 'Team Planner', icon: <TeamIcon />, path: '/openproject/teams' },
  { id: 'boards', label: 'Boards', icon: <BoardsIcon />, path: '/openproject/boards' },
  { id: 'meetings', label: 'Meetings', icon: <MeetingsIcon />, path: '/openproject/meetings' },
  { id: 'news', label: 'News', icon: <NewsIcon />, path: '/openproject/news' },
  { id: 'costs', label: 'Time & Costs', icon: <CostsIcon />, path: '/openproject/costs' },
];

export const OpenProjectLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => {
    return location.pathname.startsWith(path);
  };

  return (
    <Box sx={{ display: 'flex', height: '100%' }}>
      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            borderRight: '1px solid',
            borderColor: 'divider',
            position: 'relative',
          },
        }}
      >
        <Toolbar>
          <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
            OpenProject
          </Typography>
        </Toolbar>
        <Divider />
        <List sx={{ pt: 2 }}>
          {NAV_ITEMS.map((item) => (
            <ListItem key={item.id} disablePadding>
              <ListItemButton
                selected={isActive(item.path)}
                onClick={() => navigate(item.path)}
                sx={{
                  mx: 1,
                  mb: 0.5,
                  borderRadius: 1,
                  '&.Mui-selected': {
                    backgroundColor: 'primary.lighter',
                    color: 'primary.main',
                    '& .MuiListItemIcon-root': {
                      color: 'primary.main',
                    },
                    '&:hover': {
                      backgroundColor: 'primary.lighter',
                    },
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 40,
                    color: isActive(item.path) ? 'primary.main' : 'text.secondary',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText 
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: isActive(item.path) ? 600 : 400,
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          backgroundColor: 'background.default',
          overflow: 'auto',
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
};

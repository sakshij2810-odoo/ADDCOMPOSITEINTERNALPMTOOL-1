import React from 'react';
import { Box, IconButton, Tooltip, useTheme } from '@mui/material';
import {
  FormatListBulleted as ListIcon,
  AccountTree as TreeIcon,
  Timeline as GanttIcon,
  ViewKanban as KanbanIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { main_app_routes } from 'src/routes/paths';

export type ViewType = 'list' | 'gantt' | 'tree' | 'kanban';

interface ViewSwitcherProps {
  currentView: ViewType;
  projectUuid?: string;
  showLabels?: boolean;
}

const VIEW_CONFIG: Record<ViewType, { 
  icon: React.ReactNode; 
  label: string; 
  globalPath: string;
  projectPath?: (uuid: string) => string;
}> = {
  list: {
    icon: <ListIcon fontSize="small" />,
    label: 'List',
    globalPath: main_app_routes.app.openProjects.projects.AllProjects,
    projectPath: (uuid) => main_app_routes.app.openProjects.projectDetail.workPackages.replace(':uuid', uuid),
  },
  gantt: {
    icon: <GanttIcon fontSize="small" />,
    label: 'Gantt',
    globalPath: main_app_routes.app.openProjects.gantt.AllOpen,
    projectPath: (uuid) => main_app_routes.app.openProjects.projectDetail.gantt.replace(':uuid', uuid),
  },
  tree: {
    icon: <TreeIcon fontSize="small" />,
    label: 'Tree',
    globalPath: main_app_routes.app.openProjects.mainTable.AllOpen,
    projectPath: (uuid) => main_app_routes.app.openProjects.projectDetail.workPackages.replace(':uuid', uuid),
  },
  kanban: {
    icon: <KanbanIcon fontSize="small" />,
    label: 'Kanban',
    globalPath: main_app_routes.app.openProjects.board,
    projectPath: (uuid) => main_app_routes.app.openProjects.projectDetail.board.replace(':uuid', uuid),
  },
};

const VIEW_ORDER: ViewType[] = ['list', 'gantt', 'tree', 'kanban'];

export const ViewSwitcher: React.FC<ViewSwitcherProps> = ({
  currentView,
  projectUuid,
  showLabels = false,
}) => {
  const theme = useTheme();
  const navigate = useNavigate();

  const handleViewChange = (view: ViewType) => {
    if (view === currentView) return;
    
    const config = VIEW_CONFIG[view];
    const path = projectUuid && config.projectPath 
      ? config.projectPath(projectUuid) 
      : config.globalPath;
    
    navigate(path);
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        bgcolor: theme.palette.mode === 'dark' ? 'grey.800' : 'grey.100',
        borderRadius: 1,
        p: 0.5,
        gap: 0.5,
      }}
    >
      {VIEW_ORDER.map((view) => {
        const config = VIEW_CONFIG[view];
        const isActive = currentView === view;

        return (
          <Tooltip key={view} title={config.label} placement="top">
            <IconButton
              size="small"
              onClick={() => handleViewChange(view)}
              sx={{
                borderRadius: 1,
                bgcolor: isActive 
                  ? theme.palette.mode === 'dark' ? 'grey.700' : 'background.paper'
                  : 'transparent',
                color: isActive ? 'primary.main' : 'text.secondary',
                boxShadow: isActive ? theme.shadows[1] : 'none',
                '&:hover': {
                  bgcolor: isActive 
                    ? theme.palette.mode === 'dark' ? 'grey.700' : 'background.paper'
                    : theme.palette.mode === 'dark' ? 'grey.700' : 'grey.200',
                },
                px: showLabels ? 1.5 : 1,
                py: 0.75,
                minWidth: showLabels ? 'auto' : 36,
                gap: 0.5,
              }}
            >
              {config.icon}
              {showLabels && (
                <Box component="span" sx={{ fontSize: '0.75rem', fontWeight: 500 }}>
                  {config.label}
                </Box>
              )}
            </IconButton>
          </Tooltip>
        );
      })}
    </Box>
  );
};

export default ViewSwitcher;

import React, { useState } from 'react';
import { Container, Stack, Typography, Box, Alert, Card, CardContent } from '@mui/material';
import { Assignment as WorkPackagesIcon, Build as BuildIcon } from '@mui/icons-material';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { WorkPackagesTab } from '../projects/tabs/WorkPackagesTab';
import { ButtonWithWriteAccess } from 'src/security/components/ButtonWithWriteAccess';
import { MODULE_KEYS } from 'src/constants/enums';
import { Iconify } from 'src/components/iconify';
import { WorkPackageDialog } from '../projects/dialogs/WorkPackageDialog';

export type WorkPackageViewType = 
  | 'all' 
  | 'all_open' 
  | 'latest_activity' 
  | 'recently_created' 
  | 'overdue' 
  | 'created_by_me' 
  | 'assigned_to_me'
  | 'shared_with_users'
  | 'shared_with_me';

interface WorkPackagesViewProps {
  viewType?: WorkPackageViewType;
}

const VIEW_CONFIG: Record<WorkPackageViewType, { 
  title: string; 
  breadcrumb: string; 
  description: string;
  viewTypeFilter?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isImplemented?: boolean;
}> = {
  all: { 
    title: 'Work Packages', 
    breadcrumb: 'Work Packages',
    description: 'Tasks, bugs, features, and milestones across all projects',
    isImplemented: true
  },
  all_open: { 
    title: 'All Open', 
    breadcrumb: 'All Open',
    description: 'All open work packages across all projects',
    viewTypeFilter: 'all_open',
    isImplemented: true
  },
  latest_activity: { 
    title: 'Latest Activity', 
    breadcrumb: 'Latest Activity',
    description: 'Work packages with recent activity',
    sortBy: 'updated',
    sortOrder: 'desc',
    isImplemented: true
  },
  recently_created: { 
    title: 'Recently Created', 
    breadcrumb: 'Recently Created',
    description: 'Work packages created recently',
    sortBy: 'created',
    sortOrder: 'desc',
    isImplemented: true
  },
  overdue: { 
    title: 'Overdue', 
    breadcrumb: 'Overdue',
    description: 'Work packages that are past their due date',
    viewTypeFilter: 'overdue',
    isImplemented: true
  },
  created_by_me: { 
    title: 'Created by me', 
    breadcrumb: 'Created by me',
    description: 'Work packages that you have created',
    viewTypeFilter: 'created_by_me',
    isImplemented: true
  },
  assigned_to_me: { 
    title: 'Assigned to me', 
    breadcrumb: 'Assigned to me',
    description: 'Work packages assigned to you',
    viewTypeFilter: 'assigned_to_me',
    isImplemented: true
  },
  shared_with_users: { 
    title: 'Shared with users', 
    breadcrumb: 'Shared with users',
    description: 'Work packages shared with other users',
    isImplemented: false
  },
  shared_with_me: { 
    title: 'Shared with me', 
    breadcrumb: 'Shared with me',
    description: 'Work packages shared with you',
    isImplemented: false
  },
};

export const WorkPackagesView: React.FC<WorkPackagesViewProps> = ({ viewType = 'all' }) => {
  const config = VIEW_CONFIG[viewType];
  const isImplemented = config.isImplemented !== false;
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleCreateClick = () => {
    setCreateDialogOpen(true);
  };

  const handleDialogClose = (success?: boolean) => {
    setCreateDialogOpen(false);
    if (success) {
      setRefreshKey(prev => prev + 1);
    }
  };
  
  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack spacing={3}>
        <Box>
          <CustomBreadcrumbs
            heading=""
            links={[
              { name: 'Dashboard', href: '/' },
              { name: 'OpenProjects', href: '/openproject/projects' },
              { name: config.breadcrumb },
            ]}
            action={
              isImplemented ? (
                <ButtonWithWriteAccess
                  module={MODULE_KEYS.USERS}
                  onClick={handleCreateClick}
                  variant="contained"
                  startIcon={<Iconify icon="mingcute:add-line" />}
                >
                  Create New Workpackage
                </ButtonWithWriteAccess>
              ) : undefined
            }
          />

          <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
            <WorkPackagesIcon sx={{ fontSize: 40, color: 'primary.main' }} />
            <Box>
              <Typography variant="h4" gutterBottom sx={{ mb: 0 }}>
                {config.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {config.description}
              </Typography>
            </Box>
          </Stack>
        </Box>

        {isImplemented ? (
          <WorkPackagesTab 
            key={refreshKey}
            isGlobalView={true} 
            viewType={viewType}
            viewTypeFilter={config.viewTypeFilter}
            defaultSortBy={config.sortBy}
            defaultSortOrder={config.sortOrder}
          />
        ) : (
          <Card>
            <CardContent>
              <Stack 
                spacing={2} 
                alignItems="center" 
                justifyContent="center" 
                sx={{ py: 8 }}
              >
                <BuildIcon sx={{ fontSize: 64, color: 'text.secondary', opacity: 0.5 }} />
                <Typography variant="h5" color="text.secondary">
                  Coming Soon
                </Typography>
                <Typography variant="body2" color="text.secondary" textAlign="center" maxWidth={400}>
                  The work package sharing feature is currently under development. 
                  This view will be available in a future update.
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        )}
      </Stack>

      <WorkPackageDialog
        open={createDialogOpen}
        onClose={handleDialogClose}
        isGlobalView={true}
      />
    </Container>
  );
};

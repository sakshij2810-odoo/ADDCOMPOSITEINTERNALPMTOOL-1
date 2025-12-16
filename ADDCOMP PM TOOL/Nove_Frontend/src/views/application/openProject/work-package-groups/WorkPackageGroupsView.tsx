import React from 'react';
import {
  Container,
  Stack,
  Typography,
  Box,
} from '@mui/material';
import { FolderOpen as GroupIcon } from '@mui/icons-material';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { WorkPackageGroupsTab } from '../projects/tabs/WorkPackageGroupsTab';

export const WorkPackageGroupsView: React.FC = () => {
  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack spacing={3}>
        <Box>
          <CustomBreadcrumbs
            heading=""
            links={[
              { name: 'Dashboard', href: '/' },
              { name: 'OpenProjects', href: '/openproject/projects' },
              { name: 'Work Package Groups' },
            ]}
          />

          <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
            <GroupIcon sx={{ fontSize: 40, color: 'primary.main' }} />
            <Box>
              <Typography variant="h4" gutterBottom sx={{ mb: 0 }}>
                Work Package Groups
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Organize tasks into logical groups within projects
              </Typography>
            </Box>
          </Stack>
        </Box>

        <WorkPackageGroupsTab isGlobalView={true} />
      </Stack>
    </Container>
  );
};

export default WorkPackageGroupsView;

import React from 'react';
import { Container, Stack, Typography, Box } from '@mui/material';
import { Assignment as WorkPackagesIcon } from '@mui/icons-material';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { WorkPackagesTab } from '../projects/tabs/WorkPackagesTab';
import { ButtonWithWriteAccess } from 'src/security/components/ButtonWithWriteAccess';
import { MODULE_KEYS } from 'src/constants/enums';
import { Iconify } from 'src/components/iconify';

export const WorkPackagesView: React.FC = () => {
  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack spacing={3}>
        <Box>
          <CustomBreadcrumbs
            heading=""
            links={[
              { name: 'Dashboard', href: '/' },
              { name: 'OpenProjects', href: '/openproject/projects' },
              { name: 'Work Packages' },
            ]}
            action={
              <ButtonWithWriteAccess
                module={MODULE_KEYS.USERS}
                //  component={RouterLink}
                onClick={() => {}}
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
              >
                Create New Workpackage
              </ButtonWithWriteAccess>
            }
          />

          <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
            <WorkPackagesIcon sx={{ fontSize: 40, color: 'primary.main' }} />
            <Box>
              <Typography variant="h4" gutterBottom sx={{ mb: 0 }}>
                Work Packages
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Tasks, bugs, features, and milestones across all projects
              </Typography>
            </Box>
          </Stack>
        </Box>

        <WorkPackagesTab isGlobalView={true} />
      </Stack>
    </Container>
  );
};

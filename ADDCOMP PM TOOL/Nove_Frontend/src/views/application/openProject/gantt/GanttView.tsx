import React from 'react';
import {
  Container,
  Stack,
  Typography,
  Box,
} from '@mui/material';
import { Timeline as GanttIcon } from '@mui/icons-material';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { GanttTab } from '../projects/tabs/GanttTab';

export const GanttView: React.FC = () => {
  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack spacing={3}>
        <Box>
          <CustomBreadcrumbs
            heading=""
            links={[
              { name: 'Dashboard', href: '/' },
              { name: 'OpenProjects', href: '/openproject/projects' },
              { name: 'Gantt Charts' },
            ]}
          />

          <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
            <GanttIcon sx={{ fontSize: 40, color: 'primary.main' }} />
            <Box>
              <Typography variant="h4" gutterBottom sx={{ mb: 0 }}>
                Gantt Charts
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Visualize project timelines and dependencies across all projects
              </Typography>
            </Box>
          </Stack>
        </Box>

        {/* Global Gantt View */}
        <GanttTab isGlobalView={true} />
      </Stack>
    </Container>
  );
};

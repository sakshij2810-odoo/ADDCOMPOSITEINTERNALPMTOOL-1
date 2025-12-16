import React, { useState } from 'react';
import {
  Container,
  Stack,
  Typography,
  Box,
} from '@mui/material';
import { Timeline as GanttIcon } from '@mui/icons-material';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { GanttTab } from '../projects/tabs/GanttTab';
import { ProjectWiseView } from './views/ProjectWiseView';
import { GanttViewSelector } from './components/GanttViewSelector';
import { GanttViewMode } from './types';

export const GanttView: React.FC = () => {
  const [viewMode, setViewMode] = useState<GanttViewMode>('assignee');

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

          <Stack 
            direction="row" 
            spacing={2} 
            alignItems="center" 
            justifyContent="space-between"
            sx={{ mt: 2 }}
          >
            <Stack direction="row" spacing={2} alignItems="center">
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

            <GanttViewSelector value={viewMode} onChange={setViewMode} />
          </Stack>
        </Box>

        {viewMode === 'assignee' ? (
          <GanttTab isGlobalView={true} />
        ) : (
          <ProjectWiseView isGlobalView={true} />
        )}
      </Stack>
    </Container>
  );
};

import React, { useState } from 'react';
import {
  Container,
  Stack,
  Box,
} from '@mui/material';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { GanttTab } from '../projects/tabs/GanttTab';
import { ProjectWiseView } from './views/ProjectWiseView';
import { GanttViewSelector } from './components/GanttViewSelector';
import { GanttViewMode } from './types';
import { ViewSwitcher } from 'src/components/openproject';
import { main_app_routes } from 'src/routes/paths';

export const GanttView: React.FC = () => {
  const [viewMode, setViewMode] = useState<GanttViewMode>('project');

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack spacing={3}>
        <Box>
          <CustomBreadcrumbs
            heading="Gantt Charts"
            links={[
              { name: 'Dashboard', href: main_app_routes.root },
              { name: 'OpenProjects', href: main_app_routes.app.openProjects.projects.root },
              { name: 'Gantt Charts' },
            ]}
            action={
              <Stack direction="row" spacing={2} alignItems="center">
                <ViewSwitcher currentView="gantt" />
                <GanttViewSelector value={viewMode} onChange={setViewMode} />
              </Stack>
            }
            sx={{ mb: 0 }}
          />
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

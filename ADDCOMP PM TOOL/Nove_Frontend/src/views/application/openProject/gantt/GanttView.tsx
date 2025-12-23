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
import { ViewSwitcher, FilterPanel, FilterGroup, FilterValues } from 'src/components/openproject';
import { main_app_routes } from 'src/routes/paths';

const GANTT_FILTERS: FilterGroup[] = [
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    quickFilter: true,
    options: [
      { value: 'all', label: 'All Status' },
      { value: 'active', label: 'Active' },
      { value: 'on_hold', label: 'On Hold' },
      { value: 'archived', label: 'Archived' },
    ],
    defaultValue: 'all',
  },
  {
    id: 'assignee',
    label: 'Assignee',
    type: 'multiselect',
    options: [],
  },
  {
    id: 'dateRange',
    label: 'Date Range',
    type: 'daterange',
  },
];

export const GanttView: React.FC = () => {
  const [viewMode, setViewMode] = useState<GanttViewMode>('project');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterValues, setFilterValues] = useState<FilterValues>({
    status: 'all',
    assignee: [],
    dateRange: { start: null, end: null },
  });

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

        <FilterPanel
          filters={GANTT_FILTERS}
          values={filterValues}
          onChange={setFilterValues}
          showSearch={true}
          searchPlaceholder="Search work packages..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          loading={false}
        />

        {viewMode === 'assignee' ? (
          <GanttTab isGlobalView={true} />
        ) : (
          <ProjectWiseView isGlobalView={true} />
        )}
      </Stack>
    </Container>
  );
};

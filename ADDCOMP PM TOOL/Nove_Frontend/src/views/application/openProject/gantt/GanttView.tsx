import React, { useState, useEffect } from 'react';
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
import { ViewSwitcher, HierarchySearchFilters, ImportExportButton } from 'src/components/openproject';
import { main_app_routes } from 'src/routes/paths';
import axiosInstance from 'src/utils/axios';

interface User {
  user_uuid: string;
  first_name?: string;
  last_name?: string;
  email?: string;
}

export const GanttView: React.FC = () => {
  const [viewMode, setViewMode] = useState<GanttViewMode>('project');
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  
  const [searchByProject, setSearchByProject] = useState('');
  const [searchByWorkPackage, setSearchByWorkPackage] = useState('');
  const [searchByTask, setSearchByTask] = useState('');
  const [searchBySubTask, setSearchBySubTask] = useState('');
  const [filterValues, setFilterValues] = useState<{
    status?: string[];
    priority?: string[];
    owner?: string[];
    collaborator?: string[];
    dateRange?: { startDate?: string; endDate?: string };
    showAdvanced?: boolean;
  }>({
    status: [],
    priority: [],
    owner: [],
    collaborator: [],
    dateRange: {},
  });
  
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await axiosInstance.get('/api/v1/user/get-user');
        if (response.data?.data) {
          setAllUsers(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching users:', error);
      }
    };
    fetchUsers();
  }, []);
  
  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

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
              <Stack direction="row" spacing={1} alignItems="center">
                <ViewSwitcher currentView="gantt" />
                <ImportExportButton />
                <GanttViewSelector value={viewMode} onChange={setViewMode} />
              </Stack>
            }
            sx={{ mb: 0 }}
          />
        </Box>

        <HierarchySearchFilters
          searchByProject={searchByProject}
          setSearchByProject={setSearchByProject}
          searchByWorkPackage={searchByWorkPackage}
          setSearchByWorkPackage={setSearchByWorkPackage}
          searchByTask={searchByTask}
          setSearchByTask={setSearchByTask}
          searchBySubTask={searchBySubTask}
          setSearchBySubTask={setSearchBySubTask}
          filterValues={filterValues}
          setFilterValues={setFilterValues}
          allUsers={allUsers}
          onRefresh={handleRefresh}
          loading={loading}
        />

        {viewMode === 'assignee' ? (
          <GanttTab 
            key={`assignee-${refreshKey}`}
            isGlobalView={true}
            searchByProject={searchByProject}
            searchByWorkPackage={searchByWorkPackage}
            searchByTask={searchByTask}
            searchBySubTask={searchBySubTask}
            filterValues={filterValues}
          />
        ) : (
          <ProjectWiseView 
            key={`project-${refreshKey}`}
            isGlobalView={true}
            searchByProject={searchByProject}
            searchByWorkPackage={searchByWorkPackage}
            searchByTask={searchByTask}
            searchBySubTask={searchBySubTask}
            filterValues={filterValues}
          />
        )}
      </Stack>
    </Container>
  );
};

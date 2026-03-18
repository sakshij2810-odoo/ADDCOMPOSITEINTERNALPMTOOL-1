import React, { useState, useCallback, useEffect } from 'react';
import { Box, Typography, Container, Stack } from '@mui/material';
import { Board } from './Board/Board';
import { Project, WorkPackageGroup, WorkPackage } from 'src/services/openProjectService';
import { OpenProjectAutoSearch } from 'src/components/AutoCompleteSearches';
import { ViewSwitcher, HierarchySearchFilters, ImportExportButton } from 'src/components/openproject';
import { Stack as MuiStack } from '@mui/material';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import axiosInstance from 'src/utils/axios';

interface User {
  user_uuid: string;
  first_name?: string;
  last_name?: string;
  email?: string;
}

export const BoardsView: React.FC = () => {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [filterProject, setFilterProject] = useState<Project | null>(null);
  const [filterWorkPackage, setFilterWorkPackage] = useState<WorkPackageGroup | null>(null);
  const [filterTask, setFilterTask] = useState<WorkPackage | null>(null);
  const [filterSubTask, setFilterSubTask] = useState<WorkPackage | null>(null);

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

  const handleProjectChange = useCallback((project: Project | null) => {
    setSelectedProject(project);
  }, []);

  const handleProjectsLoaded = useCallback((projects: Project[]) => {
    setAllProjects(projects);
  }, []);

  const searchByProject = filterProject?.name || '';
  const searchByWorkPackage = filterWorkPackage?.name || '';
  const searchByTask = filterTask?.subject || '';
  const searchBySubTask = filterSubTask?.subject || '';

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack spacing={3}>
        <CustomBreadcrumbs
          heading="Kanban"
          links={[
            { name: 'Dashboard', href: main_app_routes.root },
            { name: 'OpenProjects', href: main_app_routes.app.openProjects.projects.root },
            { name: 'Kanban' },
          ]}
          action={
            <MuiStack direction="row" spacing={1} alignItems="center">
              <ViewSwitcher currentView="kanban" />
              <ImportExportButton />
            </MuiStack>
          }
          sx={{ mb: 0 }}
        />

        <HierarchySearchFilters
          selectedProject={filterProject}
          setSelectedProject={setFilterProject}
          selectedWorkPackage={filterWorkPackage}
          setSelectedWorkPackage={setFilterWorkPackage}
          selectedTask={filterTask}
          setSelectedTask={setFilterTask}
          selectedSubTask={filterSubTask}
          setSelectedSubTask={setFilterSubTask}
          filterValues={filterValues}
          setFilterValues={setFilterValues}
          allUsers={allUsers}
          onRefresh={handleRefresh}
          loading={loading}
        />

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <OpenProjectAutoSearch
            label="Filter by Project"
            placeholder="Search projects..."
            value={selectedProject}
            onChange={handleProjectChange}
            onProjectsLoaded={handleProjectsLoaded}
            width={350}
            limit={100}
            showIdentifier={true}
          />
          {selectedProject && (
            <Typography variant="body2" color="text.secondary">
              Showing work packages from: <strong>{selectedProject.name}</strong>
            </Typography>
          )}
          {!selectedProject && (
            <Typography variant="body2" color="text.secondary">
              Showing work packages from all projects
            </Typography>
          )}
        </Box>

        <Board
          key={refreshKey}
          isGlobalView={true}
          selectedProjectUuid={selectedProject?.project_uuid}
          selectedProject={selectedProject}
          allProjects={allProjects}
          searchByProject={searchByProject}
          searchByWorkPackage={searchByWorkPackage}
          searchByTask={searchByTask}
          searchBySubTask={searchBySubTask}
          filterValues={filterValues}
        />
      </Stack>
    </Container>
  );
};

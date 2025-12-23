import React, { useState, useCallback } from 'react';
import { Box, Typography, Container, Stack } from '@mui/material';
import { ViewKanban as BoardsIcon } from '@mui/icons-material';
import { Board } from './Board/Board';
import { Project } from 'src/services/openProjectService';
import { OpenProjectAutoSearch } from 'src/components/AutoCompleteSearches';
import { ViewSwitcher } from 'src/components/openproject';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';

export const BoardsView: React.FC = () => {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [allProjects, setAllProjects] = useState<Project[]>([]);

  const handleProjectChange = useCallback((project: Project | null) => {
    setSelectedProject(project);
  }, []);

  const handleProjectsLoaded = useCallback((projects: Project[]) => {
    setAllProjects(projects);
  }, []);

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
          action={<ViewSwitcher currentView="kanban" />}
          sx={{ mb: 0 }}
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
          isGlobalView={true} 
          selectedProjectUuid={selectedProject?.project_uuid}
          selectedProject={selectedProject}
          allProjects={allProjects}
        />
      </Stack>
    </Container>
  );
};

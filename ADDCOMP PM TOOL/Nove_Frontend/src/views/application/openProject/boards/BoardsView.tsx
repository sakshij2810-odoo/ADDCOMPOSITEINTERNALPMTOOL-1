import React, { useState, useCallback } from 'react';
import { Box, Typography, Container, Stack } from '@mui/material';
import { ViewKanban as BoardsIcon } from '@mui/icons-material';
import { Board } from './Board/Board';
import { Project } from 'src/services/openProjectService';
import { OpenProjectAutoSearch } from 'src/components/AutoCompleteSearches';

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
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <BoardsIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Boards
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Kanban-style boards for agile project management
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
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

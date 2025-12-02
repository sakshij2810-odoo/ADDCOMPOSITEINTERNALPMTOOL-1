import React, { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Container, Stack, CircularProgress } from '@mui/material';
import { ViewKanban as BoardsIcon } from '@mui/icons-material';
import { Board } from './Board/Board';
import openProjectService, { Project } from 'src/services/openProjectService';
import { MuiFormFields } from 'src/mui-components';
import debounce from 'lodash/debounce';

export const BoardsView: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const fetchProjects = useCallback(async (search?: string) => {
    setLoading(true);
    try {
      const response = await openProjectService.getProjects({
        search,
        limit: 20,
        status: 'ACTIVE',
      });
      if (response.success) {
        setProjects(response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const debouncedFetch = useCallback(
    debounce((search: string) => {
      fetchProjects(search);
    }, 300),
    [fetchProjects]
  );

  useEffect(() => {
    fetchProjects();
    return () => {
      debouncedFetch.cancel();
    };
  }, [fetchProjects, debouncedFetch]);

  const handleInputChange = (_event: React.SyntheticEvent, value: string) => {
    setInputValue(value);
    debouncedFetch(value);
  };

  const handleProjectChange = (_event: React.SyntheticEvent, value: Project | null) => {
    setSelectedProject(value);
  };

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
          <MuiFormFields.MuiAutocomplete
            name="project_filter"
            label="Filter by Project"
            value={selectedProject}
            onChange={handleProjectChange}
            inputValue={inputValue}
            onInputChange={handleInputChange}
            options={projects}
            getOptionLabel={(option: Project) => option.name || ''}
            isOptionEqualToValue={(option: Project, value: Project) => 
              option.project_uuid === value.project_uuid
            }
            loading={loading}
            sx={{ width: 350 }}
            renderOption={(props, option: Project) => (
              <li {...props} key={option.project_uuid}>
                <Box>
                  <Typography variant="body2">{option.name}</Typography>
                  {option.identifier && (
                    <Typography variant="caption" color="text.secondary">
                      {option.identifier}
                    </Typography>
                  )}
                </Box>
              </li>
            )}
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
          allProjects={projects}
        />
      </Stack>
    </Container>
  );
};

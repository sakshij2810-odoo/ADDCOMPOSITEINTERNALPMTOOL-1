import React from 'react';
import {
  Box,
  Card,
  Typography,
  Grid,
  LinearProgress,
  Chip
} from '@mui/material';
import { Project } from 'src/services/openProjectService';

interface ProjectOverviewTabProps {
  project: Project;
  onRefresh: () => void;
}

export const ProjectOverviewTab: React.FC<ProjectOverviewTabProps> = ({ project }) => {
  return (
    <Box>
      <Grid container spacing={3}>
        {/* Description */}
        <Grid item xs={12} md={8}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Description
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {project.description || 'No description provided.'}
            </Typography>
          </Card>
        </Grid>

        {/* Project Info */}
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Progress
            </Typography>
            <Box sx={{ mb: 2 }}>
              <LinearProgress 
                variant="determinate" 
                value={project.progress || 0} 
                sx={{ height: 8, borderRadius: 1 }}
              />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {project.progress || 0}% Complete
              </Typography>
            </Box>
          </Card>

          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Details
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {project.start_date && (
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Start Date
                  </Typography>
                  <Typography variant="body2">
                    {new Date(project.start_date).toLocaleDateString()}
                  </Typography>
                </Box>
              )}
              
              {project.due_date && (
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Due Date
                  </Typography>
                  <Typography variant="body2">
                    {new Date(project.due_date).toLocaleDateString()}
                  </Typography>
                </Box>
              )}

              <Box>
                <Typography variant="caption" color="text.secondary">
                  Members
                </Typography>
                <Typography variant="body2">
                  <Chip label={project.members_count || 0} size="small" />
                </Typography>
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary">
                  Work Packages
                </Typography>
                <Typography variant="body2">
                  <Chip label={project.work_packages_count || 0} size="small" />
                </Typography>
              </Box>

              {project.created_by_name && (
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Created By
                  </Typography>
                  <Typography variant="body2">
                    {project.created_by_name}
                  </Typography>
                </Box>
              )}

              {project.create_ts && (
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Created On
                  </Typography>
                  <Typography variant="body2">
                    {new Date(project.create_ts).toLocaleDateString()}
                  </Typography>
                </Box>
              )}
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

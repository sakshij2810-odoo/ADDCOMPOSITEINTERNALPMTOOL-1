import { Box, Typography } from '@mui/material';

export function ProjectList() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5">Projects</Typography>
      <Typography color="text.secondary">
        Project list view.
      </Typography>
    </Box>
  );
}

export default ProjectList;

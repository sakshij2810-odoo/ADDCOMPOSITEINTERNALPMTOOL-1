import { useState, useEffect } from 'react';
import { Box, Button, Card, Stack, Typography, Chip } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';

export default function TaskCategoryView() {
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    // Load task categories from API
    loadCategories();
  }, []);

  const loadCategories = () => {
    // TODO: Implement API call to fetch task categories
  };

  const handleAddCategory = () => {
    // Open dialog to add new category
  };

  return (
    <DashboardContent maxWidth="xl">
      <CustomBreadcrumbs
        heading="Task Categories"
        links={[
          { name: 'Dashboard', href: main_app_routes.root },
          { name: 'Tasks', href: main_app_routes.app.tasks.root },
          { name: 'Categories' },
        ]}
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleAddCategory}>
            Add Category
          </Button>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Manage Task Categories
          </Typography>

          {categories.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="body1" color="text.secondary">
                No task categories found. Create your first category to organize your tasks.
              </Typography>
            </Box>
          ) : (
            <Stack spacing={2} sx={{ mt: 2 }}>
              {categories.map((category) => (
                <Box
                  key={category.id}
                  sx={{
                    p: 2,
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Box>
                    <Typography variant="subtitle1">{category.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {category.description}
                    </Typography>
                  </Box>
                  <Chip label={`${category.taskCount || 0} tasks`} size="small" />
                </Box>
              ))}
            </Stack>
          )}
        </Box>
      </Card>
    </DashboardContent>
  );
}

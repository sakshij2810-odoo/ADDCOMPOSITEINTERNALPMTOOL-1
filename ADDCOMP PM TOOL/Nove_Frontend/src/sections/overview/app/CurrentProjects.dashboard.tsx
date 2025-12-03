import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { TableHeadCustom } from 'src/components/table';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { openProjectService, Project } from 'src/services/openProjectService';
import { fDate } from 'src/utils/format-time';

export function CurrentProjectsDashboard() {
  const navigate = useNavigate();
  const [currentProjects, setCurrentProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchCurrentProjects = async () => {
      setLoading(true);
      try {
        const response = await openProjectService.getProjects({
          limit: 5,
          status: 'active',
          sort_by: 'create_ts:desc',
        });
        if (response.success) {
          setCurrentProjects(response.data || []);
        }
      } catch (error) {
        console.error('Error fetching current projects:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentProjects();
  }, []);

  const handleViewMoreClick = () => {
    navigate('/projects');
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'success';
      case 'archived':
        return 'default';
      case 'on_hold':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'Active';
      case 'archived':
        return 'Archived';
      case 'on_hold':
        return 'On Hold';
      default:
        return status || 'Unknown';
    }
  };

  return (
    <Card>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, px: 2 }}>
        <CardHeader title={'Active Projects'} sx={{ mb: 3, px: 0 }} />
        <Button
          size="small"
          color="inherit"
          endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={18} sx={{ ml: -0.5 }} />}
          onClick={handleViewMoreClick}
        >
          View all
        </Button>
      </Box>
      <Scrollbar sx={{ minHeight: 200 }}>
        <Table sx={{ minWidth: 680 }}>
          <TableHeadCustom
            headLabel={[
              { id: 'name', label: 'Project Name' },
              { id: 'identifier', label: 'Identifier' },
              { id: 'status', label: 'Status' },
              { id: 'progress', label: 'Progress' },
              { id: 'work_packages', label: 'Work Packages' },
              { id: 'create_ts', label: 'Created' },
            ]}
          />

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <LinearProgress sx={{ width: '50%', mx: 'auto' }} />
                </TableCell>
              </TableRow>
            ) : currentProjects.length > 0 ? (
              currentProjects.map((row) => (
                <TableRow 
                  key={row.project_uuid}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/projects/${row.project_uuid}/overview`)}
                >
                  <TableCell>
                    <Typography variant="subtitle2" noWrap sx={{ maxWidth: 200 }}>
                      {row.name || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {row.identifier || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={getStatusLabel(row.status || '')}
                      color={getStatusColor(row.status || '')}
                      size="small"
                    />
                  </TableCell>
                  <TableCell sx={{ minWidth: 120 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={row.progress || 0}
                        sx={{ width: 60, height: 6, borderRadius: 1 }}
                      />
                      <Typography variant="caption">
                        {row.progress || 0}%
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {row.work_packages_count || 0}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {row.create_ts ? fDate(row.create_ts) : '-'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    No active projects found
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Scrollbar>
    </Card>
  );
}

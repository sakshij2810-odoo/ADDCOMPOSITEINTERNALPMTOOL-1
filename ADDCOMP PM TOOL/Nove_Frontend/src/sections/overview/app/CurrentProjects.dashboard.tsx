import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import CardHeader from '@mui/material/CardHeader';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { TableHeadCustom } from 'src/components/table';
import { useEffect, useState } from 'react';
import { useRouter } from 'src/routes/hooks';
import { main_app_routes } from 'src/routes/paths';
import axios_base_api from 'src/utils/axios-base-api';

interface IProject {
  project_uuid: string;
  project_name: string;
  project_code: string;
  status: string;
  project_manager_name: string;
  start_date: string;
  end_date: string;
  client_name?: string;
}

export function CurrentProjectsDashboard() {
  const router = useRouter();
  const [currentProjects, setCurrentProjects] = useState<IProject[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchCurrentProjects = async () => {
      setLoading(true);
      try {
        const response = await axios_base_api.get('/api/v1/project/get-projects', {
          params: {
            pageNo: 1,
            itemPerPage: 3,
            status: 'ACTIVE',
          },
        });
        if (response.data.success) {
          setCurrentProjects(response.data.data || []);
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
    router.push(`${main_app_routes.app.projects.projectList}`);
  };

  return (
    <Card>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
        <CardHeader title={'Current 3 Projects'} sx={{ mb: 3 }} />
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
              { id: 'project_name', label: 'Project Name' },
              { id: 'project_code', label: 'Code' },
              { id: 'status', label: 'Status' },
              { id: 'project_manager', label: 'Project Manager' },
              { id: 'client_name', label: 'Client' },
              { id: 'start_date', label: 'Start Date' },
              { id: 'end_date', label: 'End Date' },
            ]}
          />

          <TableBody>
            {currentProjects.length > 0 ? (
              currentProjects.map((row) => <RowItem key={row.project_uuid} row={row} />)
            ) : (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  No active projects found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Scrollbar>
    </Card>
  );
}

type RowItemProps = {
  row: IProject;
};

function RowItem({ row }: RowItemProps) {
  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <TableRow>
      <TableCell>{row.project_name || '-'}</TableCell>
      <TableCell>{row.project_code || '-'}</TableCell>
      <TableCell>{row.status || '-'}</TableCell>
      <TableCell>{row.project_manager_name || '-'}</TableCell>
      <TableCell>{row.client_name || '-'}</TableCell>
      <TableCell>{formatDate(row.start_date)}</TableCell>
      <TableCell>{formatDate(row.end_date)}</TableCell>
    </TableRow>
  );
}

import React from 'react';
import { Box, Chip, Typography, LinearProgress } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { DataTableV2 } from 'src/mui-components/TableV2/DataTableV2';
import {
  DataTableV2RowRenderType,
  IDataTableV2MasterColumn,
} from 'src/mui-components/TableV2/interfaces/IDataTableV2Props';
import { StandardTableActions } from 'src/mui-components/StandardTableActions/StandardTableActions';
import { WorkpackageStatusPopover } from 'src/mui-components/ActiveInActiveStatus/WorkpackageStatusPopover';
import { WorkpackagePriorityPopover } from 'src/mui-components/ActiveInActiveStatus/WorkpackagePriorityPopover';
import { WorkpackageAssigneePopover } from 'src/mui-components/ActiveInActiveStatus/WorkpackageAssigneePopover';
import { getEmployeePhoto } from 'src/utils/get-employee-photo';
import { formatDate } from 'src/helpers';
import { varAlpha } from 'src/theme/styles';
import { openProjectService } from 'src/services/openProjectService';

interface WorkPackage {
  id: number;
  wp_uuid?: string;
  subject: string;
  description?: string;
  type_id?: number;
  type_name?: string;
  status_id?: number;
  status_name?: string;
  status_color?: string;
  priority_id?: number;
  priority_name?: string;
  priority_color?: string;
  assigned_to_uuid?: string;
  assigned_to_name?: string;
  assigned_to_photo?: string;
  start_date?: string;
  due_date?: string;
  done_ratio?: number;
  estimated_hours?: number;
  spent_hours?: number;
  project_uuid?: string;
  project_name?: string;
}

const TYPE_COLORS: Record<string, 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning' | 'default'> = {
  Task: 'primary',
  Bug: 'error',
  Feature: 'success',
  Milestone: 'info',
  Phase: 'secondary',
  Epic: 'warning',
};

interface EmbeddedTasksTableProps {
  tasks: WorkPackage[];
  projectUuid: string;
  isLoading?: boolean;
  onRefresh?: () => void;
  onEditTask?: (task: WorkPackage) => void;
  onDeleteTask?: (task: WorkPackage) => void;
  showActions?: boolean;
  compact?: boolean;
}

export const EmbeddedTasksTable: React.FC<EmbeddedTasksTableProps> = ({
  tasks,
  projectUuid,
  isLoading = false,
  onRefresh,
  onEditTask,
  onDeleteTask,
  showActions = true,
  compact = true,
}) => {
  const navigate = useNavigate();

  const handleRowClick = (task: WorkPackage) => {
    navigate(`/openProjects/tasks/${task.wp_uuid}`);
  };

  const handleDelete = async (task: WorkPackage) => {
    if (onDeleteTask) {
      onDeleteTask(task);
    } else if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await openProjectService.deleteWorkPackage(task.id.toString());
        onRefresh?.();
      } catch (err) {
        console.error('Error deleting task:', err);
        alert('Failed to delete task');
      }
    }
  };

  const masterColumns: IDataTableV2MasterColumn[] = [
    ...(showActions
      ? [
          {
            key: 'actions',
            headerName: 'Actions',
            fieldName: '',
            width: '80px',
            isFirstColumnSticky: true,
            renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
            onRowCellRender: (value: any, row: WorkPackage) => (
              <StandardTableActions
                onEditClick={() => onEditTask?.(row)}
                onDeleteClick={() => handleDelete(row)}
              />
            ),
          },
        ]
      : []),
    {
      key: 'id',
      headerName: 'ID',
      fieldName: 'id',
      width: '70px',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) => `#${row.id}`,
    },
    {
      key: 'subject',
      headerName: 'Subject',
      fieldName: 'subject',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) => row.subject || '-',
    },
    {
      key: 'type_name',
      headerName: 'Type',
      fieldName: 'type_name',
      width: '100px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <Chip
          label={row.type_name || '-'}
          color={TYPE_COLORS[row.type_name || ''] || 'default'}
        />
      ),
    },
    {
      key: 'status_name',
      headerName: 'Status',
      fieldName: 'status_name',
      width: '120px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <WorkpackageStatusPopover
          statusId={row.status_id}
          statusName={row.status_name || 'Unknown'}
          wpIdentifier={row.wp_uuid || row.id}
          onSuccess={onRefresh}
        />
      ),
    },
    {
      key: 'priority_name',
      headerName: 'Priority',
      fieldName: 'priority_name',
      width: '100px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <WorkpackagePriorityPopover
          priorityId={row.priority_id}
          priorityName={row.priority_name || 'Normal'}
          priorityColor={row.priority_color}
          wpIdentifier={row.wp_uuid || row.id}
          onSuccess={onRefresh}
        />
      ),
    },
    {
      key: 'assigned_to_name',
      headerName: 'Assignee',
      fieldName: 'assigned_to_name',
      width: '150px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => (
        <WorkpackageAssigneePopover
          assignedToUuid={row.assigned_to_uuid}
          assignedToName={row.assigned_to_name || ''}
          assignedToPhoto={row.assigned_to_photo || getEmployeePhoto(row.assigned_to_uuid || '')}
          wpIdentifier={row.wp_uuid || row.id}
          wpId={row.id}
          wpUuid={row.wp_uuid}
          projectUuid={row.project_uuid || projectUuid}
          startDate={row.start_date}
          dueDate={row.due_date}
          startTime={(row as any).start_time}
          endTime={(row as any).end_time}
          wpSubject={row.subject}
          onSuccess={onRefresh}
          isTask={true}
        />
      ),
    },
    {
      key: 'progress',
      headerName: 'Progress',
      fieldName: 'done_ratio',
      width: '120px',
      renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      onRowCellRender: (value, row: WorkPackage) => {
        const progress = row.done_ratio || 0;
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
            <Box sx={{ flex: 1 }}>
              <LinearProgress
                variant="determinate"
                value={progress}
                sx={{
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: (theme) => varAlpha(theme.palette.primary.mainChannel, 0.16),
                }}
              />
            </Box>
            <Typography variant="body1" sx={{ minWidth: 35 }}>
              {progress}%
            </Typography>
          </Box>
        );
      },
    },
    {
      key: 'start_date',
      headerName: 'Start Date',
      fieldName: 'start_date',
      width: '100px',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) =>
        row.start_date ? formatDate(row.start_date) : '-',
    },
    {
      key: 'due_date',
      headerName: 'Due Date',
      fieldName: 'due_date',
      width: '100px',
      renderType: DataTableV2RowRenderType.TEXT,
      onRowCellRender: (value, row: WorkPackage) =>
        row.due_date ? formatDate(row.due_date) : '-',
    },
  ];

  return (
    <DataTableV2
      rows={tasks}
      masterColumns={masterColumns}
      uniqueRowKeyName="wp_uuid"
      isDataLoading={isLoading}
      onRowClick={handleRowClick}
      paginationList={[10, 25, 50]}
      tableCommandBarProps={{
        leftItems: {},
        rightItems: {},
        preDefinedPlugins: {
          refresh: onRefresh ? { onClick: onRefresh } : undefined,
        },
      }}
    />
  );
};

export default EmbeddedTasksTable;

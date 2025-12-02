import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  IconButton,
  Typography,
  Divider,
  Avatar,
  Tooltip,
} from '@mui/material';
import { Folder, MoreVert } from '@mui/icons-material';
import moment from 'moment';
import { WorkPackage } from 'src/services/openProjectService';
import { getEmployeePhoto } from 'src/utils/get-employee-photo';
import { getBothInitials } from 'src/helpers/formatText';

export interface WorkPackageCardProps {
  workPackage: WorkPackage;
  onClick?: () => void;
  onMenuClick?: (event: React.MouseEvent) => void;
}

const PRIORITY_COLORS: Record<string, string> = {
  Immediate: '#f44336',
  High: '#ff5722',
  Normal: '#2196f3',
  Low: '#4caf50',
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  overdue: { label: 'Overdue', color: '#f44336' },
  dueSoon: { label: 'Due Soon', color: '#ff9800' },
};

const getDueStatus = (dueDate: string | undefined, isClosed: boolean | undefined) => {
  if (!dueDate || isClosed) return null;
  
  const due = moment(dueDate, 'YYYY-MM-DD');
  const today = moment();
  
  if (due.isBefore(today, 'day')) {
    return 'overdue';
  } else if (due.isSameOrBefore(today.clone().add(3, 'days'), 'day')) {
    return 'dueSoon';
  }
  return null;
};

export const WorkPackageCard: React.FC<WorkPackageCardProps> = ({
  workPackage,
  onClick,
  onMenuClick,
}) => {
  const dueStatus = getDueStatus(workPackage.due_date, workPackage.status_is_closed);
  const priorityColor = PRIORITY_COLORS[workPackage.priority_name || 'Normal'] || PRIORITY_COLORS.Normal;

  return (
    <Card
      elevation={1}
      sx={{
        mt: 1.5,
        cursor: 'pointer',
        bgcolor: '#fff',
        borderRadius: 1,
        '&:hover': {
          boxShadow: 3,
        },
      }}
      onClick={onClick}
    >
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
            {workPackage.priority_name && (
              <Chip
                label={workPackage.priority_name}
                size="small"
                sx={{
                  bgcolor: priorityColor,
                  color: 'white',
                  fontWeight: 600,
                  fontSize: '0.7rem',
                  height: '22px',
                }}
              />
            )}
            {workPackage.type_name && (
              <Chip
                label={workPackage.type_name}
                size="small"
                variant="outlined"
                sx={{
                  fontSize: '0.7rem',
                  height: '22px',
                }}
              />
            )}
          </Box>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onMenuClick?.(e);
            }}
            sx={{ padding: 0 }}
          >
            <MoreVert fontSize="small" />
          </IconButton>
        </Box>

        <Typography
          variant="subtitle2"
          fontWeight={600}
          sx={{
            mb: 1.5,
            color: '#000',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {workPackage.subject}
        </Typography>

        {workPackage.description && (
          <Typography
            variant="caption"
            sx={{
              mb: 1.5,
              color: 'text.secondary',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {workPackage.description.replace(/<[^>]*>/g, '')}
          </Typography>
        )}

        {workPackage.project_name && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
            <Folder sx={{ fontSize: '0.9rem', color: 'text.primary' }} />
            <Typography variant="caption" sx={{ color: 'text.primary', fontWeight: 500 }}>
              {workPackage.project_name}
            </Typography>
          </Box>
        )}

        <Divider sx={{ my: 1 }} />

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mt: 1,
          }}
        >
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            {workPackage.assigned_to_name && (
              <Tooltip title={workPackage.assigned_to_name}>
                <Avatar
                  src={workPackage.assigned_to_photo || getEmployeePhoto(workPackage.assigned_to_uuid)}
                  sx={{ width: 24, height: 24, fontSize: '0.75rem' }}
                >
                  {getBothInitials(workPackage.assigned_to_name)}
                </Avatar>
              </Tooltip>
            )}
          </Box>
          {workPackage.due_date && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {moment(workPackage.due_date).format('MM/DD/YYYY')}
              </Typography>
              {dueStatus && (
                <Chip
                  label={STATUS_LABELS[dueStatus].label}
                  size="small"
                  sx={{
                    bgcolor: STATUS_LABELS[dueStatus].color,
                    color: 'white',
                    fontWeight: 600,
                    fontSize: '0.65rem',
                    height: '20px',
                  }}
                />
              )}
            </Box>
          )}
        </Box>

        {workPackage.done_ratio !== undefined && workPackage.done_ratio > 0 && (
          <Box sx={{ mt: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="caption" color="text.secondary">
                Progress
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {workPackage.done_ratio}%
              </Typography>
            </Box>
            <Box
              sx={{
                height: 4,
                bgcolor: 'grey.200',
                borderRadius: 2,
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  height: '100%',
                  width: `${workPackage.done_ratio}%`,
                  bgcolor: 'primary.main',
                  borderRadius: 2,
                }}
              />
            </Box>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

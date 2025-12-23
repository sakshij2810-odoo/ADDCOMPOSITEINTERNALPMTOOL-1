import React, { useState } from 'react';
import {
  Box,
  Stack,
  Typography,
  Card,
  Divider,
  LinearProgress,
  Chip,
  Avatar,
  Tab,
  Tabs,
  IconButton,
  Tooltip,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { WorkPackage, openProjectService } from 'src/services/openProjectService';
import PersonIcon from '@mui/icons-material/Person';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { sanitizeRichText } from 'src/utils/sanitizeHtml';
import { DurationTimeRangePopover, TimeSlotConflictModal, TimeSlotConflict, FreeSlot, WorkingHoursSummary } from 'src/components/availability';

export interface WorkPackageDetailsContentProps {
  workPackage: WorkPackage;
  projectId?: string;
  onClose?: () => void;
  onWorkPackageUpdated?: (updatedWp: WorkPackage) => void;
}

export const WorkPackageDetailsContent: React.FC<WorkPackageDetailsContentProps> = ({ workPackage, projectId, onClose, onWorkPackageUpdated }) => {
  const [currentTab, setCurrentTab] = useState('overview');
  
  const [durationPopoverAnchor, setDurationPopoverAnchor] = useState<HTMLElement | null>(null);
  const [timeSlotConflictModalOpen, setTimeSlotConflictModalOpen] = useState(false);
  const [timeSlotConflicts, setTimeSlotConflicts] = useState<TimeSlotConflict[]>([]);
  const [timeSlotFreeSlots, setTimeSlotFreeSlots] = useState<FreeSlot[]>([]);
  const [timeSlotSummary, setTimeSlotSummary] = useState<WorkingHoursSummary | null>(null);
  const [timeSlotIsDayBlocked, setTimeSlotIsDayBlocked] = useState(false);
  const [pendingDurationUpdate, setPendingDurationUpdate] = useState<{ startTime: string; endTime: string; estimatedHours: number } | null>(null);
  
  const formatTimeDisplay = (startTime?: string, endTime?: string): string => {
    if (startTime && endTime) {
      return `${startTime} - ${endTime}`;
    }
    return '';
  };

  const handleSaveDuration = async (data: { startTime: string; endTime: string; estimatedHours: number }) => {
    await openProjectService.updateWorkPackage(workPackage.wp_uuid || '', {
      start_time: data.startTime,
      end_time: data.endTime,
      estimated_hours: data.estimatedHours,
    });
    if (onWorkPackageUpdated) {
      onWorkPackageUpdated({
        ...workPackage,
        start_time: data.startTime,
        end_time: data.endTime,
        estimated_hours: data.estimatedHours,
      } as WorkPackage);
    }
    setDurationPopoverAnchor(null);
  };

  const handleProceedAnyway = async () => {
    if (pendingDurationUpdate) {
      await handleSaveDuration(pendingDurationUpdate);
      setPendingDurationUpdate(null);
    }
    setTimeSlotConflictModalOpen(false);
  };

  const renderOverviewTab = () => (
    <Box>
      {/* Description Section */}
      {workPackage.description && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1, fontWeight: 600 }}>
            Description
          </Typography>
          <Card variant="outlined" sx={{ p: 2, bgcolor: 'background.neutral' }}>
            <Box
              sx={{
                '& p': { mb: 1 },
                '& p:last-child': { mb: 0 },
                '& ul, & ol': { pl: 2, mb: 1 },
                '& li': { mb: 0.5 },
                '& h1, & h2, & h3, & h4, & h5, & h6': { mb: 1, fontWeight: 600 },
                '& pre': { p: 1, bgcolor: 'action.hover', borderRadius: 1, overflow: 'auto' },
                '& code': { px: 0.5, py: 0.25, bgcolor: 'action.hover', borderRadius: 0.5 },
                '& a': { color: 'primary.main', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } },
                '& img': { maxWidth: '100%', height: 'auto', borderRadius: 1 },
                '& table': { width: '100%', borderCollapse: 'collapse', mb: 1 },
                '& th, & td': { border: '1px solid', borderColor: 'divider', p: 1 },
                '& blockquote': { borderLeft: '4px solid', borderColor: 'primary.main', pl: 2, ml: 0, fontStyle: 'italic' },
              }}
              dangerouslySetInnerHTML={{ __html: sanitizeRichText(workPackage.description) }}
            />
          </Card>
        </Box>
      )}

      {/* People Section */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2, fontWeight: 600 }}>
          People
        </Typography>
        <Stack spacing={2}>
          <Stack direction="row" alignItems="center" spacing={2}>
            <PersonIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Assignee
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                {workPackage.assigned_to_name ? (
                  <>
                    <Avatar sx={{ width: 24, height: 24, fontSize: 12 }}>
                      {workPackage.assigned_to_name.charAt(0).toUpperCase()}
                    </Avatar>
                    <Typography variant="body2">{workPackage.assigned_to_name}</Typography>
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Unassigned
                  </Typography>
                )}
              </Box>
            </Box>
          </Stack>
        </Stack>
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Estimates and Progress Section */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2, fontWeight: 600 }}>
          Estimates and Progress
        </Typography>
        <Stack spacing={2.5}>
          {/* Estimated Hours / Time Range - Editable */}
          <Stack 
            direction="row" 
            alignItems="center" 
            spacing={2}
            sx={{ 
              cursor: 'pointer',
              p: 1,
              mx: -1,
              borderRadius: 1,
              '&:hover': { bgcolor: 'action.hover' },
            }}
            onClick={(e) => setDurationPopoverAnchor(e.currentTarget)}
          >
            <AccessTimeIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Estimated Hours
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                <Typography variant="body2">
                  {workPackage.estimated_hours ? `${workPackage.estimated_hours}h` : '-'}
                </Typography>
                {(workPackage as any).start_time && (workPackage as any).end_time && (
                  <Typography variant="caption" color="text.secondary">
                    ({formatTimeDisplay((workPackage as any).start_time, (workPackage as any).end_time)})
                  </Typography>
                )}
                <Tooltip title="Edit time range">
                  <EditIcon sx={{ fontSize: 14, color: 'text.secondary', ml: 'auto' }} />
                </Tooltip>
              </Box>
            </Box>
          </Stack>

          {/* Remaining Hours */}
          {workPackage.remaining_hours !== null && workPackage.remaining_hours !== undefined && (
            <Stack direction="row" alignItems="center" spacing={2}>
              <AccessTimeIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Remaining Hours
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  {workPackage.remaining_hours}h
                </Typography>
              </Box>
            </Stack>
          )}

          {/* Progress */}
          <Stack direction="row" alignItems="center" spacing={2}>
            <TrendingUpIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Progress
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 0.5 }}>
                <LinearProgress
                  variant="determinate"
                  value={workPackage.done_ratio || 0}
                  sx={{
                    flex: 1,
                    height: 8,
                    borderRadius: 1,
                    bgcolor: 'action.hover',
                    '& .MuiLinearProgress-bar': {
                      borderRadius: 1,
                      bgcolor: workPackage.done_ratio === 100 ? 'success.main' : 'primary.main',
                    },
                  }}
                />
                <Typography variant="body2" sx={{ minWidth: 40, textAlign: 'right' }}>
                  {workPackage.done_ratio || 0}%
                </Typography>
              </Box>
            </Box>
          </Stack>
        </Stack>
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Dates Section */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2, fontWeight: 600 }}>
          Dates
        </Typography>
        <Stack spacing={2}>
          {workPackage.start_date && (
            <Stack direction="row" alignItems="center" spacing={2}>
              <CalendarTodayIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Start Date
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  {new Date(workPackage.start_date).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Typography>
              </Box>
            </Stack>
          )}

          {workPackage.due_date && (
            <Stack direction="row" alignItems="center" spacing={2}>
              <CalendarTodayIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Due Date
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  {new Date(workPackage.due_date).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Typography>
              </Box>
            </Stack>
          )}
        </Stack>
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Details Section */}
      <Box>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2, fontWeight: 600 }}>
          Details
        </Typography>
        <Stack spacing={2}>
          {/* Type */}
          {workPackage.type_name && (
            <Stack direction="row" alignItems="flex-start" spacing={2}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Type
                </Typography>
                <Box sx={{ mt: 0.5 }}>
                  <Chip label={workPackage.type_name} size="small" color="info" />
                </Box>
              </Box>
            </Stack>
          )}

          {/* Status */}
          {workPackage.status_name && (
            <Stack direction="row" alignItems="flex-start" spacing={2}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Status
                </Typography>
                <Box sx={{ mt: 0.5 }}>
                  <Chip label={workPackage.status_name} size="small" color="default" />
                </Box>
              </Box>
            </Stack>
          )}

          {/* Priority */}
          {workPackage.priority_name && (
            <Stack direction="row" alignItems="flex-start" spacing={2}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Priority
                </Typography>
                <Box sx={{ mt: 0.5 }}>
                  <Chip
                    label={workPackage.priority_name}
                    size="small"
                    color={
                      workPackage.priority_name?.toLowerCase().includes('high') ||
                      workPackage.priority_name?.toLowerCase().includes('immediate')
                        ? 'error'
                        : workPackage.priority_name?.toLowerCase().includes('low')
                        ? 'success'
                        : 'default'
                    }
                  />
                </Box>
              </Box>
            </Stack>
          )}

          {/* Project */}
          {workPackage.project_name && (
            <Stack direction="row" alignItems="flex-start" spacing={2}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Project
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  {workPackage.project_name}
                </Typography>
              </Box>
            </Stack>
          )}
        </Stack>
      </Box>
    </Box>
  );

  const renderActivityTab = () => (
    <Box sx={{ p: 3, textAlign: 'center' }}>
      <Typography variant="body2" color="text.secondary">
        Activity timeline will be implemented in a future phase
      </Typography>
    </Box>
  );

  const renderRelationsTab = () => (
    <Box sx={{ p: 3, textAlign: 'center' }}>
      <Typography variant="body2" color="text.secondary">
        Work package relations will be implemented in a future phase
      </Typography>
    </Box>
  );

  const renderWatchersTab = () => (
    <Box sx={{ p: 3, textAlign: 'center' }}>
      <Typography variant="body2" color="text.secondary">
        Watchers list will be implemented in a future phase
      </Typography>
    </Box>
  );

  const renderFilesTab = () => (
    <Box sx={{ p: 3, textAlign: 'center' }}>
      <Typography variant="body2" color="text.secondary">
        File attachments will be implemented in a future phase
      </Typography>
    </Box>
  );

  return (
    <Box>
      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={currentTab} onChange={(e, newValue) => setCurrentTab(newValue)}>
          <Tab label="Overview" value="overview" />
          <Tab label="Activity" value="activity" />
          <Tab label="Relations" value="relations" />
          <Tab label="Watchers" value="watchers" />
          <Tab label="Files" value="files" />
        </Tabs>
      </Box>

      {/* Tab Content */}
      <Box sx={{ p: 3 }}>
        {currentTab === 'overview' && renderOverviewTab()}
        {currentTab === 'activity' && renderActivityTab()}
        {currentTab === 'relations' && renderRelationsTab()}
        {currentTab === 'watchers' && renderWatchersTab()}
        {currentTab === 'files' && renderFilesTab()}
      </Box>

      {/* Duration Time Range Popover */}
      <DurationTimeRangePopover
        anchorEl={durationPopoverAnchor}
        onClose={() => setDurationPopoverAnchor(null)}
        taskUuid={workPackage.wp_uuid || ''}
        taskSubject={workPackage.subject}
        assigneeUuid={workPackage.assigned_to_uuid}
        startDate={workPackage.start_date}
        dueDate={workPackage.due_date}
        currentStartTime={(workPackage as any).start_time}
        currentEndTime={(workPackage as any).end_time}
        currentEstimatedHours={workPackage.estimated_hours}
        projectUuid={workPackage.project_uuid}
        onSave={handleSaveDuration}
        onConflictsDetected={(conflicts, freeSlots, summary, pendingData) => {
          setTimeSlotConflicts(conflicts);
          setTimeSlotFreeSlots(freeSlots);
          setTimeSlotSummary(summary);
          setTimeSlotIsDayBlocked(freeSlots.length === 0 && conflicts.length > 0);
          if (pendingData) {
            setPendingDurationUpdate(pendingData);
          }
          setTimeSlotConflictModalOpen(true);
        }}
      />

      {/* Time Slot Conflict Modal */}
      <TimeSlotConflictModal
        open={timeSlotConflictModalOpen}
        onClose={() => {
          setTimeSlotConflictModalOpen(false);
          setPendingDurationUpdate(null);
        }}
        conflicts={timeSlotConflicts}
        freeSlots={timeSlotFreeSlots}
        summary={timeSlotSummary}
        isDayBlocked={timeSlotIsDayBlocked}
        date={workPackage.start_date || new Date().toISOString().split('T')[0]}
        assigneeName={workPackage.assigned_to_name || 'Assignee'}
        workPackageSubject={workPackage.subject}
        onAssignAnyway={handleProceedAnyway}
        onCancel={() => {
          setTimeSlotConflictModalOpen(false);
          setPendingDurationUpdate(null);
        }}
        mode="duration"
      />
    </Box>
  );
};

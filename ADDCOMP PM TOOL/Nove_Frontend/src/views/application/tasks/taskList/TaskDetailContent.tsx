import React, { useState } from 'react';
import {
  Box,
  Grid,
  Stack,
  Typography,
  IconButton,
  TextField,
  Button,
  Tooltip,
  useTheme,
  SxProps,
  Theme,
  SvgIconProps,
  Dialog,
  DialogTitle,
  DialogActions,
  InputAdornment,
  Alert,
  AlertTitle,
} from '@mui/material';

import {
  Assignment,
  Share,
  AutorenewOutlined,
  PersonOutlineOutlined,
  CalendarToday,
  Flag,
  MoreTime,
  AccountTree,
  ContentCopy,
  Pause,
  PlayArrow,
  AssignmentRounded,
  CategoryRounded,
} from '@mui/icons-material';

import { ITaskListItem } from 'src/redux';
import TaskFileUpload from './TaskFileUpload';
import { CustomCommentFieldV2 } from '../../Comments/CommentFieldV2';
import { UserAutoSearchMultiSelectPopover } from 'src/components/AutoCompleteSearches';
import { TabsList } from 'src/components/Tabs/TabsList';
import { TabPanel } from 'src/components/Tabs/TabPanel';
import { EditorV2 } from 'src/components/EditorV2/EditorV2';
import { StatusBox } from 'src/components/StatusEditor/StatusEditor';
import { SCHEDULE_STATUS, TASK_STATUS_OPTIONS } from 'src/constants/constants';
import { ProjectAutoSearchPopover } from 'src/components/Popovers/ProjectAutoSearchPopover';
import { ParentTaskSearchPopover } from 'src/components/Popovers/ParentTaskSearchPopover';
import { TaskCategoryAutoSearchPopover } from 'src/components/Popovers/TaskCategoryAutoSearchPopover';
import { EditableDatePicker } from 'src/components/EditableDatePicker/EditableDatePicker';
import { PriorityPopover } from 'src/components/PriorityPopover/PriorityPopover';
import { ExpectedTimePopover } from 'src/components/ExpectedTimePopover/ExpectedTimePopover';
import SubtasksModule from './SubTaskModule';

interface OptionItemProps {
  Icon: React.ComponentType<SvgIconProps>;
  text: string;
}

const OptionItem: React.FC<OptionItemProps> = ({ Icon, text }) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      minWidth: { xs: '100px', sm: '120px' },
      width: { xs: '100%', sm: 'auto' },
    }}
  >
    <Icon
      sx={{
        fontSize: { xs: 18, md: 20 },
        color: 'text.secondary',
      }}
    />
    <Typography
      variant="body2"
      color="text.secondary"
      fontWeight={500}
      sx={{ fontSize: { xs: '0.875rem', md: '0.875rem' } }}
    >
      {text}
    </Typography>
  </Box>
);

interface TaskDetailContentProps {
  values: ITaskListItem;
  setValues: (values: ITaskListItem) => void;
  setFieldValue: (field: string, value: any) => void;
  errors: any;
  isUpdate: boolean;
  type?: string;
  hasSubtasks?: boolean;
  onShareClick?: () => void;
  onDescriptionSave?: () => void;
  editingDescription?: boolean;
  setEditingDescription?: (editing: boolean) => void;
  tab?: number;
  setTab?: (tab: number) => void;
  // Form handlers
  handleShareClick?: () => void;
  handleDescriptionSave?: () => void;
  // Title editing
  editMode?: boolean;
  setEditMode?: (edit: boolean) => void;
  editedTitle?: string;
  setEditedTitle?: (title: string) => void;
  hover?: boolean;
  setHover?: (hover: boolean) => void;
  handleBlur?: () => void;
  handleKeyDown?: (e: React.KeyboardEvent) => void;
  // Share Dialog props
  shareDialogOpen?: boolean;
  setShareDialogOpen?: (open: boolean) => void;
  shareLink?: string;
  setShareLink?: (link: string) => void;
  linkCopied?: boolean;
  setLinkCopied?: (copied: boolean) => void;
  handleCopyLink?: () => void;
  // Control title section visibility
  hideTitleSection?: boolean;
  // Control save button visibility
  hideSaveButton?: boolean;
}

export const TaskDetailContent: React.FC<TaskDetailContentProps> = ({
  values,
  setValues,
  setFieldValue,
  errors,
  isUpdate,
  type,
  hasSubtasks = false,
  onShareClick,
  onDescriptionSave,
  editingDescription = false,
  setEditingDescription,
  tab = 0,
  setTab,
  handleShareClick,
  handleDescriptionSave,
  editMode = false,
  setEditMode,
  editedTitle,
  setEditedTitle,
  hover = false,
  setHover,
  handleBlur,
  handleKeyDown,
  // Share Dialog props
  shareDialogOpen = false,
  setShareDialogOpen,
  shareLink = '',
  setShareLink,
  linkCopied = false,
  setLinkCopied,
  handleCopyLink,
  // Control title section visibility
  hideTitleSection = false,
  // Control save button visibility
  hideSaveButton = false,
}) => {
  const theme = useTheme();

  const handleChangeTab = (event: React.SyntheticEvent, newValue: number) => {
    setTab?.(newValue);
  };

  // Prevent rendering until values is ready
  if (!values) {
    return (
      <Box
        sx={{
          display: 'flex',
          height: '100%',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Loading...
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        height: '100%',
        flexDirection: { xs: 'column', md: 'row' },
      }}
    >
      {/* Mobile Tabs Layout */}
      <Box
        sx={{
          flex: 1,
          display: { xs: 'flex', md: 'none' },
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Mobile Tabs Navigation */}
        <TabsList
          selectedTab={tab}
          varaint="scrollable"
          sx={{
            mb: 2,
            borderBottom: 1,
            borderColor: 'divider',
            px: 2,
            py: 1,
          }}
          tabs={[
            { label: 'Details' },
            { label: 'Description' },
            ...(type !== 'Subtask' && isUpdate ? [{ label: 'Sub Tasks' }] : []),
          ]}
          onChange={handleChangeTab}
        />

        {/* Mobile Tab Content */}
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          {/* Description Tab - Mobile */}
          <TabPanel value={tab} index={1}>
            <Box sx={{ height: '100%', overflow: 'auto' }}>
              {/* Mobile Description Content */}
              <Stack
                direction="column"
                overflow="auto"
                width="100%"
                pb={2}
                sx={{
                  maxHeight: '100%',
                  minHeight: '400px',
                }}
              >
                {/* Title Section - Only show if not hidden */}
                {!hideTitleSection && (
                  <Box
                    sx={{
                      backgroundColor: 'background.paper',
                      zIndex: 1,
                      pb: 1,
                      pt: 1,
                    }}
                  >
                    {/* Title Section */}
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2,
                        width: '100%',
                      }}
                    >
                      {
                        <Tooltip title="Share Task">
                          <IconButton onClick={handleShareClick} color="primary">
                            <Share />
                          </IconButton>
                        </Tooltip>
                      }

                      <Assignment sx={{ color: 'primary.main' }} />
                      <Box
                        onMouseEnter={() => setHover?.(true)}
                        onMouseLeave={() => setHover?.(false)}
                        width="100%"
                        sx={{
                          pb: 0.1,
                          borderBottom:
                            !editMode && hover
                              ? (theme) => `2px solid ${theme.palette.primary.main}`
                              : '2px solid transparent',
                        }}
                      >
                        {editMode ? (
                          <TextField
                            value={editedTitle}
                            onChange={(e) => setEditedTitle?.(e.target.value)}
                            onBlur={handleBlur}
                            onKeyDown={handleKeyDown}
                            autoFocus
                            fullWidth
                            placeholder="Enter your Task Title"
                            variant="standard"
                            InputProps={{
                              disableUnderline: true,
                              sx: { fontWeight: 600, fontSize: '1.4rem' },
                            }}
                          />
                        ) : (
                          <Typography
                            variant="h6"
                            fontWeight={600}
                            fontSize={'1.4rem'}
                            onClick={() => setEditMode?.(true)}
                            sx={{ cursor: 'pointer', wordBreak: 'break-word' }}
                          >
                            {editedTitle || 'Enter your Task Title'}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </Box>
                )}

                {/* Description Section */}
                <Box
                  sx={{
                    mb: { xs: 1, md: 2 },
                    mt: { xs: 2, md: 3 },
                    pr: { xs: 0, md: 2 },
                  }}
                >
                  {/* Placeholder mode */}
                  {!values?.description && !editingDescription ? (
                    <Box
                      onClick={() => setEditingDescription?.(true)}
                      sx={{
                        border: '1px solid #ccc',
                        borderRadius: 1,
                        p: 1.5,
                        cursor: 'pointer',
                        color: 'text.secondary',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 0.5,
                        minHeight: '80px',
                        '&:hover': { backgroundColor: '#f9f9f9' },
                      }}
                    >
                      <Typography variant="body2" sx={{ fontSize: '0.9rem' }}>
                        Add description
                      </Typography>
                    </Box>
                  ) : editingDescription || (values && values.description !== undefined) ? (
                    <>
                      {/* Editor */}
                      <Box
                        sx={{
                          '& .ql-container': {
                            minHeight: { xs: 100, md: 150 },
                            fontSize: { xs: '14px', md: '16px' },
                          },
                          '& .ql-editor': {
                            fontSize: { xs: '14px', md: '16px' },
                            padding: { xs: '8px', md: '12px' },
                          },
                          transition: 'all 0.3s ease',
                          mb: 1,
                        }}
                      >
                        {values &&
                        (typeof values.description === 'string' || editingDescription) ? (
                          <EditorV2
                            content={values.description || ''}
                            onChange={(val) => setFieldValue('description', val)}
                          />
                        ) : (
                          <Box
                            sx={{
                              minHeight: { xs: 100, md: 150 },
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              border: '1px solid #ccc',
                              borderRadius: 1,
                            }}
                          >
                            <Typography variant="body2" color="text.secondary">
                              Initializing editor...
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </>
                  ) : (
                    <Box
                      sx={{
                        minHeight: { xs: 100, md: 150 },
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        Loading...
                      </Typography>
                    </Box>
                  )}
                </Box>

                {/* File Upload Section */}
                <Box sx={{ pr: { xs: 0, md: 2 } }}>
                  <TaskFileUpload
                    files={values.upload_file || []}
                    onFilesChange={(newFiles) => setFieldValue('upload_file', newFiles)}
                    onAddFiles={() => document.getElementById('task-upload-input')?.click()}
                  />

                  <input
                    type="file"
                    id="task-upload-input"
                    multiple
                    hidden
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      const fileMetadata = files.map((file) => ({
                        name: file.name,
                        size: file.size,
                        type: file.type,
                        lastModified: file.lastModified,
                        file: file,
                      }));

                      setFieldValue('upload_file', [
                        ...(values.upload_file || []),
                        ...fileMetadata,
                      ]);
                    }}
                  />
                </Box>

                {/* Save Button - Only show if not hidden */}
                {!hideSaveButton && (
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    mb={{ xs: 1, md: 2 }}
                    mt={{ xs: 2, md: 3 }}
                    spacing={{ xs: 1, sm: 2 }}
                    alignItems={{ xs: 'stretch', sm: 'center' }}
                  >
                    <Button
                      variant="contained"
                      onClick={onDescriptionSave}
                      sx={{
                        px: { xs: 2, sm: 4 },
                        py: { xs: 1, sm: 1.5 },
                        fontSize: { xs: '0.875rem', sm: '1rem' },
                        fontWeight: 600,
                      }}
                    >
                      Save Description
                    </Button>
                  </Stack>
                )}

                <CustomCommentFieldV2 moduleUUID={values.task_uuid} moduleName={'TASK'} />
              </Stack>
            </Box>
          </TabPanel>

          {/* Details Tab - Mobile */}
          <TabPanel value={tab} index={0}>
            <Box sx={{ height: '100%', overflow: 'auto' }}>
              <Stack
                width="100%"
                sx={{
                  border: 1,
                  borderColor: 'divider',
                  overflow: 'auto',
                  height: '100%',
                  borderRadius: 1,
                  backgroundColor: 'background.paper',
                  boxShadow: 1,
                }}
              >
                <Box
                  sx={{
                    px: 2,
                    pt: 1,
                    pb: 2,
                    height: '100%',
                    overflow: 'auto',
                  }}
                >
                  {/* Details Header */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      mb: 2,
                      flexDirection: { xs: 'column', sm: 'row' },
                      gap: { xs: 1, sm: 0 },
                    }}
                  >
                    <Typography
                      variant="body1"
                      fontSize={{ xs: '1.2rem', md: '1.4rem' }}
                      fontWeight={500}
                      sx={{ width: { xs: '100%', sm: 'auto' } }}
                    >
                      Details
                    </Typography>
                    {values.created_by_name && (
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          px: { xs: 1.5, md: 2 },
                          py: { xs: 0.5, md: 1 },
                          background: `linear-gradient(135deg, ${theme.palette.primary.light} 0%, ${theme.palette.primary.main} 100%)`,
                          color: theme.palette.primary.contrastText,
                          borderRadius: '20px',
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
                          border: '1px solid rgba(255, 255, 255, 0.3)',
                          position: 'relative',
                          overflow: 'hidden',
                          width: { xs: '100%', sm: 'auto' },
                          justifyContent: { xs: 'center', sm: 'flex-start' },
                          '&:hover': {
                            transform: 'translateY(-1px)',
                            boxShadow: '0 4px 15px rgba(0, 0, 0, 0.12)',
                            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                            '&::before': {
                              opacity: 1,
                            },
                          },
                          '&::before': {
                            content: '""',
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background:
                              'linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.1) 100%)',
                            opacity: 0,
                            transition: 'opacity 0.3s ease',
                          },
                          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        }}
                      >
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            backgroundColor: 'rgba(255, 255, 255, 0.8)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            position: 'relative',
                            zIndex: 1,
                            '&::after': {
                              content: '""',
                              position: 'absolute',
                              width: 3,
                              height: 3,
                              borderRadius: '50%',
                              backgroundColor: theme.palette.primary.main,
                            },
                          }}
                        />
                        <Typography
                          variant="body2"
                          sx={{
                            fontSize: { xs: '0.75rem', md: '0.8rem' },
                            fontWeight: 600,
                            color: theme.palette.primary.contrastText,
                            textShadow: '0 1px 2px rgba(0, 0, 0, 0.1)',
                            position: 'relative',
                            zIndex: 1,
                            textAlign: { xs: 'center', sm: 'left' },
                          }}
                        >
                          Created by: {values.created_by_name}
                        </Typography>
                      </Box>
                    )}
                  </Box>

                  {/* Details Form Fields */}
                  <Box sx={{ width: '100%' }}>
                    <Stack direction={'column'} spacing={2}>
                      {/* Status */}
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          backgroundColor: 'background.paper',
                        }}
                      >
                        <OptionItem Icon={AutorenewOutlined} text="Status" />
                        <Box sx={{ display: 'flex', justifyContent: 'end' }} width="100%">
                          <StatusBox
                            value={values.status}
                            onChange={(newStatus) => setFieldValue('status', newStatus)}
                            options={TASK_STATUS_OPTIONS}
                          />
                        </Box>
                      </Stack>
                      {/* Assignees */}
                      <Stack
                        direction="column"
                        spacing={1}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          backgroundColor: 'background.paper',
                        }}
                      >
                        <OptionItem Icon={PersonOutlineOutlined} text="Assignees" />
                        <Box width="100%">
                          <UserAutoSearchMultiSelectPopover
                            value={values.assignee?.map((asgn) => ({
                              user_uuid: asgn.assignee_uuid,
                              user_name: asgn.assignee_name,
                              user_email: asgn.assignee_email,
                            }))}
                            onSelect={(users) => {
                              setValues({
                                ...values,
                                assignee: users?.map((user) => ({
                                  assignee_uuid: user.user_uuid,
                                  assignee_name: user.user_name,
                                  assignee_email: user.user_email,
                                })),
                              });
                            }}
                            error={errors.assignee as any}
                          />
                        </Box>
                      </Stack>
                      {/* Project */}
                      <Stack
                        direction="column"
                        spacing={1}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          backgroundColor: 'background.paper',
                        }}
                      >
                        <OptionItem Icon={AssignmentRounded} text="Project" />
                        <Box width="100%">
                          <ProjectAutoSearchPopover
                            value={{
                              project_uuid: values.type_uuid,
                              project_name: values.type_name,
                            }}
                            onSelect={(newValue) => {
                              setValues({
                                ...values,
                                type_name: newValue.project_name,
                                type_uuid: newValue.project_uuid,
                              });
                            }}
                            error={errors.type_uuid}
                          />
                        </Box>
                      </Stack>
                      {/* Parent */}
                      {!hasSubtasks && (
                        <Stack
                          direction="column"
                          spacing={1}
                          sx={{
                            p: 2,
                            border: 1,
                            borderColor: 'divider',
                            borderRadius: 1,
                            backgroundColor: 'background.paper',
                          }}
                        >
                          <OptionItem Icon={AccountTree} text="Parent" />
                          <Box width={'100%'}>
                            <ParentTaskSearchPopover
                              label="Select Parent"
                              value={{
                                parent_uuid: values.parent_uuid as string,
                                project_name: values.type_name as string,
                                project_uuid: values.type_uuid as string,
                              }}
                              currentTaskUuid={values.task_uuid}
                              onSelect={(newValue) => {
                                if (newValue && newValue.task_uuid) {
                                  setValues({
                                    ...values,
                                    parent_uuid: newValue.task_uuid,
                                    type_uuid: newValue.type_uuid as string,
                                    type_name: newValue.type_name as string,
                                  });
                                } else if (newValue && !newValue.task_uuid) {
                                  setValues({
                                    ...values,
                                    parent_uuid: '',
                                  });
                                } else {
                                  setValues({
                                    ...values,
                                    parent_uuid: '',
                                    type_uuid: '',
                                    type_name: '',
                                  });
                                }
                              }}
                            />
                          </Box>
                        </Stack>
                      )}
                      {/* Category */}
                      <Stack
                        direction="column"
                        spacing={1}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          backgroundColor: 'background.paper',
                        }}
                      >
                        <OptionItem Icon={CategoryRounded} text="Category" />
                        <Box width="100%">
                          <TaskCategoryAutoSearchPopover
                            value={{
                              category_uuid: values.category_uuid || '',
                              category_name: values.category_name || '',
                            }}
                            onSelect={(newValue) => {
                              setValues({
                                ...values,
                                category_name: newValue.category_name,
                                category_uuid: newValue.category_uuid,
                              });
                            }}
                            error={errors.type_uuid}
                          />
                        </Box>
                      </Stack>
                      {/* Due Date */}
                      <Stack
                        direction="column"
                        spacing={1}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          backgroundColor: 'background.paper',
                        }}
                      >
                        <OptionItem Icon={CalendarToday} text="Due Date" />
                        <Box width="100%">
                          <EditableDatePicker
                            value={values.due_date}
                            onChange={(newValue) => {
                              setValues({ ...values, due_date: newValue });
                            }}
                          />
                        </Box>
                      </Stack>

                      {/* Priority */}
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          backgroundColor: 'background.paper',
                        }}
                      >
                        <OptionItem Icon={Flag} text="Priority" />
                        <Box width="100%">
                          <PriorityPopover
                            value={values.priority}
                            onChange={(newValue) => {
                              setFieldValue('priority', newValue);
                            }}
                          />
                        </Box>
                      </Stack>
                      {/* Expected Time */}
                      <Stack
                        direction="column"
                        spacing={1}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          backgroundColor: 'background.paper',
                        }}
                      >
                        <OptionItem Icon={MoreTime} text="Expected Time" />
                        <Box width="100%">
                          <ExpectedTimePopover
                            label="Expected Time"
                            value={values.expected_time}
                            onChange={(newValue) => {
                              setFieldValue('expected_time', newValue);
                            }}
                            placeholder="Select expected time"
                          />
                        </Box>
                      </Stack>
                      {/* Estimated Time */}
                      <Stack
                        direction="column"
                        spacing={1}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          backgroundColor: 'background.paper',
                        }}
                      >
                        <OptionItem Icon={MoreTime} text="Estimated Time" />
                        <Box width="100%">
                          <ExpectedTimePopover
                            label="Estimated Time"
                            value={values.estimated_time}
                            onChange={(newValue) => {
                              setFieldValue('estimated_time', newValue);
                            }}
                            placeholder="Select expected time"
                          />
                        </Box>
                      </Stack>
                      {/* Schedule Date */}
                      <Stack
                        direction="column"
                        spacing={1}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          backgroundColor: 'background.paper',
                        }}
                      >
                        <OptionItem Icon={MoreTime} text="Schedule Date" />
                        <Box width="100%">
                          <EditableDatePicker
                            value={values.schedule_date}
                            onChange={(newValue) => {
                              setFieldValue('schedule_date', newValue);
                            }}
                            disabled={
                              values.schedule_status === 'PAUSED' ||
                              values.schedule_status === 'COMPLETED'
                            }
                          />
                        </Box>
                      </Stack>
                      {/* Schedule Status */}
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          backgroundColor: 'background.paper',
                        }}
                      >
                        <OptionItem Icon={MoreTime} text="Schedule Status" />
                        <Box sx={{ display: 'flex', justifyContent: 'end' }} width="100%">
                          <StatusBox
                            value={values.schedule_status}
                            onChange={(newValue) => {
                              setFieldValue('schedule_status', newValue);
                              if (newValue === 'ACTIVE') {
                                setFieldValue('schedule_date', new Date());
                              }
                            }}
                            options={SCHEDULE_STATUS}
                            dropDownMode={false}
                          />

                          {['ACTIVE', 'PAUSED'].includes(values.schedule_status) && (
                            <IconButton
                              onClick={() => {
                                setFieldValue(
                                  'schedule_status',
                                  values.schedule_status === 'PAUSED' ? 'ACTIVE' : 'PAUSED'
                                );
                                if (values.schedule_status === 'PAUSED') {
                                  setFieldValue('schedule_date', new Date());
                                }
                              }}
                            >
                              {values.schedule_status === 'PAUSED' ? <PlayArrow /> : <Pause />}
                            </IconButton>
                          )}
                        </Box>
                      </Stack>
                    </Stack>
                  </Box>
                </Box>
              </Stack>
            </Box>
          </TabPanel>

          {/* Sub Tasks Tab - Mobile */}
          {type !== 'Subtask' && isUpdate && (
            <TabPanel value={tab} index={2}>
              <SubtasksModule
                parentTaskUuid={values.task_uuid}
                typeName={values.type_name}
                typeUuid={values.type_uuid}
              />
            </TabPanel>
          )}
        </Box>
      </Box>

      {/* Desktop Layout */}
      <Box
        sx={{
          flex: 1,
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'row',
          overflow: 'hidden',
          height: '100%',
        }}
      >
        <Stack direction="row" overflow="hidden" height="100%" width="100%" spacing={2}>
          {/* Left Panel - Desktop */}
          <Stack
            direction="column"
            overflow="auto"
            width="100%"
            pb={5}
            sx={{
              maxHeight: '100%',
              minHeight: 'auto',
            }}
          >
            {/* Desktop Left Panel Content - Description */}
            <Box
              sx={{
                px: 3,
                pt: 2,
                pb: 0,
                height: '100%',
                overflow: 'auto',
              }}
            >
              {/* Title Section - Only show if not hidden */}
              {!hideTitleSection && (
                <Box
                  sx={{
                    backgroundColor: 'background.paper',
                    zIndex: 1,
                    pb: 1,
                    pt: 1,
                  }}
                >
                  {/* Title Section */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      width: '100%',
                    }}
                  >
                    {
                      <Tooltip title="Share Task">
                        <IconButton onClick={handleShareClick} color="primary">
                          <Share />
                        </IconButton>
                      </Tooltip>
                    }

                    <Assignment sx={{ color: 'primary.main' }} />
                    <Box
                      onMouseEnter={() => setHover?.(true)}
                      onMouseLeave={() => setHover?.(false)}
                      width="100%"
                      sx={{
                        pb: 0.1,
                        borderBottom:
                          !editMode && hover
                            ? (theme) => `2px solid ${theme.palette.primary.main}`
                            : '2px solid transparent',
                      }}
                    >
                      {editMode ? (
                        <TextField
                          value={editedTitle}
                          onChange={(e) => setEditedTitle?.(e.target.value)}
                          onBlur={handleBlur}
                          onKeyDown={handleKeyDown}
                          autoFocus
                          fullWidth
                          placeholder="Enter your Task Title"
                          variant="standard"
                          InputProps={{
                            disableUnderline: true,
                            sx: { fontWeight: 600, fontSize: '1.4rem' },
                          }}
                        />
                      ) : (
                        <Typography
                          variant="h6"
                          fontWeight={600}
                          fontSize={'1.4rem'}
                          onClick={() => setEditMode?.(true)}
                          sx={{ cursor: 'pointer', wordBreak: 'break-word' }}
                        >
                          {editedTitle || 'Enter your Task Title'}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </Box>
              )}

              {/* Description Section */}
              <Box
                sx={{
                  mb: 1,
                  mt: 1,
                  pr: 2,
                }}
              >
                {/* Placeholder mode */}
                {!values?.description && !editingDescription ? (
                  <Box
                    onClick={() => setEditingDescription?.(true)}
                    sx={{
                      border: '2px dashed',
                      borderColor: 'divider',
                      borderRadius: 2,
                      p: 3,
                      textAlign: 'center',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.5,
                      minHeight: '80px',
                      '&:hover': { backgroundColor: '#f9f9f9' },
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Add description
                    </Typography>
                  </Box>
                ) : editingDescription || (values && values.description !== undefined) ? (
                  <>
                    {/* Editor */}
                    <Box
                      sx={{
                        '& .ql-container': {
                          minHeight: 150,
                          fontSize: '16px',
                        },
                        '& .ql-editor': {
                          fontSize: '16px',
                          padding: '12px',
                        },
                        transition: 'all 0.3s ease',
                        mb: 1,
                      }}
                    >
                      {values && (typeof values.description === 'string' || editingDescription) ? (
                        <EditorV2
                          content={values.description || ''}
                          onChange={(val) => setFieldValue('description', val)}
                        />
                      ) : (
                        <Box
                          sx={{
                            minHeight: 150,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '1px solid #ccc',
                            borderRadius: 1,
                          }}
                        >
                          <Typography variant="body2" color="text.secondary">
                            Initializing editor...
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </>
                ) : (
                  <Box
                    sx={{
                      minHeight: 150,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Loading...
                    </Typography>
                  </Box>
                )}
              </Box>

              <Box sx={{ pr: 2 }}>
                <TaskFileUpload
                  files={values.upload_file || []}
                  onFilesChange={(newFiles) => setFieldValue('upload_file', newFiles)}
                  onAddFiles={() => document.getElementById('task-upload-input')?.click()}
                />
              </Box>

              {/* Save Button - Only show if not hidden */}
              {!hideSaveButton && (
                <Stack direction="row" mb={2} mt={3} spacing={2} sx={{ width: '100%' }}>
                  <Button
                    variant="contained"
                    size="small"
                    type="submit"
                    onClick={handleDescriptionSave}
                  >
                    {isUpdate ? 'Save' : 'Create Task'}
                  </Button>
                  {editingDescription && (
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => setEditingDescription?.(false)}
                    >
                      Cancel
                    </Button>
                  )}
                </Stack>
              )}

              {/* Desktop Tabs */}
              <Stack
                sx={{
                  pr: 2,
                  mt: hideSaveButton ? 0 : 2,
                }}
              >
                <TabsList
                  selectedTab={tab}
                  varaint="scrollable"
                  sx={{ mb: 2 }}
                  tabs={[
                    ...(type !== 'Subtask' && isUpdate
                      ? [
                          {
                            label: 'Sub Tasks',
                          },
                        ]
                      : []),
                    { label: 'Activity' },
                  ]}
                  onChange={handleChangeTab}
                />

                {type !== 'Subtask' && isUpdate && (
                  <TabPanel value={tab} index={0}>
                    <SubtasksModule
                      parentTaskUuid={values.task_uuid}
                      typeName={values.type_name}
                      typeUuid={values.type_uuid}
                    />
                  </TabPanel>
                )}

                <TabPanel value={tab} index={type !== 'Subtask' && isUpdate ? 1 : 0}>
                  <CustomCommentFieldV2 moduleUUID={values.task_uuid} moduleName={'TASK'} />
                </TabPanel>
              </Stack>
            </Box>
          </Stack>

          {/* Desktop Right Panel - Details */}
          <Stack
            width="45%"
            sx={{
              border: 1,
              borderColor: 'divider',
              overflow: 'auto',
              height: '100%',
            }}
          >
            <Box
              sx={{
                px: 3,
                pt: 2,
                pb: 0,
                height: '100%',
                overflow: 'auto',
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  mb: { xs: 2, md: 1 },
                  flexDirection: { xs: 'column', sm: 'row' },
                  gap: { xs: 1, sm: 0 },
                }}
              >
                <Typography
                  variant="body1"
                  fontSize={{ xs: '1.2rem', md: '1.4rem' }}
                  fontWeight={500}
                  sx={{ width: { xs: '100%', sm: 'auto' } }}
                >
                  Details
                </Typography>
                {values.created_by_name && (
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      px: { xs: 1.5, md: 2 },
                      py: { xs: 0.5, md: 1 },
                      background: `linear-gradient(135deg, ${theme.palette.primary.light} 0%, ${theme.palette.primary.main} 100%)`,
                      color: theme.palette.primary.contrastText,
                      borderRadius: '20px',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      position: 'relative',
                      overflow: 'hidden',
                      width: { xs: '100%', sm: 'auto' },
                      justifyContent: { xs: 'center', sm: 'flex-start' },
                      '&:hover': {
                        transform: 'translateY(-1px)',
                        boxShadow: '0 4px 15px rgba(0, 0, 0, 0.12)',
                        background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                        '&::before': {
                          opacity: 1,
                        },
                      },
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background:
                          'linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.1) 100%)',
                        opacity: 0,
                        transition: 'opacity 0.3s ease',
                      },
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                  >
                    <Box
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        backgroundColor: 'rgba(255, 255, 255, 0.8)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                        zIndex: 1,
                        '&::after': {
                          content: '""',
                          position: 'absolute',
                          width: 3,
                          height: 3,
                          borderRadius: '50%',
                          backgroundColor: theme.palette.primary.main,
                        },
                      }}
                    />
                    <Typography
                      variant="body2"
                      sx={{
                        fontSize: { xs: '0.75rem', md: '0.8rem' },
                        fontWeight: 600,
                        color: theme.palette.primary.contrastText,
                        textShadow: '0 1px 2px rgba(0, 0, 0, 0.1)',
                        position: 'relative',
                        zIndex: 1,
                        textAlign: { xs: 'center', sm: 'left' },
                      }}
                    >
                      Created by: {values.created_by_name}
                    </Typography>
                  </Box>
                )}
              </Box>

              {/* Summary / Details Section */}
              <Grid container columnSpacing={{ xs: 1, md: 2 }} alignItems={'center'}>
                <Grid item xs={12} md={12}>
                  <Stack direction={'column'} spacing={{ xs: 1, md: 1.5 }}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent={'space-between'}
                      spacing={{ xs: 1, sm: 4 }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      <OptionItem Icon={AutorenewOutlined} text="Status" />
                      <Box
                        width={{ xs: '100%', sm: '62%' }}
                        display={'flex'}
                        justifyContent={{ xs: 'flex-start', sm: 'end' }}
                      >
                        <StatusBox
                          value={values.status}
                          onChange={(newStatus) => setFieldValue('status', newStatus)}
                          options={TASK_STATUS_OPTIONS}
                        />
                      </Box>
                    </Stack>

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent={'space-between'}
                      spacing={{ xs: 1, sm: 4 }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      <OptionItem Icon={PersonOutlineOutlined} text="Assignees" />
                      <Box width={{ xs: '100%', sm: '62%' }}>
                        <UserAutoSearchMultiSelectPopover
                          value={values.assignee?.map((asgn) => ({
                            user_uuid: asgn.assignee_uuid,
                            user_name: asgn.assignee_name,
                            user_email: asgn.assignee_email,
                          }))}
                          onSelect={(users) => {
                            setValues({
                              ...values,
                              assignee: users?.map((user) => ({
                                assignee_uuid: user.user_uuid,
                                assignee_name: user.user_name,
                                assignee_email: user.user_email,
                              })),
                            });
                          }}
                          error={errors.assignee as any}
                        />
                      </Box>
                    </Stack>

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent={'space-between'}
                      spacing={{ xs: 1, sm: 4 }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      <OptionItem Icon={AssignmentRounded} text="Projects" />
                      <Box width={{ xs: '100%', sm: '62%' }}>
                        <ProjectAutoSearchPopover
                          label="Select Project"
                          value={{
                            project_name: values.type_name,
                            project_uuid: values.type_uuid,
                          }}
                          onSelect={(newValue) => {
                            setValues({
                              ...values,
                              type_uuid: newValue.project_uuid,
                              type_name: newValue.project_name,
                              project_manager: newValue.project_manager_name,
                              project_manager_uuid: newValue.project_manager_uuid,
                            });
                          }}
                          error={errors.type_uuid}
                        />
                      </Box>
                    </Stack>

                    {!hasSubtasks && (
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        justifyContent={'space-between'}
                        spacing={{ xs: 1, sm: 4 }}
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                      >
                        <OptionItem Icon={AccountTree} text="Parent" />
                        <Box width={{ xs: '100%', sm: '62%' }}>
                          <ParentTaskSearchPopover
                            label="Select Parent"
                            value={{
                              parent_uuid: values.parent_uuid as string,
                              project_name: values.type_name as string,
                              project_uuid: values.type_uuid as string,
                            }}
                            currentTaskUuid={values.task_uuid}
                            onSelect={(newValue) => {
                              if (newValue && newValue.task_uuid) {
                                setValues({
                                  ...values,
                                  parent_uuid: newValue.task_uuid,
                                  type_uuid: newValue.type_uuid as string,
                                  type_name: newValue.type_name as string,
                                });
                              } else if (newValue && !newValue.task_uuid) {
                                setValues({
                                  ...values,
                                  parent_uuid: '',
                                });
                              } else {
                                setValues({
                                  ...values,
                                  parent_uuid: '',
                                  type_uuid: '',
                                  type_name: '',
                                });
                              }
                            }}
                          />
                        </Box>
                      </Stack>
                    )}

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent={'space-between'}
                      spacing={{ xs: 1, sm: 4 }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      <OptionItem Icon={CategoryRounded} text="Category" />
                      <Box width={{ xs: '100%', sm: '62%' }}>
                        <TaskCategoryAutoSearchPopover
                          label="Select Category"
                          value={{
                            category_name: values.category_name as string,
                            category_uuid: values.category_uuid as string,
                          }}
                          onSelect={(newValue) => {
                            setValues({
                              ...values,
                              category_name: newValue.category_name,
                              category_uuid: newValue.category_uuid,
                            });
                          }}
                          error={errors.type_uuid}
                        />
                      </Box>
                    </Stack>

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent={'space-between'}
                      spacing={{ xs: 1, sm: 2 }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      <OptionItem Icon={CalendarToday} text="Due Date" />
                      <Box width={{ xs: '100%', sm: '62%' }}>
                        <EditableDatePicker
                          value={values.due_date}
                          onChange={(newValue) => {
                            setValues({ ...values, due_date: newValue });
                          }}
                        />
                      </Box>
                    </Stack>

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent={'space-between'}
                      spacing={{ xs: 1, sm: 2 }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      <OptionItem Icon={Flag} text="Priority" />
                      <Box width={{ xs: '100%', sm: '60%' }}>
                        <PriorityPopover
                          value={values.priority}
                          onChange={(newValue) => {
                            setFieldValue('priority', newValue);
                          }}
                        />
                      </Box>
                    </Stack>

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent={'space-between'}
                      spacing={{ xs: 1, sm: 2 }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      <OptionItem Icon={MoreTime} text="Expected Time" />
                      <Box width={{ xs: '100%', sm: '60%' }}>
                        <ExpectedTimePopover
                          label="Expected Time"
                          value={values.expected_time}
                          onChange={(newValue) => {
                            setFieldValue('expected_time', newValue);
                          }}
                          placeholder="Select expected time"
                        />
                      </Box>
                    </Stack>

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent={'space-between'}
                      spacing={{ xs: 1, sm: 2 }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      <OptionItem Icon={MoreTime} text="Estimated Time" />
                      <Box width={{ xs: '100%', sm: '60%' }}>
                        <ExpectedTimePopover
                          label="Estimated Time"
                          value={values.estimated_time}
                          onChange={(newValue) => {
                            setFieldValue('estimated_time', newValue);
                          }}
                          placeholder="Select expected time"
                        />
                      </Box>
                    </Stack>

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent={'space-between'}
                      spacing={{ xs: 1, sm: 2 }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      <OptionItem Icon={MoreTime} text="Schedule Date" />
                      <Box width={{ xs: '100%', sm: '60%' }}>
                        <EditableDatePicker
                          value={values.schedule_date}
                          onChange={(newValue) => {
                            setFieldValue('schedule_date', newValue);
                          }}
                          disabled={
                            values.schedule_status === 'PAUSED' ||
                            values.schedule_status === 'COMPLETED'
                          }
                        />
                      </Box>
                    </Stack>

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent={'space-between'}
                      spacing={{ xs: 1, sm: 2 }}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      <OptionItem Icon={MoreTime} text="Schedule Status" />
                      <Box
                        width={{ xs: '100%', sm: '62%' }}
                        display={'flex'}
                        alignItems={'center'}
                        gap={0.5}
                        justifyContent={{ xs: 'flex-start', sm: 'end' }}
                        flexDirection={{ xs: 'column', sm: 'row' }}
                      >
                        <StatusBox
                          value={values.schedule_status}
                          onChange={(newValue) => {
                            setFieldValue('schedule_status', newValue);
                            if (newValue === 'ACTIVE') {
                              setFieldValue('schedule_date', new Date());
                            }
                          }}
                          options={SCHEDULE_STATUS}
                          dropDownMode={false}
                        />

                        {['ACTIVE', 'PAUSED'].includes(values.schedule_status) && (
                          <IconButton
                            onClick={() => {
                              setFieldValue(
                                'schedule_status',
                                values.schedule_status === 'PAUSED' ? 'ACTIVE' : 'PAUSED'
                              );
                              if (values.schedule_status === 'PAUSED') {
                                setFieldValue('schedule_date', new Date());
                              }
                            }}
                          >
                            {values.schedule_status === 'PAUSED' ? <PlayArrow /> : <Pause />}
                          </IconButton>
                        )}
                      </Box>
                    </Stack>
                  </Stack>
                </Grid>
              </Grid>
            </Box>
          </Stack>
        </Stack>

        {/* Share Dialog */}
        <Dialog
          open={shareDialogOpen}
          onClose={() => setShareDialogOpen?.(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Share color="primary" />
            Share Task
          </DialogTitle>
          <Box sx={{ p: 3 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Share this task with others by copying the link below. Anyone with this link can view
              the task details.
            </Typography>
            <TextField
              fullWidth
              value={shareLink}
              variant="outlined"
              size="small"
              InputProps={{
                readOnly: true,
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title={linkCopied ? 'Copied!' : 'Copy link'}>
                      <IconButton
                        onClick={handleCopyLink}
                        edge="end"
                        color={linkCopied ? 'success' : 'primary'}
                      >
                        <ContentCopy />
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />
            <Alert severity="info" sx={{ mb: 2 }}>
              <AlertTitle>Note</AlertTitle>
              This link will open the task in full-page view, not in a dialog. Make sure the
              recipient has access to view this task.
            </Alert>
          </Box>
          <DialogActions>
            <Button onClick={() => setShareDialogOpen?.(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Box>
  );
};

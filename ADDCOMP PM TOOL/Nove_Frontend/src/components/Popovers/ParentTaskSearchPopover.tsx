import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  IconButton,
  Popover,
  Stack,
  Typography,
  TextField,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  CircularProgress,
  useTheme,
  Divider,
  Chip,
  Avatar,
  AvatarGroup,
  Tooltip,
  Paper,
} from '@mui/material';
import { Search, Close, Assignment, ExpandMore, OpenInNew } from '@mui/icons-material';
import { debounce } from 'lodash';
import { useBillingCompanyContext } from '../../providers';

import { getRandomColors } from '../../helpers/getRandomColors';
import { getBothInitials } from '../../helpers/formatText';
import { ITaskListItem } from 'src/redux';
import axios_base_api from 'src/utils/axios-base-api';

interface IParentTaskSearchPopoverProps {
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  value: {
    parent_uuid: string;
    project_name?: string;
    project_uuid?: string;
  } | null;
  onSelect: (task: ITaskListItem | null) => void;
  error?: boolean;
  currentTaskUuid?: string; // Add current task UUID to filter it out
}

export const ParentTaskSearchPopover: React.FC<IParentTaskSearchPopoverProps> = ({
  label,
  placeholder = 'Select parent task',
  disabled = false,
  value,
  onSelect,
  error,
  currentTaskUuid,
}) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { company } = useBillingCompanyContext();

  const [tasks, setTasks] = useState<ITaskListItem[]>([]);
  const [search, setSearch] = useState('');
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const iconButtonRef = useRef<HTMLButtonElement>(null);
  const placeholderRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);
  const [selectedTask, setSelectedTask] = useState<ITaskListItem | null>(null);
  const open = Boolean(anchorEl);
  const searchCache = useRef<Map<string, { tasks: ITaskListItem[]; totalRecords: number }>>(
    new Map()
  );
  const listRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!disabled) {
      // Use icon button ref if task is selected, otherwise use placeholder ref
      const anchorElement =
        selectedTask?.task_uuid || value?.parent_uuid
          ? iconButtonRef.current
          : placeholderRef.current;
      setAnchorEl(anchorElement);
    }
  };

  const handleChipClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (selectedTask?.task_uuid) {
      const baseUrl = window.location.origin;
      // Open TaskView page in new tab
      const taskViewUrl = `${baseUrl}/task/${selectedTask.task_uuid}`;
      window.open(taskViewUrl, '_blank');
    }
  };

  console.log('selectedTask', selectedTask);

  const handleClose = () => {
    setAnchorEl(null);
    setSearch('');
    setPage(1);
    setTasks([]);
    setHasMore(true);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    console.log('Clearing selected task');
    setSelectedTask(null);
    // Only clear parent_uuid, preserve project_name and project_uuid
    onSelect({
      parent_uuid: '',
      project_name: value?.project_name,
      project_uuid: value?.project_uuid,
    } as any);
  };

  const fetchTasks = useCallback(
    debounce(async (searchTerm: string, pageNumber: number = 1, append: boolean = false) => {
      const q = searchTerm.toLowerCase().trim();
      const cacheKey = `${q}_${pageNumber}`;

      // Check cache for first page only
      if (pageNumber === 1 && searchCache.current.has(q)) {
        const cached = searchCache.current.get(q)!;
        setTasks(cached.tasks);
        setTotalRecords(cached.totalRecords);
        setHasMore(cached.tasks?.length < cached.totalRecords);
        return;
      }

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        let query = `pageNo=${pageNumber}&itemPerPage=10`;
        if (company.customer_uuid) {
          query += `&billing_company_uuid=${company.customer_uuid}`;
        }
        if (searchTerm) {
          query += `&columns=title&value=${encodeURIComponent(searchTerm)}`;
        }
        if (value?.project_uuid) {
          query += `&project_uuid=${value.project_uuid}`;
        }

        const res = await axios_base_api.get<{
          data: ITaskListItem[];
          totalRecords: number;
        }>(`/task/get-task-list?${query}`);

        const newTasks = res.data.data;
        const total = res.data.totalRecords;

        if (append) {
          setTasks((prev) => [...prev, ...newTasks]);
        } else {
          setTasks(newTasks);
          // Cache first page results
          if (pageNumber === 1) {
            searchCache.current.set(q, {
              tasks: newTasks,
              totalRecords: total,
            });
          }
        }

        setTotalRecords(total);
        setHasMore(tasks?.length + newTasks?.length < total);
        setPage(pageNumber);
      } catch (err) {
        console.error('Failed to fetch tasks:', err);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    }, 300),
    [company.customer_uuid, tasks?.length, value?.project_uuid]
  );

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
      if (scrollHeight - scrollTop <= clientHeight + 10 && hasMore && !loadingMore) {
        fetchTasks(search, page + 1, true);
      }
    },
    [search, page, hasMore, loadingMore, fetchTasks]
  );

  // Fetch parent task details when value changes
  useEffect(() => {
    const fetchParentTask = async () => {
      if (value?.parent_uuid) {
        try {
          const res = await axios_base_api.get<{ data: ITaskListItem[] }>(
            `/task/get-task-list?task_uuid=${value.parent_uuid}`
          );
          const data: ITaskListItem[] = res.data.data;
          if (data && data?.length > 0) {
            setSelectedTask(data[0]);
          } else {
            setSelectedTask(null);
          }
        } catch (err) {
          console.error('Failed to fetch parent task:', err);
          setSelectedTask(null);
        }
      } else {
        setSelectedTask(null);
      }
    };

    fetchParentTask();
  }, [value?.parent_uuid]);

  useEffect(() => {
    if (open) {
      fetchTasks('');
    }
  }, [open]);

  // Separate effect for focusing search input
  useEffect(() => {
    if (open) {
      console.log('Popover opened, attempting to focus search field');

      // Multiple attempts to focus with increasing delays
      const focusInput = () => {
        console.log('Attempting to focus, ref exists:', !!searchInputRef.current);
        if (searchInputRef.current) {
          console.log('Focusing search input');
          searchInputRef.current.focus();
        } else {
          console.log('Search input ref is null');
        }
      };

      // Try immediately
      focusInput();

      // Try after a short delay
      setTimeout(focusInput, 50);

      // Try after a longer delay as fallback
      setTimeout(focusInput, 200);

      // Try after an even longer delay
      setTimeout(focusInput, 500);
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      setPage(1);
      setTasks([]);
      setHasMore(true);
      fetchTasks(search);
    }
  }, [search]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'NOT_ASSIGNED':
        return 'default';
      case 'ASSIGNED':
        return 'info';
      case 'WORKING_ON_IT':
        return 'primary';
      case 'STUCK':
        return 'error';
      case 'DONE':
        return 'success';
      case 'CANCELLED':
        return 'default';
      // Old status values for backward compatibility
      case 'TODO':
        return 'default';
      case 'PROGRESS':
        return 'primary';
      case 'COMPLETED':
        return 'success';
      case 'HOLD':
        return 'warning';
      case 'QC':
        return 'info';
      case 'DEPLOYED':
        return 'success';
      case 'READY_TO_PUBLISH':
        return 'secondary';
      default:
        return 'default';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH':
        return 'error';
      case 'MEDIUM':
        return 'warning';
      case 'LOW':
        return 'success';
      default:
        return 'default';
    }
  };

  return (
    <>
      {/* Trigger Box */}
      <Stack
        width="100%"
        direction="row"
        alignItems="center"
        justifyContent="flex-end"
        sx={{
          backgroundColor: value ? 'transparent' : theme.palette.grey[200],
          borderRadius: 1,
          minHeight: 36,
          userSelect: 'none',
          border: error ? `1px solid ${theme.palette.error.main}` : '1px solid transparent',
        }}
      >
        {selectedTask?.task_uuid || value?.parent_uuid ? (
          <>
            <IconButton
              ref={iconButtonRef}
              size="small"
              onClick={handleClick}
              sx={{
                p: 0.5,
                ml: 0.5,
                color: theme.palette.primary.main,
                '&:hover': {
                  backgroundColor: theme.palette.action.hover,
                },
              }}
            >
              <ExpandMore fontSize="medium" />
            </IconButton>
            <Tooltip
              title={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <OpenInNew sx={{ fontSize: '0.875rem' }} />
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    Open task in new tab
                  </Typography>
                </Box>
              }
              arrow
              placement="top"
              enterDelay={300}
              leaveDelay={200}
              PopperProps={{
                sx: {
                  '& .MuiTooltip-tooltip': {
                    backgroundColor: '#1f2937',
                    color: 'white',
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    padding: '8px 12px',
                    borderRadius: '8px',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(8px)',
                  },
                  '& .MuiTooltip-arrow': {
                    color: '#1f2937',
                    '&::before': {
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                    },
                  },
                },
              }}
            >
              <Chip
                label={selectedTask?.title || 'Loading...'}
                size="small"
                onClick={handleChipClick}
                // icon={<OpenInNew sx={{ fontSize: "0.9rem", color: "white" }} />}
                sx={{
                  backgroundColor: '#be9ff4ff', // Purple background
                  color: 'white',
                  fontWeight: 500,
                  // width: "100%",
                  fontSize: '0.9rem',
                  height: '24px',
                  cursor: 'pointer',
                  '&:hover': {
                    backgroundColor: '#ad89e7ff', // Darker purple on hover
                    // textUnderlineOffset: "3px",
                    textDecoration: 'underline',
                  },
                  '& .MuiChip-label': {
                    padding: '0 8px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    maxWidth: '200px',
                  },
                  // "& .MuiChip-icon": {
                  //   margin: "0 4px 0 0",
                  // },
                }}
              />
            </Tooltip>

            {/* <IconButton
              size="small"
              onClick={handleClear}
              onMouseDown={(e) => e.stopPropagation()}
              sx={{ 
                p: 0.25, 
                ml: 0.5,
                color: theme.palette.grey[600],
                "&:hover": {
                  backgroundColor: theme.palette.action.hover,
                },
              }}
            >
              <Close fontSize="small" />
            </IconButton> */}
          </>
        ) : (
          <Stack
            ref={placeholderRef}
            onClick={handleClick}
            sx={{
              backgroundColor: theme.palette.grey[200],
              borderRadius: '5px',
              p: 1,
              width: '100%',
              cursor: 'pointer',
            }}
          >
            <Typography variant="body2" color="textSecondary">
              {placeholder}
            </Typography>
          </Stack>
        )}
      </Stack>

      {/* Popover with search and list */}
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        TransitionProps={{
          onEntered: () => {
            // Focus search input after popover animation completes
            setTimeout(() => {
              console.log('Transition onEntered - attempting focus');
              if (searchInputRef.current) {
                console.log('Focusing via onEntered');
                searchInputRef.current.focus();
              } else {
                console.log('Ref is null in onEntered');
              }
            }, 100);
          },
        }}
        PaperProps={{
          sx: {
            mt: 1.5,
            width: 400,
            maxWidth: '90vw',
            maxHeight: '70vh',
            borderRadius: 2,
            boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.08)',
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
          },
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <TextField
            ref={searchInputRef}
            fullWidth
            size="small"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus={open}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ fontSize: 20, color: 'text.secondary' }} />
                </InputAdornment>
              ),
              endAdornment: loading && <CircularProgress color="inherit" size={18} />,
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '999px',
                fontSize: 14,
              },
            }}
          />
        </Box>

        <Divider />

        <Box
          ref={listRef}
          sx={{
            maxHeight: 300,
            overflow: 'auto',
            py: 0,
            '&::-webkit-scrollbar': {
              width: '6px',
            },
            '&::-webkit-scrollbar-track': {
              background: '#f1f1f1',
            },
            '&::-webkit-scrollbar-thumb': {
              background: '#c1c1c1',
              borderRadius: '3px',
            },
          }}
          onScroll={handleScroll}
        >
          <List sx={{ py: 0 }}>
            {(Array.isArray(tasks) ? tasks : [])
              .filter((task) => !currentTaskUuid || task.task_uuid !== currentTaskUuid)
              ?.map((task) => (
                <ListItem key={task.task_uuid} disablePadding>
                  <ListItemButton
                    onClick={() => {
                      console.log('Task selected:', task.title, task.task_uuid);
                      setSelectedTask(task);
                      onSelect(task);
                      handleClose();
                    }}
                    sx={{
                      px: 2,
                      py: 1.5,
                      '&:hover': {
                        bgcolor: 'action.hover',
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <Assignment sx={{ fontSize: 20, color: 'text.secondary' }} />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: 500,
                            mb: 0.5,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {task.title}
                        </Typography>
                      }
                      secondary={
                        <Box
                          sx={{
                            display: 'flex',
                            gap: 1,
                            alignItems: 'center',
                            flexWrap: 'wrap',
                          }}
                        >
                          <Chip
                            label={task.status}
                            size="small"
                            color={getStatusColor(task.status) as any}
                            sx={{ fontSize: '0.7rem', height: 18 }}
                          />
                          <Chip
                            label={task.priority}
                            size="small"
                            color={getPriorityColor(task.priority) as any}
                            sx={{ fontSize: '0.7rem', height: 18 }}
                          />
                          {task.assignee && task.assignee?.length > 0 && (
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.5,
                              }}
                            >
                              {task.assignee?.length === 1 ? (
                                <Box
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 0.5,
                                  }}
                                >
                                  <Avatar
                                    sx={{
                                      width: 20,
                                      height: 20,
                                      fontSize: '0.7rem',
                                      bgcolor: getRandomColors(task.assignee[0].assignee_name),
                                    }}
                                  >
                                    {getBothInitials(task.assignee[0].assignee_name)}
                                  </Avatar>
                                  <Typography variant="caption" color="text.secondary">
                                    {task.assignee[0].assignee_name}
                                  </Typography>
                                </Box>
                              ) : (
                                <Box
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 0.5,
                                  }}
                                >
                                  <Tooltip
                                    title={
                                      <Box>
                                        {task.assignee?.map((assignee, index) => (
                                          <Typography key={index} variant="caption" display="block">
                                            {assignee.assignee_name}
                                          </Typography>
                                        ))}
                                      </Box>
                                    }
                                    arrow
                                    placement="top"
                                  >
                                    <AvatarGroup
                                      max={3}
                                      sx={{
                                        '& .MuiAvatar-root': {
                                          width: 20,
                                          height: 20,
                                          fontSize: '0.7rem',
                                        },
                                      }}
                                    >
                                      {task.assignee?.map((assignee, index) => (
                                        <Avatar
                                          key={index}
                                          sx={{
                                            width: 20,
                                            height: 20,
                                            fontSize: '0.7rem',
                                            bgcolor: getRandomColors(assignee.assignee_name),
                                          }}
                                        >
                                          {getBothInitials(assignee.assignee_name)}
                                        </Avatar>
                                      ))}
                                    </AvatarGroup>
                                  </Tooltip>
                                  <Typography variant="caption" color="text.secondary">
                                    {task.assignee?.length} assignee
                                    {task.assignee?.length > 1 ? 's' : ''}
                                  </Typography>
                                </Box>
                              )}
                            </Box>
                          )}
                        </Box>
                      }
                    />
                  </ListItemButton>
                </ListItem>
              ))}

            {loadingMore && (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                <CircularProgress size={20} />
              </Box>
            )}

            {!loading && tasks?.length === 0 && (
              <Box p={2}>
                <Typography variant="body2" color="textSecondary" textAlign="center">
                  No tasks found
                </Typography>
              </Box>
            )}

            {!hasMore && tasks?.length > 0 && (
              <Box p={1}>
                <Typography
                  variant="caption"
                  color="textSecondary"
                  textAlign="center"
                  display="block"
                >
                  No more tasks to load
                </Typography>
              </Box>
            )}
          </List>
        </Box>
      </Popover>
    </>
  );
};

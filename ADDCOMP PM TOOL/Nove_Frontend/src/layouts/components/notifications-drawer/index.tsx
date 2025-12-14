import type { IconButtonProps } from '@mui/material/IconButton';

import { m } from 'framer-motion';
import { useState, useCallback, useEffect, useMemo } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Badge from '@mui/material/Badge';
import Drawer from '@mui/material/Drawer';
import Button from '@mui/material/Button';
import SvgIcon from '@mui/material/SvgIcon';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import Avatar from '@mui/material/Avatar';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { useBoolean } from 'src/hooks/use-boolean';

import { Iconify } from 'src/components/iconify';
import { varHover } from 'src/components/animate';
import { Scrollbar } from 'src/components/scrollbar';

import type { NotificationItemProps } from './notification-item';
import { useSocketContext } from 'src/providers';
import { ChatNotification } from './ChatNotification';
import { openProjectService } from 'src/services/openProjectService';
import { useAuthContext } from 'src/auth/hooks';
import { fToNow, fDateTime } from 'src/utils/format-time';

// ----------------------------------------------------------------------

interface ApprovalNotification {
  notification_uuid: string;
  event_type: string;
  title: string;
  message: string;
  data: any;
  is_read: boolean;
  created_at: string;
}

// ----------------------------------------------------------------------

export type NotificationsDrawerProps = IconButtonProps & {
  data?: NotificationItemProps[];
};

export function NotificationsDrawer({ data = [], sx, ...other }: NotificationsDrawerProps) {
  const drawer = useBoolean();

  const { notifications: chatNotifications, approvalNotifications: socketApprovalNotifications = [] } = useSocketContext();
  const { user: currentUser } = useAuthContext();
  
  const [fetchedNotifications, setFetchedNotifications] = useState<ApprovalNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<ApprovalNotification | null>(null);
  const detailDialog = useBoolean();

  const approvalNotifications = useMemo(() => {
    // CRITICAL: Fetched notifications have the most up-to-date read state (from server)
    // Socket notifications are only used for NEW items not yet in fetched list
    // Order: fetched first (priority), then socket (only if not already in fetched)
    const allNotifications = [...fetchedNotifications, ...(socketApprovalNotifications || [])];
    const uniqueMap = new Map<string, ApprovalNotification>();
    allNotifications.forEach(n => {
      if (!uniqueMap.has(n.notification_uuid)) {
        uniqueMap.set(n.notification_uuid, n);
      }
    });
    return Array.from(uniqueMap.values()).sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [socketApprovalNotifications, fetchedNotifications]);

  const fetchApprovalNotifications = useCallback(async () => {
    if (!currentUser?.user_uuid) return;
    
    setLoading(true);
    try {
      const response = await openProjectService.getNotifications(currentUser.user_uuid, {
        limit: 20,
        unreadOnly: false
      });
      if (response.success && response.data?.notifications) {
        setFetchedNotifications(response.data.notifications);
      }
    } catch (error) {
      console.error('Failed to fetch approval notifications:', error);
    } finally {
      setLoading(false);
    }
  }, [currentUser?.user_uuid]);

  useEffect(() => {
    if (drawer.value && currentUser?.user_uuid) {
      fetchApprovalNotifications();
    }
  }, [drawer.value, currentUser?.user_uuid, fetchApprovalNotifications]);

  const chatUnread = chatNotifications.filter((item) => !item.is_read).length;
  const approvalUnread = approvalNotifications.filter((item) => !item.is_read).length;
  const totalUnRead = chatUnread + approvalUnread;

  const handleMarkAllAsRead = async () => {
    if (!currentUser?.user_uuid || approvalNotifications.length === 0) return;
    
    const unreadNotifications = approvalNotifications.filter(n => !n.is_read);
    const unreadIds = unreadNotifications.map(n => n.notification_uuid);
    
    if (unreadIds.length > 0) {
      try {
        await openProjectService.markNotificationsRead(currentUser.user_uuid, unreadIds);
        // Update all existing notifications and add any socket-only notifications to fetched state
        setFetchedNotifications(prev => {
          const existingIds = new Set(prev.map(n => n.notification_uuid));
          const socketOnlyNotifications = unreadNotifications
            .filter(n => !existingIds.has(n.notification_uuid))
            .map(n => ({ ...n, is_read: true }));
          const updatedExisting = prev.map(n => ({ ...n, is_read: true }));
          return [...socketOnlyNotifications, ...updatedExisting];
        });
      } catch (error) {
        console.error('Failed to mark notifications as read:', error);
      }
    }
  };

  const getNotificationIcon = (eventType: string) => {
    switch (eventType) {
      case 'approval_requested':
        return 'solar:clock-circle-bold';
      case 'approval_granted':
        return 'solar:check-circle-bold';
      case 'approval_rejected':
        return 'solar:close-circle-bold';
      case 'assignment_completed':
        return 'solar:user-check-bold';
      default:
        return 'solar:bell-bold';
    }
  };

  const getNotificationColor = (eventType: string): 'warning' | 'success' | 'error' | 'info' => {
    switch (eventType) {
      case 'approval_requested':
        return 'warning';
      case 'approval_granted':
        return 'success';
      case 'approval_rejected':
        return 'error';
      default:
        return 'info';
    }
  };

  const handleNotificationClick = async (notification: ApprovalNotification) => {
    setSelectedNotification(notification);
    detailDialog.onTrue();
    
    if (!notification.is_read && currentUser?.user_uuid) {
      try {
        await openProjectService.markNotificationsRead(currentUser.user_uuid, [notification.notification_uuid]);
        // Update or add the notification to fetchedNotifications with is_read=true
        // This ensures socket notifications get added to fetched state with correct read status
        setFetchedNotifications(prev => {
          const exists = prev.some(n => n.notification_uuid === notification.notification_uuid);
          if (exists) {
            return prev.map(n => n.notification_uuid === notification.notification_uuid ? { ...n, is_read: true } : n);
          } else {
            // Add socket notification to fetched list with read state
            return [{ ...notification, is_read: true }, ...prev];
          }
        });
      } catch (error) {
        console.error('Failed to mark notification as read:', error);
      }
    }
  };

  const getEventTypeLabel = (eventType: string): string => {
    switch (eventType) {
      case 'approval_requested':
        return 'Approval Requested';
      case 'approval_granted':
        return 'Approval Granted';
      case 'approval_rejected':
        return 'Approval Rejected';
      case 'assignment_completed':
        return 'Assignment Completed';
      default:
        return eventType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    }
  };

  const renderHead = (
    <Stack direction="row" alignItems="center" sx={{ py: 2, pl: 2.5, pr: 1, minHeight: 68 }}>
      <Typography variant="h6" sx={{ flexGrow: 1 }}>
        Notifications
      </Typography>

      {!!totalUnRead && (
        <Tooltip title="Mark all as read">
          <IconButton color="primary" onClick={handleMarkAllAsRead}>
            <Iconify icon="eva:done-all-fill" />
          </IconButton>
        </Tooltip>
      )}

      <IconButton onClick={drawer.onFalse} sx={{ display: { xs: 'inline-flex', sm: 'none' } }}>
        <Iconify icon="mingcute:close-line" />
      </IconButton>

      <IconButton onClick={fetchApprovalNotifications}>
        <Iconify icon="solar:refresh-bold" />
      </IconButton>
    </Stack>
  );

  const renderApprovalNotifications = approvalNotifications.length > 0 && (
    <>
      <Typography variant="subtitle2" sx={{ px: 2.5, py: 1, color: 'text.secondary' }}>
        Approvals & Tasks
      </Typography>
      {approvalNotifications.map((notification) => (
        <ListItemButton
          key={notification.notification_uuid}
          onClick={() => handleNotificationClick(notification)}
          sx={{
            py: 1.5,
            px: 2.5,
            ...(!notification.is_read && {
              bgcolor: 'action.selected',
            }),
          }}
        >
          <ListItemAvatar>
            <Avatar sx={{ bgcolor: `${getNotificationColor(notification.event_type)}.lighter` }}>
              <Iconify 
                icon={getNotificationIcon(notification.event_type)} 
                color={`${getNotificationColor(notification.event_type)}.main`}
              />
            </Avatar>
          </ListItemAvatar>
          <ListItemText
            primary={
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography variant="subtitle2" noWrap>
                  {notification.title}
                </Typography>
                {!notification.is_read && (
                  <Chip size="small" label="New" color="error" sx={{ height: 20 }} />
                )}
              </Stack>
            }
            secondary={
              <Stack component="span">
                <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
                  {notification.message}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                  {fToNow(notification.created_at)}
                </Typography>
              </Stack>
            }
          />
        </ListItemButton>
      ))}
      <Divider sx={{ my: 1 }} />
    </>
  );

  const renderChatNotifications = chatNotifications.length > 0 && (
    <>
      <Typography variant="subtitle2" sx={{ px: 2.5, py: 1, color: 'text.secondary' }}>
        Messages
      </Typography>
      {chatNotifications.map((notification) => (
        <Box component="li" key={notification.messages_unique_id} sx={{ display: 'flex', listStyle: 'none' }}>
          <ChatNotification notification={notification} />
        </Box>
      ))}
    </>
  );

  const renderEmptyState = chatNotifications.length === 0 && approvalNotifications.length === 0 && !loading && (
    <Stack alignItems="center" justifyContent="center" sx={{ py: 8 }}>
      <Iconify icon="solar:bell-off-bold-duotone" sx={{ width: 64, height: 64, color: 'text.disabled', mb: 2 }} />
      <Typography variant="body2" color="text.secondary">
        No notifications yet
      </Typography>
    </Stack>
  );

  const renderList = (
    <Scrollbar>
      <Box component="ul" sx={{ p: 0, m: 0 }}>
        {renderApprovalNotifications}
        {renderChatNotifications}
        {renderEmptyState}
      </Box>
    </Scrollbar>
  );

  return (
    <>
      <IconButton
        component={m.button}
        whileTap="tap"
        whileHover="hover"
        variants={varHover(1.05)}
        onClick={drawer.onTrue}
        sx={sx}
        {...other}
      >
        <Badge badgeContent={totalUnRead} color="error">
          <SvgIcon>
            <path
              fill="currentColor"
              d="M18.75 9v.704c0 .845.24 1.671.692 2.374l1.108 1.723c1.011 1.574.239 3.713-1.52 4.21a25.794 25.794 0 0 1-14.06 0c-1.759-.497-2.531-2.636-1.52-4.21l1.108-1.723a4.393 4.393 0 0 0 .693-2.374V9c0-3.866 3.022-7 6.749-7s6.75 3.134 6.75 7"
              opacity="0.5"
            />
            <path
              fill="currentColor"
              d="M12.75 6a.75.75 0 0 0-1.5 0v4a.75.75 0 0 0 1.5 0zM7.243 18.545a5.002 5.002 0 0 0 9.513 0c-3.145.59-6.367.59-9.513 0"
            />
          </SvgIcon>
        </Badge>
      </IconButton>

      <Drawer
        open={drawer.value}
        onClose={drawer.onFalse}
        anchor="right"
        slotProps={{ backdrop: { invisible: true } }}
        PaperProps={{ sx: { width: 1, maxWidth: 420 } }}
      >
        {renderHead}

        {renderList}

        <Box sx={{ p: 1 }}>
          <Button fullWidth size="large">
            View all
          </Button>
        </Box>
      </Drawer>

      <Dialog
        open={detailDialog.value}
        onClose={detailDialog.onFalse}
        maxWidth="sm"
        fullWidth
      >
        {selectedNotification && (
          <>
            <DialogTitle>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Avatar sx={{ bgcolor: `${getNotificationColor(selectedNotification.event_type)}.lighter`, width: 48, height: 48 }}>
                  <Iconify 
                    icon={getNotificationIcon(selectedNotification.event_type)} 
                    color={`${getNotificationColor(selectedNotification.event_type)}.main`}
                    width={28}
                  />
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h6">{selectedNotification.title}</Typography>
                  <Chip 
                    size="small" 
                    label={getEventTypeLabel(selectedNotification.event_type)} 
                    color={getNotificationColor(selectedNotification.event_type)}
                    sx={{ mt: 0.5 }}
                  />
                </Box>
                <IconButton onClick={detailDialog.onFalse} sx={{ alignSelf: 'flex-start' }}>
                  <Iconify icon="mingcute:close-line" />
                </IconButton>
              </Stack>
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Message
                  </Typography>
                  <Typography variant="body1">
                    {selectedNotification.message}
                  </Typography>
                </Box>
                
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Date & Time
                  </Typography>
                  <Typography variant="body2">
                    {fDateTime(selectedNotification.created_at)}
                  </Typography>
                  <Typography variant="caption" color="text.disabled">
                    {fToNow(selectedNotification.created_at)}
                  </Typography>
                </Box>

                {selectedNotification.data && Object.keys(selectedNotification.data).length > 0 && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Details
                    </Typography>
                    <Stack spacing={1}>
                      {selectedNotification.data.work_package_subject && (
                        <Stack direction="row" spacing={1}>
                          <Typography variant="body2" color="text.secondary" sx={{ minWidth: 120 }}>
                            Work Package:
                          </Typography>
                          <Typography variant="body2">
                            {selectedNotification.data.work_package_subject}
                          </Typography>
                        </Stack>
                      )}
                      {selectedNotification.data.project_name && (
                        <Stack direction="row" spacing={1}>
                          <Typography variant="body2" color="text.secondary" sx={{ minWidth: 120 }}>
                            Project:
                          </Typography>
                          <Typography variant="body2">
                            {selectedNotification.data.project_name}
                          </Typography>
                        </Stack>
                      )}
                      {selectedNotification.data.assignee_name && (
                        <Stack direction="row" spacing={1}>
                          <Typography variant="body2" color="text.secondary" sx={{ minWidth: 120 }}>
                            Assignee:
                          </Typography>
                          <Typography variant="body2">
                            {selectedNotification.data.assignee_name}
                          </Typography>
                        </Stack>
                      )}
                      {selectedNotification.data.requester_name && (
                        <Stack direction="row" spacing={1}>
                          <Typography variant="body2" color="text.secondary" sx={{ minWidth: 120 }}>
                            Requested By:
                          </Typography>
                          <Typography variant="body2">
                            {selectedNotification.data.requester_name}
                          </Typography>
                        </Stack>
                      )}
                      {selectedNotification.data.reason && (
                        <Stack direction="row" spacing={1}>
                          <Typography variant="body2" color="text.secondary" sx={{ minWidth: 120 }}>
                            Reason:
                          </Typography>
                          <Typography variant="body2">
                            {selectedNotification.data.reason}
                          </Typography>
                        </Stack>
                      )}
                    </Stack>
                  </Box>
                )}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button variant="outlined" color="inherit" onClick={detailDialog.onFalse}>
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </>
  );
}

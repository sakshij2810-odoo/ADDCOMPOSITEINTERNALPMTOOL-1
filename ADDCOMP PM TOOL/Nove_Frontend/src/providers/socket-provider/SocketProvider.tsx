import React, { useEffect, useState, useCallback } from 'react';
import { ISocket } from './SocketProvider.types';
import { SocketContext } from './SocketProvider.context';
import { initializeSocket } from './SocketProvider.utils';
import { useAuthContext } from 'src/auth/hooks';
import { useChatNotifications } from './SocketProvider.hooks';
import { useSnackbar } from 'notistack';

interface ApprovalNotification {
  notification_uuid: string;
  event_type: string;
  title: string;
  message: string;
  data: any;
  is_read: boolean;
  created_at: string;
}

export const SocketProvider: React.FC<{ children: React.ReactNode }> = (props) => {
  const [appSocket, setAppSocket] = useState<ISocket>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [approvalNotifications, setApprovalNotifications] = useState<ApprovalNotification[]>([]);
  const { enqueueSnackbar } = useSnackbar();
  const {
    user: { user_uuid },
  } = useAuthContext();

  useEffect(() => {
    if (!user_uuid) {
      console.log('⏸️ No user_uuid, skipping socket initialization');
      return;
    }

    console.log('🔄 Initializing socket for user:', user_uuid);
    setIsConnecting(true);
    setConnectionError(null);

    const newSocket = initializeSocket(user_uuid);

    newSocket.on('connect', () => {
      console.log('✅ Socket connected:', newSocket.id);
      setAppSocket(newSocket);
      setIsConnecting(false);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason);
      setAppSocket(null);
      setIsConnecting(false);
    });

    newSocket.on('connect_error', (err) => {
      console.error('⚠️ Socket connection error:', err.message);
      setConnectionError(err.message);
      setIsConnecting(false);
      setAppSocket(null);
    });

    // Cleanup function
    return () => {
      console.log('🧹 Cleaning up socket connection');
      newSocket.off('connect');
      newSocket.off('disconnect');
      newSocket.off('connect_error');
      newSocket.disconnect();
      setAppSocket(null);
      setIsConnecting(false);
    };
  }, [user_uuid]);

  useEffect(() => {
    if (!appSocket || !user_uuid) return;

    appSocket.emit('join-user-room', user_uuid);
    console.log('🔔 [SOCKET] Joined user notification room:', user_uuid);

    const handleNewNotification = (notification: ApprovalNotification) => {
      console.log('🔔 [SOCKET] Received new notification:', notification);
      setApprovalNotifications(prev => [notification, ...prev]);
      
      enqueueSnackbar(notification.title, {
        variant: notification.event_type === 'approval_rejected' ? 'error' : 
                 notification.event_type === 'approval_accepted' ? 'success' : 'info',
        autoHideDuration: 5000,
      });
    };

    appSocket.on('notification:new', handleNewNotification);

    return () => {
      appSocket.emit('leave-user-room', user_uuid);
      appSocket.off('notification:new', handleNewNotification);
    };
  }, [appSocket, user_uuid, enqueueSnackbar]);

  const chatHookValues = useChatNotifications(appSocket);

  const clearApprovalNotification = useCallback((notificationUuid: string) => {
    setApprovalNotifications(prev => prev.filter(n => n.notification_uuid !== notificationUuid));
  }, []);

  const clearAllApprovalNotifications = useCallback(() => {
    setApprovalNotifications([]);
  }, []);

  console.log('🔌 Socket state:', {
    user_uuid,
    appSocket: appSocket?.id || 'null',
    isConnecting,
    connectionError,
    connected: appSocket?.connected || false,
  });

  return (
    <SocketContext.Provider
      value={{
        socket: appSocket,
        ...chatHookValues,
        approvalNotifications,
        clearApprovalNotification,
        clearAllApprovalNotifications,
      }}
    >
      {props.children}
    </SocketContext.Provider>
  );
};

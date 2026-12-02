import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { notificationsApi } from '@/api/notificationsApi';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const { user, loading: authLoading } = useAuth();
  const [retryCount, setRetryCount] = useState(0);
  const [isTabVisible, setIsTabVisible] = useState(!document.hidden);
  const [hasFetchedOnMount, setHasFetchedOnMount] = useState(false);
  const MAX_RETRIES = 3;
  const userRef = useRef(user);
  const retryCountRef = useRef(0);
  const fetchNotificationsRef = useRef(null);
  const notificationsRef = useRef(notifications);

  userRef.current = user;
  notificationsRef.current = notifications;

// Helper: Generate title from type
const generateTitle = (notification) => {
  // ✅ For MESSAGE/ANNOUNCEMENT types, use the title field from backend
  if (notification.type === 'MESSAGE' || notification.type === 'ANNOUNCEMENT') {
    return notification.title || 'Message';
  }
  
  // For other types, use default titles
  const titles = {
    'TASK_ASSIGNED': 'New Task Assignment',
    'TASK_RESPONSE': 'Task Response',
    'EVENT_INVITE': 'Event Invitation',
    'EVENT_REMINDER': '⏰ Event Reminder',        // ✅ NEW
    'TASK_REMINDER': '⏰ Task Reminder',          // ✅ NEW
    'EVENT_STARTING': '🔴 Event Starting Now!',  // ✅ NEW
  };
  return titles[notification.type] || 'Notification';
};

// Helper: Generate action URL
const generateActionUrl = (type, relatedId) => {
  const routes = {
    'TASK_ASSIGNED': `/tasks/${relatedId}`,
    'TASK_RESPONSE': `/tasks/${relatedId}`,
    'TASK_REMINDER': `/tasks/${relatedId}`,
    'EVENT_INVITE': `/events/${relatedId}`,
    'EVENT_REMINDER': `/events/${relatedId}`,
    'EVENT_STARTING': `/events/${relatedId}`,
    'ANNOUNCEMENT': null,
  };
  if (type === 'MESSAGE') {
    return relatedId ? `/chat/${relatedId}` : null;
  }
  return relatedId ? routes[type] : null;
};

// ✅ Helper: Strip HTML tags for display
const stripHtml = (html) => {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
};

// ✅ Fetch notifications - Update transformation
const fetchNotifications = useCallback(async () => {
  const currentUser = userRef.current;
  if (!currentUser || currentUser.isPlatformAdmin) {
    return;
  }

  try {
    setNotifLoading(true);
    const response = await notificationsApi.getNotifications();
    
    if (response.success) {
      const transformed = (response.data || []).map(notif => ({
        id: notif._id,
        type: notif.type,
        title: generateTitle(notif), // ✅ Pass full notif object
        message: notif.type === 'MESSAGE' || notif.type === 'ANNOUNCEMENT' 
          ? stripHtml(notif.message) // ✅ Strip HTML for messages
          : notif.message,
        isRead: notif.isRead,
        relatedId: notif.relatedId,
        createdAt: notif.createdAt,
        timestamp: notif.createdAt,
        actionUrl: generateActionUrl(notif.type, notif.relatedId),
        priority: notif.priority || 'normal', // ✅ Add priority
        metadata: notif.metadata || {}, // ✅ Add metadata
        isSystem: false,
        actor: null,
      }));
      
      setNotifications(transformed);
      setUnreadCount(response.unreadCount);
      retryCountRef.current = 0;
      setRetryCount(0);
    }
  } catch (error) {
    console.error('Failed to fetch notifications:', error);
    
    const serverMessage = error?.response?.data?.message || '';
    const isAuthError =
      error?.response?.status === 401 ||
      error?.response?.status === 403 ||
      error?.message?.includes('auth token') ||
      serverMessage.includes('Access denied') ||
      serverMessage.includes('token');
    
    if (currentUser && retryCountRef.current < MAX_RETRIES && !isAuthError) {
      const nextRetry = retryCountRef.current + 1;
      retryCountRef.current = nextRetry;
      setRetryCount(nextRetry);
      const retryDelay = Math.min(2000 * Math.pow(2, retryCountRef.current - 1), 10000);
      
      setTimeout(() => {
        fetchNotificationsRef.current?.();
      }, retryDelay);
    }
  } finally {
    setNotifLoading(false);
  }
}, []);

fetchNotificationsRef.current = fetchNotifications;

  // Mark single notification as read
  const markAsRead = useCallback(async (notificationId) => {
    try {
      await notificationsApi.markAsRead(notificationId);
      
      setNotifications(prev =>
        prev.map(n => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark as read:', error);
      toast.error('Failed to mark notification as read');
    }
  }, []);

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    try {
      await notificationsApi.markAllAsRead();
      
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      
      toast.success('All notifications marked as read');
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      toast.error('Failed to mark all notifications as read');
    }
  }, []);

  // Delete notification
  const deleteNotification = useCallback(async (notificationId) => {
    try {
      await notificationsApi.deleteNotification(notificationId);
      
      const wasUnread = notificationsRef.current.find(n => n.id === notificationId)?.isRead === false;
      
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      if (wasUnread) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
      
      toast.success('Notification deleted');
    } catch (error) {
      console.error('Failed to delete notification:', error);
      toast.error('Failed to delete notification');
    }
  }, []);

  // Bulk mark as read
  const bulkMarkAsRead = useCallback(async (notificationIds) => {
    try {
      await Promise.all(notificationIds.map(id => notificationsApi.markAsRead(id)));
      
      const markedCount = notificationsRef.current.filter(
        n => notificationIds.includes(n.id) && !n.isRead
      ).length;
      
      setNotifications(prev =>
        prev.map(n =>
          notificationIds.includes(n.id) ? { ...n, isRead: true } : n
        )
      );
      
      setUnreadCount(prev => Math.max(0, prev - markedCount));
      
      toast.success(`${notificationIds.length} notifications marked as read`);
    } catch (error) {
      console.error('Failed to bulk mark as read:', error);
      toast.error('Failed to mark notifications as read');
    }
  }, []);

  // Bulk delete
  const bulkDeleteNotifications = useCallback(async (notificationIds) => {
    try {
      await Promise.all(notificationIds.map(id => notificationsApi.deleteNotification(id)));
      
      const deletedUnreadCount = notificationsRef.current.filter(
        n => notificationIds.includes(n.id) && !n.isRead
      ).length;
      
      setNotifications(prev => prev.filter(n => !notificationIds.includes(n.id)));
      setUnreadCount(prev => Math.max(0, prev - deletedUnreadCount));
      
      toast.success(`${notificationIds.length} notifications deleted`);
    } catch (error) {
      console.error('Failed to bulk delete:', error);
      toast.error('Failed to delete notifications');
    }
  }, []);

  // Settings persisted to localStorage (backend doesn't support this yet)
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('notificationSettings');
      return saved ? { sound: true, desktop: true, email: true, ...JSON.parse(saved) } : { sound: true, desktop: true, email: true };
    } catch {
      return { sound: true, desktop: true, email: true };
    }
  });

  const updateSettings = useCallback(async (newSettings) => {
    setSettings(newSettings);
    try {
      localStorage.setItem('notificationSettings', JSON.stringify(newSettings));
    } catch {
      // storage unavailable — settings remain in-memory only
    }
  }, []);

  const getSettings = useCallback(() => settings, [settings]);

  // ✅ Effect 1: Fetch on mount when user is available
  useEffect(() => {
    if (!authLoading && user && !hasFetchedOnMount) {
      fetchNotifications();
      setHasFetchedOnMount(true);
    }
    
    // ✅ Reset hasFetchedOnMount when user logs out
    if (!user && hasFetchedOnMount) {
      setHasFetchedOnMount(false);
      setNotifications([]);
      setUnreadCount(0);
      retryCountRef.current = 0;
      setRetryCount(0);
    }
  }, [authLoading, user, hasFetchedOnMount, fetchNotifications]);

  // ✅ Effect 2: Poll every 30 seconds ONLY when logged in and tab is visible
  useEffect(() => {
    // Don't poll if: loading, no user, or tab not visible
    if (authLoading || !user || !isTabVisible) {
      return;
    }

    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000); // 30 seconds

    return () => {
      clearInterval(interval);
    };
  }, [authLoading, user, isTabVisible, fetchNotifications]);

  // ✅ Effect 3: Track tab visibility
  useEffect(() => {
    const handleVisibilityChange = () => {
      const visible = !document.hidden;
      setIsTabVisible(visible);
      
      // ✅ Fetch immediately when tab becomes visible again
      if (visible && user && !authLoading) {
        fetchNotifications();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user, authLoading, fetchNotifications]);

  useEffect(() => {
    const handler = () => {
      if (!authLoading && user) {
        fetchNotifications();
      }
    };

    window.addEventListener('cadence:refresh-notifications', handler);
    return () => window.removeEventListener('cadence:refresh-notifications', handler);
  }, [user, authLoading, fetchNotifications]);

  const value = useMemo(() => ({
    notifications,
    unreadCount,
    loading: notifLoading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    bulkMarkAsRead,
    bulkDeleteNotifications,
    updateSettings,
    getSettings,
  }), [
    notifications,
    unreadCount,
    notifLoading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    bulkMarkAsRead,
    bulkDeleteNotifications,
    updateSettings,
    getSettings,
  ]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { notificationsApi } from '@/api/notificationsApi';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';

const NotificationContext = createContext();

// Default notification preferences — single source of truth shared with
// the NotificationSettings page.
export const DEFAULT_NOTIFICATION_PREFERENCES = {
  email: {
    enabled: true,
    frequency: 'daily',
    dailyTime: '09:00',
    weeklyDay: 'monday',
    types: {
      taskAssignments: true,
      eventInvites: true,
      deadlineReminders: true,
      mentions: false,
      taskCompletions: false,
      systemUpdates: false,
    },
  },
  inApp: {
    taskAssignments: { enabled: true, showBadge: true, playSound: false },
    eventInvites: { enabled: true, showBadge: true, playSound: true },
    deadlineReminders: { enabled: true, showBadge: true, playSound: true, reminderTime: '1day' },
    mentions: { enabled: true, showBadge: true, playSound: false },
    taskCompletions: { enabled: true, onlyAssignedByMe: true },
    systemUpdates: { enabled: false },
  },
  reminders: { defaultTime: '30min', allowOverride: true },
  doNotDisturb: {
    enabled: true,
    startTime: '22:00',
    endTime: '08:00',
    applyWeekdays: true,
    applyWeekends: true,
    mode: 'high_priority',
  },
  advanced: {
    showPreview: true,
    autoMarkRead: false,
    groupSimilar: true,
    retention: '90days',
  },
};

const deepMerge = (defaults, saved) => {
  if (!saved || typeof saved !== 'object') return defaults;
  const result = { ...defaults };
  for (const key of Object.keys(saved)) {
    if (
      saved[key] && typeof saved[key] === 'object' && !Array.isArray(saved[key]) &&
      defaults[key] && typeof defaults[key] === 'object'
    ) {
      result[key] = deepMerge(defaults[key], saved[key]);
    } else {
      result[key] = saved[key];
    }
  }
  return result;
};

// Maps notification/socket event types to preference categories
const TYPE_TO_CATEGORY = {
  TASK_ASSIGNED: 'taskAssignments',
  TASK_RESPONSE: 'taskCompletions',
  EVENT_INVITE: 'eventInvites',
  EVENT_REMINDER: 'deadlineReminders',
  TASK_REMINDER: 'deadlineReminders',
  EVENT_STARTING: 'deadlineReminders',
  MESSAGE: 'mentions',
  ANNOUNCEMENT: 'systemUpdates',
};

const CATEGORY_KEYS = new Set(Object.values(TYPE_TO_CATEGORY));

const categoryForType = (type) => TYPE_TO_CATEGORY[type] || 'systemUpdates';

// Accepts either a notification type (e.g. 'TASK_ASSIGNED') or a category
// key (e.g. 'taskAssignments') and returns the category key.
const resolveCategory = (typeOrCategory) =>
  CATEGORY_KEYS.has(typeOrCategory) ? typeOrCategory : categoryForType(typeOrCategory);

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

// Returns true when the do-not-disturb window is currently active
const isDndWindowActive = (dnd, now = new Date()) => {
  if (!dnd?.enabled) return false;
  const day = now.getDay(); // 0=Sun, 6=Sat
  const isWeekend = day === 0 || day === 6;
  if (isWeekend ? !dnd.applyWeekends : !dnd.applyWeekdays) return false;

  const start = toMinutes(dnd.startTime);
  const end = toMinutes(dnd.endTime);
  if (start === end) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  // Overnight windows (e.g. 22:00 → 08:00) wrap past midnight
  return start < end ? current >= start && current < end : current >= start || current < end;
};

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

  // ---- Notification preferences (backend-persisted, localStorage cache) ----
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = localStorage.getItem('notificationPreferences');
      return deepMerge(
        DEFAULT_NOTIFICATION_PREFERENCES,
        saved ? JSON.parse(saved) : null
      );
    } catch {
      return DEFAULT_NOTIFICATION_PREFERENCES;
    }
  });
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;

  const updatePreferences = useCallback(async (newPreferences) => {
    const merged = deepMerge(DEFAULT_NOTIFICATION_PREFERENCES, newPreferences);
    setPreferences(merged);
    try {
      localStorage.setItem('notificationPreferences', JSON.stringify(merged));
    } catch {
      // storage unavailable — preferences remain in-memory only
    }
    try {
      await notificationsApi.updatePreferences(merged);
      return true;
    } catch (error) {
      console.error('Failed to save notification preferences:', error);
      toast.error('Failed to save notification preferences');
      return false;
    }
  }, []);

  // Load preferences from backend once the user is authenticated
  useEffect(() => {
    const currentUser = userRef.current;
    if (authLoading || !user || user.isPlatformAdmin) return;

    let cancelled = false;
    notificationsApi
      .getPreferences()
      .then((res) => {
        if (cancelled) return;
        const data = res?.data ?? res;
        if (data && typeof data === 'object') {
          const merged = deepMerge(DEFAULT_NOTIFICATION_PREFERENCES, data);
          setPreferences(merged);
          try {
            localStorage.setItem('notificationPreferences', JSON.stringify(merged));
          } catch {}
        }
      })
      .catch(() => {
        // Fall back to localStorage/defaults silently
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  // ---- Preference enforcement helpers ----

  // Should an in-app toast/sound fire for this notification type?
  // opts: { priority, urgent }
  const canNotify = useCallback((typeOrCategory, opts = {}) => {
    const prefs = preferencesRef.current;
    const category = resolveCategory(typeOrCategory);

    // Per-type in-app toggle
    const catSettings = prefs?.inApp?.[category];
    if (catSettings && catSettings.enabled === false) return false;

    // Do-not-disturb window
    if (isDndWindowActive(prefs?.doNotDisturb)) {
      const mode = prefs?.doNotDisturb?.mode || 'none';
      if (mode === 'none') return false;
      if (mode === 'high_priority' && opts.priority !== 'high') return false;
      if (mode === 'urgent_only' && !opts.urgent) return false;
    }

    return true;
  }, []);

  // Play a short notification chime if the category allows sound
  const playNotificationSound = useCallback((typeOrCategory) => {
    const prefs = preferencesRef.current;
    const category = resolveCategory(typeOrCategory);
    if (!prefs?.inApp?.[category]?.playSound) return;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
      osc.onended = () => ctx.close();
    } catch {
      // Audio blocked by autoplay policy — ignore
    }
  }, []);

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
    preferences,
    updatePreferences,
    canNotify,
    playNotificationSound,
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
    preferences,
    updatePreferences,
    canNotify,
    playNotificationSound,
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

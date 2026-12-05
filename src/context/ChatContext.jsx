import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';
import * as chatApi from '../api/chatApi';

const ChatContext = createContext(null);

const getSocketUrl = () => {
  try {
    return new URL(import.meta.env.VITE_API_URL).origin;
  } catch {
    return '';
  }
};

export const ChatProvider = ({ children }) => {
  const { user } = useAuth();
  const { canNotify, playNotificationSound, preferences } = useNotifications();
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [pinnedMessages, setPinnedMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef(null);
  const activeRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const selectConversationRef = useRef(null);
  const loadPinnedRef = useRef(null);
  const userRef = useRef(user);
  const preferencesRef = useRef(preferences);

  userRef.current = user;
  preferencesRef.current = preferences;
  activeRef.current = activeConversationId;

  // Fire a toast only if the user's notification preferences allow it,
  // playing the category sound when enabled. Respects do-not-disturb.
  const gatedToast = useCallback(
    (type, level, title, { notifyOpts, ...options } = {}) => {
      if (!canNotify(type, notifyOpts)) return;
      playNotificationSound(type);
      const showPreview = preferencesRef.current?.advanced?.showPreview !== false;
      toast[level](title, {
        ...options,
        description: showPreview ? options.description : undefined,
      });
    },
    [canNotify, playNotificationSound]
  );

  // Replace an optimistic temp message with the server-confirmed one
  const appendServerMessage = useCallback((msg) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      const isTemp = (m) => typeof m.id === 'string' && m.id.startsWith('temp-');
      const withoutTemp =
        msg.senderId === userRef.current?.id
          ? prev.filter(
              (m) =>
                !(
                  isTemp(m) &&
                  m.conversationId === msg.conversationId &&
                  m.content === msg.content
                )
            )
          : prev;
      return [...withoutTemp, msg];
    });
  }, []);

  // Load conversations
  const refreshConversations = useCallback(async () => {
    const current = userRef.current;
    if (!current || current.isPlatformAdmin) return;
    try {
      setLoadingConversations(true);
      const res = await chatApi.getConversations();
      setConversations(res?.data?.conversations || res?.conversations || []);
    } catch (err) {
      console.error('Failed to load conversations', err);
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  // Socket lifecycle — keyed on stable user primitives so a new user object
  // identity (e.g. after refreshUser) doesn't tear down the socket.
  const userId = user?.id;
  const isPlatformAdmin = user?.isPlatformAdmin;
  useEffect(() => {
    const current = userRef.current;
    if (!current || current.isPlatformAdmin) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocketConnected(false);
      setConversations([]);
      setMessages([]);
      setActiveConversationId(null);
      return;
    }

    const socket = io(getSocketUrl(), {
      auth: { token: localStorage.getItem('authToken') || undefined },
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      refreshConversations();
    });
    socket.on('disconnect', () => setSocketConnected(false));

    socket.on('connect_error', (err) => {
      if (import.meta.env.DEV) {
        console.error('Chat socket connection error:', err.message);
      }
    });

    socket.on('message:new', (message) => {
      const convId = message.conversationId;
      if (convId === activeRef.current) {
        appendServerMessage(message);
        chatApi.markRead(convId).catch(() => {});
      }
      // Bump lastMessage / unread in conversation list
      setConversations((prev) =>
        prev
          .map((c) =>
            c.id === convId
              ? {
                  ...c,
                  lastMessage: message,
                  unreadCount:
                    convId === activeRef.current ? 0 : (c.unreadCount || 0) + 1,
                }
              : c
          )
          .sort((a, b) => {
            const at = new Date(a.lastMessage?.createdAt || 0).getTime();
            const bt = new Date(b.lastMessage?.createdAt || 0).getTime();
            if (a.type === 'GENERAL') return -1;
            if (b.type === 'GENERAL') return 1;
            return bt - at;
          })
      );
    });

    socket.on('message:notification', ({ conversationId }) => {
      if (conversationId !== activeRef.current) {
        refreshConversations();
      }
    });

    socket.on('typing', ({ conversationId, userId: typingUserId, isTyping }) => {
      if (conversationId !== activeRef.current || typingUserId === userRef.current?.id) return;
      setTypingUsers((prev) => {
        if (isTyping) {
          return prev.includes(typingUserId) ? prev : [...prev, typingUserId];
        }
        return prev.filter((id) => id !== typingUserId);
      });
    });

    // ---- Org-wide realtime events (toasts + live updates) ----
    socket.on('presence:update', ({ users: online }) => {
      setOnlineUsers(online || []);
    });

    socket.on('task:assigned', ({ task, assignedBy }) => {
      gatedToast('taskAssignments', 'info', 'New task assigned', {
        description: `${assignedBy || 'Someone'} assigned you: "${task?.title || 'Untitled'}"`,
      });
      window.dispatchEvent(new Event('cadence:refresh-tasks'));
    });

    socket.on('task:response', ({ status, responderName }) => {
      gatedToast('taskCompletions', 'success', 'Task update', {
        description: `${responderName || 'Someone'} marked a task as ${status}`,
      });
      window.dispatchEvent(new Event('cadence:refresh-tasks'));
    });

    socket.on('task:updated', () => window.dispatchEvent(new Event('cadence:refresh-tasks')));
    socket.on('task:deleted', () => window.dispatchEvent(new Event('cadence:refresh-tasks')));

    socket.on('event:invite', ({ event, invitedBy }) => {
      gatedToast('eventInvites', 'info', 'Event invitation', {
        description: `${invitedBy || 'Someone'} invited you to "${event?.title || 'Untitled'}"`,
      });
      window.dispatchEvent(new Event('cadence:refresh-events'));
    });

    socket.on('event:created', () => window.dispatchEvent(new Event('cadence:refresh-events')));
    socket.on('event:updated', () => window.dispatchEvent(new Event('cadence:refresh-events')));
    socket.on('event:deleted', () => window.dispatchEvent(new Event('cadence:refresh-events')));

    socket.on('event:rsvp', ({ userName, status }) => {
      gatedToast('eventInvites', 'info', 'RSVP update', {
        description: `${userName || 'Someone'} ${status} an event invitation`,
      });
    });

    socket.on('reminder:fired', ({ kind, title, minutesBefore }) => {
      gatedToast('deadlineReminders', 'warning', 'Reminder', {
        description: `${kind === 'task' ? 'Task' : 'Event'} "${title}" starts/is due in ${minutesBefore} minutes`,
        notifyOpts: { urgent: true },
      });
    });

    socket.on('event:starting', ({ title }) => {
      gatedToast('deadlineReminders', 'error', 'Starting now', {
        description: `"${title}" is starting now!`,
        notifyOpts: { urgent: true, priority: 'high' },
      });
    });

    socket.on('sprint:created', () => window.dispatchEvent(new Event('cadence:refresh-sprints')));
    socket.on('sprint:updated', () => window.dispatchEvent(new Event('cadence:refresh-sprints')));
    socket.on('sprint:deleted', () => window.dispatchEvent(new Event('cadence:refresh-sprints')));

    socket.on('chat:mention', ({ conversationId, message }) => {
      gatedToast('mentions', 'info', `${message?.sender?.name || 'Someone'} mentioned you`, {
        description: message?.content?.slice(0, 80),
        action: {
          label: 'View',
          onClick: () => {
            selectConversationRef.current?.(conversationId);
            window.dispatchEvent(
              new CustomEvent('cadence:navigate', { detail: `/chat/${conversationId}` })
            );
          }
        }
      });
      refreshConversations();
    });

    socket.on('chat:refresh', () => refreshConversations());

    socket.on('message:pinned', ({ conversationId }) => {
      if (conversationId === activeRef.current) {
        loadPinnedRef.current?.();
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
    };
  }, [userId, isPlatformAdmin, refreshConversations, appendServerMessage, gatedToast]);

  // Select conversation + load messages
  const selectConversation = useCallback(
    async (conversationId) => {
      setActiveConversationId(conversationId);
      setTypingUsers([]);
      setPinnedMessages([]);
      socketRef.current?.emit('conversation:join', conversationId);
      try {
        setLoadingMessages(true);
        const res = await chatApi.getMessages(conversationId, 1, 50);
        const data = res?.data || res;
        const msgs = Array.isArray(data) ? data : data?.messages || [];
        setMessages(msgs);
        setHasMoreMessages(Boolean(data?.pagination?.hasMore));
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId ? { ...c, unreadCount: 0 } : c
          )
        );
        chatApi.markRead(conversationId).catch(() => {});
        loadPinned(conversationId);
      } catch (err) {
        console.error('Failed to load messages', err);
        setMessages([]);
      } finally {
        setLoadingMessages(false);
      }
    },
    []
  );

  selectConversationRef.current = selectConversation;

  const loadPinned = useCallback(async (conversationId) => {
    try {
      const res = await chatApi.getPinnedMessages(conversationId);
      const data = res?.data || res;
      setPinnedMessages(data?.messages || []);
    } catch {
      setPinnedMessages([]);
    }
  }, []);

  loadPinnedRef.current = loadPinned;

  const togglePin = useCallback(
    async (messageId) => {
      const convId = activeRef.current;
      if (!convId) return;
      try {
        const res = await chatApi.togglePinMessage(convId, messageId);
        const msg = res?.data?.message || res?.message;
        if (msg) {
          setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? { ...m, ...msg } : m))
          );
          loadPinned(convId);
        }
      } catch (err) {
        toast.error('Could not update pin', { description: err?.message });
      }
    },
    [loadPinned]
  );

  const loadOlderMessages = useCallback(async () => {
    if (!activeConversationId || !hasMoreMessages || loadingMessages) return;
    const nextPage = Math.ceil(messages.length / 50) + 1;
    try {
      const res = await chatApi.getMessages(activeConversationId, nextPage, 50);
      const data = res?.data || res;
      const msgs = Array.isArray(data) ? data : data?.messages || [];
      setMessages((prev) => [...msgs, ...prev]);
      setHasMoreMessages(Boolean(data?.pagination?.hasMore));
    } catch (err) {
      console.error('Failed to load older messages', err);
    }
  }, [activeConversationId, hasMoreMessages, loadingMessages, messages.length]);

  const sendMessage = useCallback(
    (content, extras = {}) => {
      const convId = activeRef.current;
      const currentUser = userRef.current;
      const trimmed = (content || '').trim();
      if (!convId || !currentUser || (!trimmed && !extras.attachment)) return;
      const socket = socketRef.current;
      const { replyToId = null, attachment = null } = extras;

      // Optimistic append
      const optimistic = {
        id: `temp-${Date.now()}`,
        conversationId: convId,
        content: trimmed || (attachment ? `[Attachment: ${attachment.name}]` : ''),
        senderId: currentUser.id,
        replyToId,
        replyTo: extras.replyTo || null,
        attachment,
        createdAt: new Date().toISOString(),
        sender: { id: currentUser.id, name: currentUser.name, email: currentUser.email, role: currentUser.role },
      };
      setMessages((prev) => [...prev, optimistic]);

      const payload = { conversationId: convId, content: trimmed, replyToId, attachment };

      if (socket?.connected) {
        socket.emit('message:send', payload, (ack) => {
          if (ack && !ack.ok) {
            // Rollback optimistic message on failure
            setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
            // REST fallback
            chatApi
              .sendMessage(convId, trimmed, { replyToId, attachment })
              .then((res) => appendServerMessage(res?.data || res))
              .catch(() => {});
          }
        });
      } else {
        chatApi
          .sendMessage(convId, trimmed, { replyToId, attachment })
          .then((res) => appendServerMessage(res?.data || res))
          .catch(() => {
            setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
          });
      }
    },
    [appendServerMessage]
  );

  const sendTyping = useCallback((isTyping) => {
    const convId = activeRef.current;
    if (!convId || !socketRef.current) return;
    socketRef.current.emit('typing', { conversationId: convId, isTyping });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (isTyping) {
      typingTimeoutRef.current = setTimeout(() => {
        socketRef.current?.emit('typing', { conversationId: convId, isTyping: false });
      }, 2000);
    }
  }, []);

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  const value = useMemo(() => ({
    conversations,
    activeConversationId,
    messages,
    loadingConversations,
    loadingMessages,
    hasMoreMessages,
    typingUsers,
    pinnedMessages,
    onlineUsers,
    totalUnread,
    socketConnected,
    refreshConversations,
    selectConversation,
    loadOlderMessages,
    sendMessage,
    sendTyping,
    togglePin,
  }), [
    conversations,
    activeConversationId,
    messages,
    loadingConversations,
    loadingMessages,
    hasMoreMessages,
    typingUsers,
    pinnedMessages,
    onlineUsers,
    totalUnread,
    socketConnected,
    refreshConversations,
    selectConversation,
    loadOlderMessages,
    sendMessage,
    sendTyping,
    togglePin,
  ]);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
};

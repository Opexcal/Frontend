import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Hash, Users, Send, MessageSquare, Pin, PinOff, Reply, ArrowLeft,
  Paperclip, X, FileText, FolderKanban,
} from 'lucide-react';
import { toast } from 'sonner';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { uploadAttachment } from '../../api/chatApi';

const API_ORIGIN = (() => {
  try { return new URL(import.meta.env.VITE_API_URL).origin; } catch { return ''; }
})();

const formatTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDay = (value) => {
  const d = new Date(value);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

const initials = (name = '') =>
  name
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?';

// Highlight @mentions in message text
const renderContent = (text = '') => {
  const parts = text.split(/(@[\w]+(?:\s+[\w]+)?)/g);
  return parts.map((part, i) =>
    part.startsWith('@') ? (
      <span key={i} className="font-semibold text-primary">{part}</span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
};

const AttachmentView = ({ attachment }) => {
  if (!attachment) return null;
  const url = attachment.url?.startsWith('http') ? attachment.url : `${API_ORIGIN}${attachment.url}`;
  const isImage = attachment.mime?.startsWith('image/');

  return (
    <a href={url} target="_blank" rel="noreferrer" className="block mt-1">
      {isImage ? (
        <img
          src={url}
          alt={attachment.name}
          className="max-w-[240px] rounded-md border"
        />
      ) : (
        <span className="inline-flex items-center gap-1.5 text-xs underline">
          <FileText className="h-3.5 w-3.5" />
          {attachment.name}
        </span>
      )}
    </a>
  );
};

const MessageBubble = ({ message, isOwn, showAvatar, onReply, onPin, isPinned }) => {
  const [hover, setHover] = useState(false);

  return (
    <div
      className={`flex gap-2 group ${isOwn ? 'flex-row-reverse' : ''} ${showAvatar ? 'mt-3' : 'mt-1'}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {showAvatar ? (
        <Avatar className="h-8 w-8 shrink-0">
          <AvatarFallback className="text-xs">
            {initials(message.sender?.name)}
          </AvatarFallback>
        </Avatar>
      ) : (
        <div className="w-8 shrink-0" />
      )}
      <div className={`max-w-[70%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
        {showAvatar && !isOwn && (
          <span className="text-xs text-muted-foreground mb-0.5 ml-1 flex items-center gap-1">
            {message.sender?.name || 'Unknown'}
            {isPinned && <Pin className="h-3 w-3 text-amber-500" />}
          </span>
        )}
        {message.replyTo && (
          <div className={`text-xs rounded px-2 py-1 mb-1 border-l-2 ${
            isOwn ? 'border-primary-foreground/50 bg-primary-foreground/10' : 'border-primary bg-muted'
          }`}>
            <span className="font-medium">{message.replyTo.sender?.name}:</span>{' '}
            {message.replyTo.content?.slice(0, 60) || '[Attachment]'}
          </div>
        )}
        <div
          className={`rounded-lg px-3 py-2 text-sm whitespace-pre-wrap break-words ${
            isOwn
              ? 'bg-primary text-primary-foreground rounded-br-sm'
              : 'bg-muted text-foreground rounded-bl-sm'
          }`}
        >
          {renderContent(message.content)}
          <AttachmentView attachment={message.attachment} />
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[10px] text-muted-foreground">
            {formatTime(message.createdAt)}
          </span>
          {hover && (
            <div className="flex items-center gap-1 opacity-70">
              <button
                onClick={() => onReply(message)}
                className="p-0.5 hover:text-primary"
                title="Reply"
              >
                <Reply className="h-3 w-3" />
              </button>
              <button
                onClick={() => onPin(message)}
                className="p-0.5 hover:text-amber-500"
                title={isPinned ? 'Unpin' : 'Pin'}
              >
                {isPinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ConversationList = ({ conversations, activeId, onSelect, loading }) => {
  if (loading) {
    return (
      <div className="p-3 space-y-3">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  if (!conversations.length) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground">
        No conversations yet.
      </div>
    );
  }

  return (
    <div className="p-2 space-y-1">
      {conversations.map((c) => {
        const isActive = c.id === activeId;
        const Icon = c.type === 'GENERAL' ? Hash : c.type === 'PROJECT' ? FolderKanban : Users;
        return (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
              isActive ? 'bg-primary/10' : 'hover:bg-muted'
            }`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                c.type === 'GENERAL'
                  ? 'bg-primary/15 text-primary'
                  : c.type === 'PROJECT' && c.project?.color
                    ? 'text-white'
                    : 'bg-muted text-muted-foreground'
              }`}
              style={c.type === 'PROJECT' && c.project?.color ? { backgroundColor: c.project.color } : undefined}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className={`text-sm font-medium truncate ${isActive ? 'text-primary' : ''}`}>
                  {c.type === 'GENERAL' ? 'General' : c.groupName}
                </span>
                {c.unreadCount > 0 && (
                  <Badge className="h-5 min-w-5 px-1.5 text-[10px]">{c.unreadCount}</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {c.lastMessage
                  ? `${c.lastMessage.sender?.name || 'Someone'}: ${c.lastMessage.content}`
                  : `${c.memberCount || 0} members`}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};

const MessagePane = ({ conversation, onBack }) => {
  const {
    messages,
    loadingMessages,
    hasMoreMessages,
    loadOlderMessages,
    sendMessage,
    sendTyping,
    typingUsers,
    pinnedMessages,
    togglePin,
    onlineUsers,
  } = useChat();
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showPinned, setShowPinned] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [mention, setMention] = useState(null); // { start, end, query }
  const bottomRef = useRef(null);
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);
  const inputRef = useRef(null);

  const members = useMemo(
    () => (conversation?.members || []).map((m) => m.user || m).filter(Boolean),
    [conversation]
  );
  const onlineIds = useMemo(() => new Set(onlineUsers.map((u) => u.id)), [onlineUsers]);

  const mentionCandidates = useMemo(() => {
    if (!mention) return [];
    const q = mention.query.trim().toLowerCase();
    return members
      .filter((m) => m.id !== user?.id && m.name?.toLowerCase().includes(q))
      .slice(0, 8);
  }, [mention, members, user?.id]);

  const detectMention = (value, caret) => {
    const before = value.slice(0, caret);
    const match = before.match(/@([\w.]*(?: [\w.]*)*)$/);
    if (!match) return null;
    return { start: caret - match[0].length, end: caret, query: match[1] };
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, conversation?.id]);

  const handleInputChange = (e) => {
    const value = e.target.value;
    const caret = e.target.selectionStart ?? value.length;
    setInput(value);
    setMention(detectMention(value, caret));
    sendTyping(true);
  };

  const pickMention = (m) => {
    if (!mention) return;
    const insert = `@${m.name} `;
    const caret = inputRef.current?.selectionStart ?? input.length;
    const next = input.slice(0, mention.start) + insert + input.slice(caret);
    setInput(next);
    setMention(null);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) {
        el.focus();
        const pos = mention.start + insert.length;
        el.setSelectionRange(pos, pos);
      }
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() && !replyTo) return;
    sendMessage(input, {
      replyToId: replyTo?.id || null,
      replyTo: replyTo
        ? { sender: replyTo.sender, content: replyTo.content }
        : null,
    });
    setInput('');
    setReplyTo(null);
    setMention(null);
    sendTyping(false);
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploading(true);
      const res = await uploadAttachment(file);
      const attachment = res?.data?.attachment || res?.attachment;
      if (attachment) {
        sendMessage('', { attachment });
      } else {
        toast.error('Upload failed');
      }
    } catch (err) {
      toast.error('Upload failed', { description: err?.message });
    } finally {
      setUploading(false);
    }
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (el && el.scrollTop < 60 && hasMoreMessages && !loadingMessages) {
      loadOlderMessages();
    }
  };

  // Group consecutive messages from same sender
  const grouped = messages.reduce((acc, m, i) => {
    const prev = messages[i - 1];
    const showAvatar = !prev || prev.senderId !== m.senderId ||
      new Date(m.createdAt) - new Date(prev.createdAt) > 5 * 60 * 1000;
    const showDay = !prev || formatDay(prev.createdAt) !== formatDay(m.createdAt);
    acc.push({ message: m, showAvatar, showDay });
    return acc;
  }, []);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 md:hidden"
          onClick={onBack}
          aria-label="Back to chats"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        {conversation?.type === 'GENERAL' ? (
          <Hash className="h-5 w-5 text-primary flex-shrink-0" />
        ) : conversation?.type === 'PROJECT' ? (
          <FolderKanban
            className="h-5 w-5 flex-shrink-0"
            style={{ color: conversation?.project?.color || undefined }}
          />
        ) : (
          <Users className="h-5 w-5 text-muted-foreground flex-shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold truncate">
            {conversation?.type === 'GENERAL' ? 'General' : conversation?.groupName}
          </h2>
          <p className="text-xs text-muted-foreground truncate">
            <button
              onClick={() => setShowMembers(!showMembers)}
              className="hover:text-foreground hover:underline"
            >
              {conversation?.memberCount ?? members.length} members
            </button>
            {onlineUsers.length > 0 && ` · ${onlineUsers.length} online`}
          </p>
        </div>
        {pinnedMessages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setShowPinned(!showPinned)} className="flex-shrink-0">
            <Pin className="h-4 w-4 mr-1" />
            {pinnedMessages.length}
          </Button>
        )}
      </div>

      {showMembers && (
        <div className="border-b bg-muted/30 px-4 py-2">
          <p className="text-xs font-medium text-muted-foreground mb-2">
            {members.length} member{members.length === 1 ? '' : 's'}
          </p>
          <div className="flex flex-wrap gap-2">
            {members.map((m) => (
              <span
                key={m.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-background border px-2.5 py-1 text-xs"
              >
                <span className={`h-1.5 w-1.5 rounded-full ${onlineIds.has(m.id) ? 'bg-green-500' : 'bg-muted-foreground/40'}`} />
                {m.name}
                {m.id === user?.id && <span className="text-muted-foreground">(you)</span>}
              </span>
            ))}
          </div>
        </div>
      )}

      {showPinned && pinnedMessages.length > 0 && (
        <div className="border-b bg-amber-50 dark:bg-amber-950/20 px-4 py-2 space-y-1">
          {pinnedMessages.map((m) => (
            <div key={m.id} className="flex items-start gap-2 text-xs">
              <Pin className="h-3 w-3 text-amber-500 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <span className="font-medium">{m.sender?.name}:</span>{' '}
                <span className="text-muted-foreground">{m.content?.slice(0, 100)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto">
        <div className="p-4">
          {loadingMessages && (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-2/3" />
              ))}
            </div>
          )}
          {!loadingMessages && grouped.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <MessageSquare className="h-10 w-10 mb-2 opacity-50" />
              <p className="text-sm">No messages yet. Start the conversation.</p>
            </div>
          )}
          {grouped.map(({ message, showAvatar, showDay }) => (
            <React.Fragment key={message.id}>
              {showDay && (
                <div className="flex items-center gap-3 my-4">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-xs text-muted-foreground">{formatDay(message.createdAt)}</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
              )}
              <MessageBubble
                message={message}
                isOwn={message.senderId === user?.id}
                showAvatar={showAvatar}
                isPinned={Boolean(message.isPinned)}
                onReply={(m) => setReplyTo(m)}
                onPin={(m) => togglePin(m.id)}
              />
            </React.Fragment>
          ))}
          {typingUsers.length > 0 && (
            <p className="text-xs text-muted-foreground italic mt-2 ml-10">
              Someone is typing…
            </p>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {replyTo && (
        <div className="border-t px-3 py-2 flex items-center gap-2 bg-muted/50">
          <Reply className="h-3.5 w-3.5 text-muted-foreground" />
          <div className="flex-1 min-w-0 text-xs">
            <span className="font-medium">Replying to {replyTo.sender?.name}:</span>{' '}
            <span className="text-muted-foreground truncate">
              {replyTo.content?.slice(0, 60) || '[Attachment]'}
            </span>
          </div>
          <button onClick={() => setReplyTo(null)} className="p-1 hover:text-destructive">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="border-t p-3 relative flex gap-2 items-center">
        {mention && mentionCandidates.length > 0 && (
          <div className="absolute bottom-full left-3 right-3 mb-1 rounded-lg border bg-popover shadow-md overflow-hidden z-20">
            {mentionCandidates.map((m) => (
              <button
                key={m.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  pickMention(m);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-muted"
              >
                <Avatar className="h-6 w-6">
                  <AvatarFallback className="text-[10px]">{initials(m.name)}</AvatarFallback>
                </Avatar>
                <span className="flex-1 truncate">{m.name}</span>
                <span className="text-xs text-muted-foreground truncate">{m.email}</span>
                {onlineIds.has(m.id) && (
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 shrink-0" />
                )}
              </button>
            ))}
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFile}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          title="Attach file"
        >
          <Paperclip className="h-4 w-4" />
        </Button>
        <Input
          ref={inputRef}
          value={input}
          onChange={handleInputChange}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setMention(null);
          }}
          placeholder={uploading ? 'Uploading…' : 'Type a message… (@ to mention)'}
          maxLength={5000}
          className="flex-1"
        />
        <Button type="submit" size="icon" disabled={(!input.trim() && !replyTo) || uploading}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
};

const Chat = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { conversations, activeConversationId, selectConversation, loadingConversations, onlineUsers } = useChat();

  const activeConversation = conversations.find((c) => c.id === (conversationId || activeConversationId));

  useEffect(() => {
    if (conversationId && conversationId !== activeConversationId) {
      selectConversation(conversationId);
    }
  }, [conversationId, activeConversationId, selectConversation]);

  const handleSelect = (id) => {
    selectConversation(id);
    navigate(`/chat/${id}`);
  };

  return (
    <div className="flex h-[calc(100dvh-7rem)] min-h-[24rem] w-full min-w-0 flex-col gap-3 md:flex-row md:gap-4">
      <Card className={`w-full min-w-0 shrink-0 flex-col overflow-hidden md:flex md:w-72 ${conversationId ? 'hidden' : 'flex'}`}>
        <div className="px-4 py-3 border-b">
          <h1 className="text-base font-semibold">Chats</h1>
          {onlineUsers.length > 0 && (
            <p className="text-xs text-muted-foreground mt-0.5">
              <span className="inline-block h-2 w-2 rounded-full bg-green-500 mr-1" />
              {onlineUsers.length} online now
            </p>
          )}
        </div>
        <ScrollArea className="min-h-0 flex-1">
          <ConversationList
            conversations={conversations}
            activeId={conversationId || activeConversationId}
            onSelect={handleSelect}
            loading={loadingConversations}
          />
        </ScrollArea>
      </Card>

      <Card className={`min-w-0 flex-1 flex-col overflow-hidden ${conversationId ? 'flex' : 'hidden md:flex'}`}>
        {activeConversation ? (
          <MessagePane conversation={activeConversation} onBack={() => navigate('/chat')} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
            <MessageSquare className="h-12 w-12 mb-3 opacity-40" />
            <p className="text-sm">Select a conversation to start chatting</p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Chat;

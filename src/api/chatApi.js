import apiClient from './client';

export const getConversations = () =>
  apiClient.get('/chat/conversations');

export const getMessages = (conversationId, page = 1, limit = 50) =>
  apiClient.get(`/chat/conversations/${conversationId}/messages`, {
    params: { page, limit },
  });

export const sendMessage = (conversationId, content, extras = {}) =>
  apiClient.post(`/chat/conversations/${conversationId}/messages`, {
    content,
    replyToId: extras.replyToId || null,
    attachment: extras.attachment || null,
  });

export const markRead = (conversationId) =>
  apiClient.patch(`/chat/conversations/${conversationId}/read`);

export const getMembers = (conversationId) =>
  apiClient.get(`/chat/conversations/${conversationId}/members`);

export const getPinnedMessages = (conversationId) =>
  apiClient.get(`/chat/conversations/${conversationId}/pinned`);

export const togglePinMessage = (conversationId, messageId) =>
  apiClient.patch(`/chat/conversations/${conversationId}/messages/${messageId}/pin`);

export const uploadAttachment = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return apiClient.post('/chat/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

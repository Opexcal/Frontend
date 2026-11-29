import apiClient from './client';

const API_URL = import.meta.env.VITE_API_URL;

export const documentsApi = {
  list: (groupId) =>
    apiClient.get('/documents', { params: groupId ? { groupId } : {} }),

  // Browser-navigable URL — auth cookie is sent on top-level navigation
  fileUrl: (id) => `${API_URL}/documents/${id}/file`,

  upload: (formData) =>
    apiClient.post('/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  update: (id, data) => apiClient.patch(`/documents/${id}`, data),

  remove: (id) => apiClient.delete(`/documents/${id}`),
};

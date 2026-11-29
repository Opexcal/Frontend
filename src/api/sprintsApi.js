import apiClient from './client';

export const sprintsApi = {
  list: () => apiClient.get('/sprints'),
  get: (id) => apiClient.get(`/sprints/${id}`),
  create: (data) => apiClient.post('/sprints', data),
  update: (id, data) => apiClient.patch(`/sprints/${id}`, data),
  remove: (id) => apiClient.delete(`/sprints/${id}`),
};

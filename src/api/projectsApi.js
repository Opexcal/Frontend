import apiClient from './client';

export const projectsApi = {
  getProjects: () => apiClient.get('/projects'),
  getProject: (id) => apiClient.get(`/projects/${id}`),
  createProject: (data) => apiClient.post('/projects', data),
  updateProject: (id, data) => apiClient.patch(`/projects/${id}`, data),
  manageMembers: (projectId, action, userIds) =>
    apiClient.patch(`/projects/${projectId}/members`, { action, userIds }),
  deleteProject: (id) => apiClient.delete(`/projects/${id}`),
};

export default projectsApi;

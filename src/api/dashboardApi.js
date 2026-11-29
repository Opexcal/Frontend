import apiClient from './client';

export const dashboardApi = {
  getDashboard: () => apiClient.get('/dashboard'),

  getAdminStats: () => apiClient.get('/dashboard/admin/stats'),
  getGroupsOverview: () => apiClient.get('/dashboard/admin/groups/overview'),
};
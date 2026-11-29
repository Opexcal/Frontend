import apiClient from './client';

export const platformApi = {
  listOrgs: () => apiClient.get('/platform/orgs'),
  getOrg: (id) => apiClient.get(`/platform/orgs/${id}`),
  setOrgStatus: (id, isActive) =>
    apiClient.patch(`/platform/orgs/${id}/status`, { isActive }),
};

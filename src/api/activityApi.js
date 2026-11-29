import apiClient from './client';

export const getActivityFeed = (limit = 50) =>
  apiClient.get('/activity', { params: { limit } });

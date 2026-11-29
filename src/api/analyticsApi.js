import apiClient from './client';

export const analyticsApi = {
  getUserGrowth: (range = 'month') => 
    apiClient.get('/analytics/user-growth', { params: { range } }),
  
  getTaskCompletion: (range = 'month') => 
    apiClient.get('/analytics/task-completion', { params: { range } }),
  
  getEventAttendance: (range = 'month') => 
    apiClient.get('/analytics/event-attendance', { params: { range } }),
  
  getTopPerformers: (limit = 5) => 
    apiClient.get('/analytics/top-performers', { params: { limit } }),
  
  getDepartmentPerformance: () => 
    apiClient.get('/analytics/department-performance'),
  
  getKPIs: () => 
    apiClient.get('/analytics/kpis'),
    
  getTaskReports: (range = 'month', groupId = null) => 
    apiClient.get('/analytics/task-reports', { 
      params: { range, ...(groupId && { groupId }) } 
    }),
  
  getTasksByStatus: (range = 'month') => 
    apiClient.get('/analytics/tasks/status', { params: { range } }),
  
  getTasksByPriority: (range = 'month') => 
    apiClient.get('/analytics/tasks/priority', { params: { range } }),
  
  getTaskCompletionTrend: (range = 'month') => 
    apiClient.get('/analytics/tasks/completion-trend', { params: { range } }),
  
  getAverageCompletionTime: (range = 'month') => 
    apiClient.get('/analytics/tasks/avg-completion-time', { params: { range } }),
  
  getOverdueTasks: () => 
    apiClient.get('/analytics/tasks/overdue'),

  exportTaskReport: async (range = 'month', groupId = null) => {
    try {
      const response = await apiClient.get('/analytics/tasks/export', {
        params: { range, groupId: groupId || 'all' },
        responseType: 'blob',
        headers: {
          'Accept': 'text/csv'
        }
      });
      
      if (!(response.data instanceof Blob)) {
        throw new Error('Response is not a Blob');
      }
      
      return response;
    } catch (error) {
      console.error('Export API error:', error);
      throw error;
    }
  },

  getTeamProductivity: (range = 'quarter', departmentFilter = 'all') => 
    apiClient.get('/analytics/team-productivity', { 
      params: { range, department: departmentFilter !== 'all' ? departmentFilter : undefined } 
    }),

  getTeamMetricsTrend: (range = 'quarter') => 
    apiClient.get('/analytics/team-metrics-trend', { params: { range } }),

  getProductivityByDepartment: () => 
    apiClient.get('/analytics/productivity-by-department'),

  exportTeamProductivityReport: async (range = 'quarter', departmentFilter = 'all') => {
    try {
      const response = await apiClient.get('/analytics/team-productivity/export', {
        params: { range, department: departmentFilter !== 'all' ? departmentFilter : undefined },
        responseType: 'blob',
        headers: {
          'Accept': 'text/csv'
        }
      });
      
      if (!(response.data instanceof Blob)) {
        throw new Error('Response is not a Blob');
      }
      
      return response;
    } catch (error) {
      console.error('Export team productivity error:', error);
      throw error;
    }
  }, // ✅ ADDED COMMA HERE

  // Event Attendance Analytics
  getEventAttendanceOverall: (range = 'quarter') => 
    apiClient.get('/analytics/event-attendance/overall', { params: { range } }),

  getEventRSVPDistribution: (range = 'quarter') => 
    apiClient.get('/analytics/event-attendance/rsvp-distribution', { params: { range } }),

  getAttendanceByEvent: (range = 'quarter', limit = 5) => 
    apiClient.get('/analytics/event-attendance/by-event', { params: { range, limit } }),

  getAttendanceTrend: (range = 'quarter') => 
    apiClient.get('/analytics/event-attendance/trend', { params: { range } }),

  getTopEventsByAttendance: (range = 'quarter', limit = 5) => 
    apiClient.get('/analytics/event-attendance/top-events', { params: { range, limit } }),

  exportEventAttendanceReport: async (range = 'quarter') => {
    try {
      const response = await apiClient.get('/analytics/event-attendance/export', {
        params: { range },
        responseType: 'blob',
        headers: {
          'Accept': 'text/csv'
        }
      });
      
      if (!(response.data instanceof Blob)) {
        throw new Error('Response is not a Blob');
      }
      
      return response;
    } catch (error) {
      console.error('Export event attendance error:', error);
      throw error;
    }
  },

  getWorkload: () =>
    apiClient.get('/analytics/workload'),

  getBurndown: (days = 14) =>
    apiClient.get('/analytics/burndown', { params: { days } }),

  getMemberPerformance: (userId) =>
    apiClient.get(`/analytics/member/${userId}`),
};
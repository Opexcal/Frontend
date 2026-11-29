import apiClient from "./client";

export const massOpsApi = {
  createMassTasks: (data) => apiClient.post("/mass/task", data),
  
  sendMessage: (data) => apiClient.post("/mass/message", data),
  
  createMassEvent: (data) => apiClient.post("/mass/event", data),
};
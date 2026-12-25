import apiClient from "@/services/apiClient";
import { toSystemHealth, type HealthResponseBody, type SystemHealth } from "@/services/mappers/adminHealth";

export const adminHealthService = {
  async getSystemHealth(): Promise<SystemHealth> {
    const res = await apiClient.get<HealthResponseBody>("/health", {
      validateStatus: (status) => status === 200 || status === 503,
    });
    return toSystemHealth(res.data);
  },
};

/**
 * EduBranch AI — Centralized Axios API Client
 *
 * RULE: All API calls go through this client — never call FastAPI directly.
 * RULE: Never store secrets in frontend environment variables.
 */

import axios from "axios";
import type { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "@/stores/authStore";
import { API_CONFIG } from "@/config/api";

export const AI_REQUEST_TIMEOUT_MS = 90_000;

const apiClient: AxiosInstance = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: Math.max(API_CONFIG.timeout, AI_REQUEST_TIMEOUT_MS),
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().accessToken;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest?._retry) {
      if (originalRequest) originalRequest._retry = true;
      useAuthStore.getState().markSessionExpired();
    }
    return Promise.reject(error);
  }
);

export default apiClient;

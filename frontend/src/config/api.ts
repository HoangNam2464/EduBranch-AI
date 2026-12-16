export const API_CONFIG = {
  baseURL: import.meta.env?.VITE_API_BASE_URL || "http://localhost:8080/api/v1",
  timeout: 30_000,
} as const;

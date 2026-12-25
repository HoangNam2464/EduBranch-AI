export type HealthState = "UP" | "DOWN";

export interface HealthResponseBody {
  status: "UP" | "DEGRADED" | string;
  services?: {
    database?: string;
    redis?: string;
  };
  timestamp?: string;
}

export interface SystemHealth {
  appServer: HealthState;
  database: HealthState;
  checkedAt?: string;
}

const toState = (value: string | undefined): HealthState => (value === "UP" ? "UP" : "DOWN");

export function toSystemHealth(body: HealthResponseBody): SystemHealth {
  return {
    appServer: "UP",
    database: toState(body.services?.database),
    checkedAt: body.timestamp || undefined,
  };
}

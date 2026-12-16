-- One window per endpoint and HMAC'd principal, shared by all API processes.
CREATE TABLE auth_rate_windows (
  digest char(64) PRIMARY KEY,
  hits bigint NOT NULL CHECK (hits > 0),
  expires_at timestamptz NOT NULL
);
CREATE INDEX auth_rate_windows_expiry ON auth_rate_windows (expires_at);

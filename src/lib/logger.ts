import pino from "pino";

// ── PII Redaction ───────────────────────────────────────────
const REDACTED = "[REDACTED]";

const PII_KEYS = new Set([
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "authorization",
  "cookie",
  "secret",
  "apiKey",
  "api_key",
  "creditCard",
  "ssn",
  "aadhaar",
  "pan",
]);

function redactValue(key: string, value: unknown): unknown {
  if (typeof key === "string" && PII_KEYS.has(key.toLowerCase())) {
    return REDACTED;
  }
  // Redact email-like values in unexpected fields
  if (
    typeof value === "string" &&
    value.includes("@") &&
    key !== "email" &&
    key !== "to" &&
    key !== "from"
  ) {
    return REDACTED;
  }
  return value;
}

function redactObject(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      result[key] = redactObject(value as Record<string, unknown>);
    } else {
      result[key] = redactValue(key, value);
    }
  }
  return result;
}

// ── Custom Serializers ──────────────────────────────────────
const serializers: pino.LoggerOptions["serializers"] = {
  req(req: any) {
    return {
      method: req.method,
      url: req.url,
      headers: req.headers
        ? {
            "user-agent": req.headers["user-agent"],
            "content-type": req.headers["content-type"],
            host: req.headers.host,
            referer: req.headers.referer,
            // Never log authorization or cookie headers
          }
        : undefined,
    };
  },
  res(res: any) {
    return {
      statusCode: res.statusCode,
    };
  },
  err: pino.stdSerializers.err,
};

// ── Logger Configuration ────────────────────────────────────
const isProduction = process.env.NODE_ENV === "production";

const loggerOptions: pino.LoggerOptions = {
  level: process.env.LOG_LEVEL || (isProduction ? "info" : "debug"),
  serializers,
  formatters: {
    level(label) {
      return { level: label };
    },
    bindings(bindings) {
      return {
        pid: bindings.pid,
        hostname: bindings.hostname,
        service: "gharsetu",
      };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  // Redact paths for sensitive fields
  redact: {
    paths: [
      "password",
      "*.password",
      "token",
      "*.token",
      "accessToken",
      "*.accessToken",
      "refreshToken",
      "*.refreshToken",
      "authorization",
      "req.headers.authorization",
      "req.headers.cookie",
      "*.secret",
      "*.apiKey",
      "*.api_key",
      "*.aadhaar",
      "*.pan",
      "*.creditCard",
    ],
    censor: REDACTED,
  },
};

// ── Transport Configuration ─────────────────────────────────
// In production: JSON to stdout (no pretty printing)
// In development: pino-pretty for readability
// File transports would require pino-roll or similar; for now we rely on
// the PM2 / systemd journal to capture stdout and handle rotation.
const transport = !isProduction
  ? {
      target: "pino-pretty",
      options: { colorize: true },
    }
  : undefined;

export const logger = pino(loggerOptions, transport ? pino.transport(transport) : undefined);

// ── Child Logger Factory ────────────────────────────────────
let requestCounter = 0;

/**
 * Create a child logger with a unique request ID.
 * Use this in API routes for per-request correlation.
 */
export function createRequestLogger(overrides?: Record<string, unknown>) {
  requestCounter += 1;
  const requestId =
    `req_${Date.now().toString(36)}_${requestCounter.toString(36)}`;
  return logger.child({ request_id: requestId, ...overrides });
}

// ── Helper Functions ────────────────────────────────────────

interface ApiRequestLogData {
  method: string;
  url: string;
  userId?: string;
  ip?: string;
  userAgent?: string;
  statusCode?: number;
  responseTimeMs?: number;
  bodySize?: number;
}

/**
 * Log an API request with standard fields.
 */
export function logApiRequest(data: ApiRequestLogData): void {
  logger.info(
    {
      type: "api_request",
      method: data.method,
      url: data.url,
      user_id: data.userId,
      ip: data.ip,
      user_agent: data.userAgent,
      status: data.statusCode,
      response_time_ms: data.responseTimeMs,
      body_size: data.bodySize,
    },
    `${data.method} ${data.url} ${data.statusCode ?? ""} ${data.responseTimeMs ? `${data.responseTimeMs}ms` : ""}`.trim()
  );
}

/**
 * Log an API error with standard fields.
 */
export function logApiError(
  error: unknown,
  context: string,
  extra?: Record<string, unknown>
): void {
  const err =
    error instanceof Error
      ? error
      : new Error(typeof error === "string" ? error : "Unknown error");

  logger.error(
    {
      type: "api_error",
      context,
      err,
      ...redactObject((extra ?? {}) as Record<string, unknown>),
    },
    `API Error in ${context}: ${err.message}`
  );
}

interface SecurityEventData {
  event: string;
  userId?: string;
  ip?: string;
  details?: string;
  severity?: "low" | "medium" | "high" | "critical";
  metadata?: Record<string, unknown>;
}

/**
 * Log a security-relevant event (login, block, suspicious activity, etc.).
 */
export function logSecurityEvent(data: SecurityEventData): void {
  const level =
    data.severity === "critical" || data.severity === "high"
      ? "warn"
      : "info";

  logger[level](
    {
      type: "security_event",
      event: data.event,
      user_id: data.userId,
      ip: data.ip,
      severity: data.severity || "low",
      metadata: data.metadata
        ? redactObject(data.metadata as Record<string, unknown>)
        : undefined,
    },
    `Security: ${data.event}${data.details ? ` - ${data.details}` : ""}`
  );
}

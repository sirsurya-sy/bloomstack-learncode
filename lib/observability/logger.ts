const SENSITIVE_KEY_PATTERNS = [
  "password",
  "secret",
  "token",
  "authorization",
  "cookie",
  "databaseurl",
  "servicerole",
  "apikey",
  "privatekey",
];

function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[\s_-]/g, "");
  return SENSITIVE_KEY_PATTERNS.some((pattern) => normalized.includes(pattern));
}

function scrubString(value: string): string {
  return value.replace(
    /(postgres(?:ql)?:\/\/[^:\s/@]+:)([^@\s]+)(@)/gi,
    "$1[REDACTED]$3",
  );
}

export function redactForLog(value: unknown, depth = 0): unknown {
  if (depth > 6) {
    return "[MAX_DEPTH]";
  }
  if (typeof value === "string") {
    return scrubString(value);
  }
  if (
    value === null ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    value === undefined
  ) {
    return value;
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: scrubString(value.message),
    };
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactForLog(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(
      value as Record<string, unknown>,
    )) {
      out[key] = isSensitiveKey(key)
        ? "[REDACTED]"
        : redactForLog(entry, depth + 1);
    }
    return out;
  }
  return String(value);
}

export type LogLevel = "info" | "warn" | "error";

export function formatStructuredLog(
  level: LogLevel,
  event: string,
  context?: Record<string, unknown>,
): string {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(context ? (redactForLog(context) as Record<string, unknown>) : {}),
  };
  return JSON.stringify(payload);
}

export const logger = {
  info(event: string, context?: Record<string, unknown>): void {
    console.info(formatStructuredLog("info", event, context));
  },
  warn(event: string, context?: Record<string, unknown>): void {
    console.warn(formatStructuredLog("warn", event, context));
  },
  error(event: string, context?: Record<string, unknown>): void {
    console.error(formatStructuredLog("error", event, context));
  },
};

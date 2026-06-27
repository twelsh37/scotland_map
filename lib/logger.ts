type LogContext = Record<string, unknown>;

const isProduction = process.env.NODE_ENV === "production";

function safeContext(context?: LogContext) {
  if (!context) {
    return undefined;
  }

  return Object.fromEntries(
    Object.entries(context).map(([key, value]) => [
      key,
      value instanceof Error ? { name: value.name, message: value.message } : value,
    ]),
  );
}

export const logger = {
  info(event: string, context?: LogContext) {
    if (!isProduction) {
      console.info(`[info] ${event}`, safeContext(context));
    }
  },
  warn(event: string, context?: LogContext) {
    console.warn(`[warn] ${event}`, safeContext(context));
  },
  error(event: string, context?: LogContext) {
    console.error(`[error] ${event}`, safeContext(context));
  },
};

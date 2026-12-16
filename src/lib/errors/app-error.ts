export type AppErrorCode =
  | "CONFIGURATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "UPSTREAM_UNAVAILABLE"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  readonly expose: boolean;

  constructor(
    code: AppErrorCode,
    message: string,
    status: number,
    options?: { expose?: boolean; cause?: unknown },
  ) {
    super(message, { cause: options?.cause });
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.expose = options?.expose ?? status < 500;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

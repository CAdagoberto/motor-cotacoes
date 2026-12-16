import { NextResponse } from "next/server";
import { AppError, isAppError } from "@/lib/errors/app-error";

export type ErrorResponseBody = {
  error: {
    code: string;
    message: string;
  };
};

export function toAppError(error: unknown): AppError {
  if (isAppError(error)) {
    return error;
  }

  return new AppError(
    "INTERNAL_ERROR",
    "Ocorreu um erro interno. Tente novamente mais tarde.",
    500,
    { expose: false, cause: error },
  );
}

export function logError(error: unknown): void {
  if (isAppError(error) && error.expose) {
    console.error(`[${error.code}] ${error.message}`);
    return;
  }

  console.error(error);
}

export function toErrorResponse(error: unknown): NextResponse<ErrorResponseBody> {
  const appError = toAppError(error);
  logError(error);

  return NextResponse.json(
    {
      error: {
        code: appError.code,
        message: appError.expose
          ? appError.message
          : "Ocorreu um erro interno. Tente novamente mais tarde.",
      },
    },
    { status: appError.status },
  );
}

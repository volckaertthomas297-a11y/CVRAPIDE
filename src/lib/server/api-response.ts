import type { ApiError, ApiSuccess } from "@/types/api";

export function successResponse<T>(data: T, meta?: Record<string, unknown>): ApiSuccess<T> {
  return { success: true, data, meta };
}

export function errorResponse(code: string, message: string, details?: Record<string, unknown>): ApiError {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
  };
}

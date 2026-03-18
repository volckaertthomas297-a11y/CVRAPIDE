import { NextResponse } from "next/server";

import { errorResponse, successResponse } from "@/lib/server/api-response";

const baseSecurityHeaders = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "same-origin",
} as const;

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(successResponse(data), {
    ...init,
    headers: {
      ...baseSecurityHeaders,
      ...(init?.headers ?? {}),
    },
  });
}

export function jsonCreated<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(successResponse(data), {
    status: 201,
    ...init,
    headers: {
      ...baseSecurityHeaders,
      ...(init?.headers ?? {}),
    },
  });
}

export function jsonError(
  code: string,
  message: string,
  status = 400,
  details?: Record<string, unknown>,
  init?: ResponseInit,
) {
  return NextResponse.json(errorResponse(code, message, details), {
    status,
    ...init,
    headers: {
      ...baseSecurityHeaders,
      ...(init?.headers ?? {}),
    },
  });
}
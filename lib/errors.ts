import { NextResponse } from 'next/server';

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE'
  | 'VALIDATION_ERROR';

interface ErrorResponseOptions {
  code: ErrorCode;
  message: string;
  status: number;
}

const ERROR_MAP: Record<ErrorCode, { status: number; defaultMessage: string }> =
  {
    BAD_REQUEST: { status: 400, defaultMessage: 'Invalid request' },
    UNAUTHORIZED: { status: 401, defaultMessage: 'Authentication required' },
    FORBIDDEN: { status: 403, defaultMessage: 'Access denied' },
    NOT_FOUND: { status: 404, defaultMessage: 'Not found' },
    RATE_LIMITED: {
      status: 429,
      defaultMessage: "You're sending requests too quickly. Please try again shortly.",
    },
    INTERNAL_ERROR: {
      status: 500,
      defaultMessage: 'Something went wrong. Please try again.',
    },
    SERVICE_UNAVAILABLE: {
      status: 503,
      defaultMessage: 'Service temporarily unavailable. Please try again.',
    },
    VALIDATION_ERROR: { status: 422, defaultMessage: 'Invalid input' },
  };

export function errorResponse(code: ErrorCode, message?: string) {
  const config = ERROR_MAP[code];
  return NextResponse.json(
    {
      error: {
        code,
        message: message || config.defaultMessage,
      },
    },
    { status: config.status }
  );
}

export class AppError extends Error {
  code: ErrorCode;
  statusCode: number;

  constructor(code: ErrorCode, message?: string) {
    const config = ERROR_MAP[code];
    super(message || config.defaultMessage);
    this.code = code;
    this.statusCode = config.status;
  }
}

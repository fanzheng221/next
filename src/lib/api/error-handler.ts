/**
 * Unified API Error Handler
 *
 * Provides standardized error types and response helpers for API routes.
 * Ensures consistent error responses across all endpoints.
 */

import { z } from 'zod';
import { NextResponse } from 'next/server';

/**
 * API error types
 */
export enum ApiErrorType {
  VALIDATION_ERROR = 'validation_error',
  AUTHENTICATION_ERROR = 'authentication_error',
  AUTHORIZATION_ERROR = 'authorization_error',
  NOT_FOUND_ERROR = 'not_found_error',
  RATE_LIMIT_ERROR = 'rate_limit_error',
  AI_SERVICE_ERROR = 'ai_service_error',
  DATABASE_ERROR = 'database_error',
  INTERNAL_ERROR = 'internal_error',
}

/**
 * API error code to HTTP status code mapping
 */
const ERROR_STATUS_MAP: Record<ApiErrorType, number> = {
  [ApiErrorType.VALIDATION_ERROR]: 400,
  [ApiErrorType.AUTHENTICATION_ERROR]: 401,
  [ApiErrorType.AUTHORIZATION_ERROR]: 403,
  [ApiErrorType.NOT_FOUND_ERROR]: 404,
  [ApiErrorType.RATE_LIMIT_ERROR]: 429,
  [ApiErrorType.AI_SERVICE_ERROR]: 502,
  [ApiErrorType.DATABASE_ERROR]: 503,
  [ApiErrorType.INTERNAL_ERROR]: 500,
};

/**
 * Standard API response format
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  errorCode?: string;
  details?: Record<string, unknown>;
}

/**
 * API Error class
 */
export class ApiError extends Error {
  constructor(
    public type: ApiErrorType,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
  }

  toResponse(): NextResponse<ApiResponse> {
    const status = ERROR_STATUS_MAP[this.type];
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: this.message,
        errorCode: this.type,
        details: this.details,
      },
      { status }
    );
  }
}

/**
 * Convenience error constructors
 */
export class ValidationError extends ApiError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(ApiErrorType.VALIDATION_ERROR, message, details);
  }
}

export class AuthenticationError extends ApiError {
  constructor(message: string = '未登录') {
    super(ApiErrorType.AUTHENTICATION_ERROR, message);
  }
}

export class AuthorizationError extends ApiError {
  constructor(message: string = '无权访问') {
    super(ApiErrorType.AUTHORIZATION_ERROR, message);
  }
}

export class NotFoundError extends ApiError {
  constructor(resource: string) {
    super(ApiErrorType.NOT_FOUND_ERROR, `${resource}不存在`);
  }
}

export class RateLimitError extends ApiError {
  constructor(message: string = '请求过于频繁') {
    super(ApiErrorType.RATE_LIMIT_ERROR, message);
  }
}

export class AIServiceError extends ApiError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(ApiErrorType.AI_SERVICE_ERROR, message, details);
  }
}

export class DatabaseError extends ApiError {
  constructor(message: string = '数据库操作失败') {
    super(ApiErrorType.DATABASE_ERROR, message);
  }
}

export class InternalError extends ApiError {
  constructor(message: string = '服务器内部错误') {
    super(ApiErrorType.INTERNAL_ERROR, message);
  }
}

/**
 * Success response helper
 */
export function successResponse<T>(data: T): NextResponse<ApiResponse<T>> {
  return NextResponse.json<ApiResponse<T>>({
    success: true,
    data,
  });
}

/**
 * Error response helper (for manual error responses)
 */
export function errorResponse(
  error: string | ApiError,
  status?: number
): NextResponse<ApiResponse> {
  if (error instanceof ApiError) {
    return error.toResponse();
  }

  // error is string here
  return NextResponse.json<ApiResponse>(
    {
      success: false,
      error: error as string,
    },
    { status: status || 500 }
  );
}

/**
 * Handle errors in API routes with try/catch
 */
export function handleApiError(error: unknown): NextResponse<ApiResponse> {
  console.error('API Error:', error);

  if (error instanceof ApiError) {
    return error.toResponse();
  }

  if (error instanceof Error) {
    return new InternalError(error.message).toResponse();
  }

  return new InternalError().toResponse();
}

/**
 * Wrap async route handlers with error handling
 */
export async function withErrorHandler<T>(
  handler: () => Promise<NextResponse<ApiResponse<T>>>
): Promise<NextResponse<ApiResponse<T>>> {
  try {
    return await handler();
  } catch (error) {
    return handleApiError(error) as NextResponse<ApiResponse<T>>;
  }
}

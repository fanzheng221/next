/**
 * API Error Handler Unit Tests
 *
 * Tests for unified error handling system.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  ApiError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  RateLimitError,
  AIServiceError,
  DatabaseError,
  InternalError,
  successResponse,
  errorResponse,
  handleApiError,
  withErrorHandler,
  type ApiResponse,
} from '@/lib/api/error-handler'

describe('ApiError', () => {
  describe('toResponse', () => {
    it('should return correct status code for ValidationError', () => {
      const error = new ValidationError('Invalid input')
      const response = error.toResponse()

      expect(response.status).toBe(400)
    })

    it('should return correct status code for AuthenticationError', () => {
      const error = new AuthenticationError()
      const response = error.toResponse()

      expect(response.status).toBe(401)
    })

    it('should return correct status code for AuthorizationError', () => {
      const error = new AuthorizationError()
      const response = error.toResponse()

      expect(response.status).toBe(403)
    })

    it('should return correct status code for NotFoundError', () => {
      const error = new NotFoundError('User')
      const response = error.toResponse()

      expect(response.status).toBe(404)
    })

    it('should return correct status code for RateLimitError', () => {
      const error = new RateLimitError()
      const response = error.toResponse()

      expect(response.status).toBe(429)
    })

    it('should return correct status code for AIServiceError', () => {
      const error = new AIServiceError('AI generation failed')
      const response = error.toResponse()

      expect(response.status).toBe(502)
    })

    it('should return correct status code for DatabaseError', () => {
      const error = new DatabaseError()
      const response = error.toResponse()

      expect(response.status).toBe(503)
    })

    it('should return correct status code for InternalError', () => {
      const error = new InternalError()
      const response = error.toResponse()

      expect(response.status).toBe(500)
    })

    it('should include error message in response body', async () => {
      const error = new ValidationError('Invalid input')
      const response = error.toResponse()
      const body = await response.json() as ApiResponse

      expect(body.success).toBe(false)
      expect(body.error).toBe('Invalid input')
      expect(body.errorCode).toBe('validation_error')
    })

    it('should include details in response body when provided', async () => {
      const details = { field: 'email', value: 'invalid' }
      const error = new ValidationError('Invalid input', details)
      const response = error.toResponse()
      const body = await response.json() as ApiResponse

      expect(body.details).toEqual(details)
    })
  })
})

describe('successResponse', () => {
  it('should return success response with data', async () => {
    const data = { id: '123', name: 'Test' }
    const response = successResponse(data)
    const body = await response.json() as ApiResponse<{ id: string; name: string }>

    expect(body.success).toBe(true)
    expect(body.data).toEqual(data)
  })

  it('should return success response with undefined data', async () => {
    const response = successResponse(undefined)
    const body = await response.json() as ApiResponse

    expect(body.success).toBe(true)
    expect(body.data).toBeUndefined()
  })
})

describe('errorResponse', () => {
  it('should return error response with custom status code', async () => {
    const response = errorResponse('Custom error', 418)
    const body = await response.json() as ApiResponse

    expect(response.status).toBe(418)
    expect(body.success).toBe(false)
    expect(body.error).toBe('Custom error')
  })

  it('should return error response with ApiError instance', async () => {
    const apiError = new NotFoundError('Resource')
    const response = errorResponse(apiError)
    const body = await response.json() as ApiResponse

    expect(body.success).toBe(false)
    expect(body.error).toBe('Resource不存在')
    expect(body.errorCode).toBe('not_found_error')
  })

  it('should default to 500 status code', async () => {
    const response = errorResponse('Unknown error')
    const body = await response.json() as ApiResponse

    expect(response.status).toBe(500)
  })
})

describe('handleApiError', () => {
  it('should handle ApiError instances', async () => {
    const error = new ValidationError('Invalid')
    const response = handleApiError(error)
    const body = await response.json() as ApiResponse

    expect(body.success).toBe(false)
    expect(body.error).toBe('Invalid')
  })

  it('should handle generic Error instances', async () => {
    const error = new Error('Something went wrong')
    const response = handleApiError(error)
    const body = await response.json() as ApiResponse

    expect(body.success).toBe(false)
    expect(body.errorCode).toBe('internal_error')
  })

  it('should handle unknown error types', async () => {
    const response = handleApiError('string error')
    const body = await response.json() as ApiResponse

    expect(body.success).toBe(false)
    expect(body.errorCode).toBe('internal_error')
  })
})

describe('withErrorHandler', () => {
  it('should wrap handler and catch ApiError', async () => {
    const handler = () => {
      throw new ValidationError('Invalid input')
    }

    const wrappedHandler = withErrorHandler(handler)
    const response = await wrappedHandler()
    const body = await response.json() as ApiResponse

    expect(body.success).toBe(false)
    expect(body.error).toBe('Invalid input')
  })

  it('should wrap handler and catch generic Error', async () => {
    const handler = () => {
      throw new Error('Something went wrong')
    }

    const wrappedHandler = withErrorHandler(handler)
    const response = await wrappedHandler()
    const body = await response.json() as ApiResponse

    expect(body.success).toBe(false)
  })

  it('should pass through successful responses', async () => {
    const handler = () => successResponse({ id: '123' })
    const wrappedHandler = withErrorHandler(handler)
    const response = await wrappedHandler()
    const body = await response.json() as ApiResponse

    expect(body.success).toBe(true)
  })
})

describe('Convenience Error Classes', () => {
  describe('ValidationError', () => {
    it('should have default message', () => {
      const error = new ValidationError('Test')
      expect(error.message).toBe('Test')
      expect(error.type).toBe('validation_error')
    })

    it('should accept custom details', () => {
      const details = { field: 'email' }
      const error = new ValidationError('Test', details)
      expect(error.details).toEqual(details)
    })
  })

  describe('AuthenticationError', () => {
    it('should have default message', () => {
      const error = new AuthenticationError()
      expect(error.message).toBe('未登录')
      expect(error.type).toBe('authentication_error')
    })

    it('should accept custom message', () => {
      const error = new AuthenticationError('Custom message')
      expect(error.message).toBe('Custom message')
    })
  })

  describe('AuthorizationError', () => {
    it('should have default message', () => {
      const error = new AuthorizationError()
      expect(error.message).toBe('无权访问')
      expect(error.type).toBe('authorization_error')
    })

    it('should accept custom message', () => {
      const error = new AuthorizationError('Custom message')
      expect(error.message).toBe('Custom message')
    })
  })

  describe('NotFoundError', () => {
    it('should generate message with resource name', () => {
      const error = new NotFoundError('User')
      expect(error.message).toBe('User不存在')
      expect(error.type).toBe('not_found_error')
    })
  })

  describe('RateLimitError', () => {
    it('should have default message', () => {
      const error = new RateLimitError()
      expect(error.message).toBe('请求过于频繁')
      expect(error.type).toBe('rate_limit_error')
    })

    it('should accept custom message', () => {
      const error = new RateLimitError('Custom message')
      expect(error.message).toBe('Custom message')
    })
  })

  describe('AIServiceError', () => {
    it('should have default message', () => {
      const error = new AIServiceError('Test')
      expect(error.message).toBe('Test')
      expect(error.type).toBe('ai_service_error')
    })

    it('should accept details', () => {
      const details = { provider: 'openai' }
      const error = new AIServiceError('Test', details)
      expect(error.details).toEqual(details)
    })
  })

  describe('DatabaseError', () => {
    it('should have default message', () => {
      const error = new DatabaseError()
      expect(error.message).toBe('数据库操作失败')
      expect(error.type).toBe('database_error')
    })

    it('should accept custom message', () => {
      const error = new DatabaseError('Custom message')
      expect(error.message).toBe('Custom message')
    })
  })

  describe('InternalError', () => {
    it('should have default message', () => {
      const error = new InternalError()
      expect(error.message).toBe('服务器内部错误')
      expect(error.type).toBe('internal_error')
    })

    it('should accept custom message', () => {
      const error = new InternalError('Custom message')
      expect(error.message).toBe('Custom message')
    })
  })
})

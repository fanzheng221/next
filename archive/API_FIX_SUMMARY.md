# API Communication Fix Plan - Executive Summary

## Overview

This document provides an executive summary of the comprehensive fix plan for frontend-backend API communication errors (400/500) in the StoryForge AI platform.

**Full Detailed Plan:** `/Users/smart/Desktop/next/api-fix-plan.md`

---

## Problem Statement

### Symptoms

- Multiple API endpoints (`/api/ai/*`, `/api/langchain/*`) returning 400/500 errors
- ZhipuAI API error: "Invalid messages parameter" (Error code 1214)
- Messages sent: `[{"role": "system"}]` - only system message, no user messages

### Root Cause

The `convertToZhipuMessages()` function in `/src/lib/ai/langchain/models/zhipu.ts` filters out messages with empty content. However, LangChain templates create message objects with placeholders like `{title}`, `{theme}` that are **NOT being replaced** with actual values before being sent to the conversion function.

**Key Issue: Template placeholders are not being rendered.**

```
Expected: [{ role: 'user', content: 'Write about My Novel in Fantasy style' }]
Actual:   [{ role: 'user', content: 'Write about {title} in {genre} style' }]
```

### Error Flow

```
API Request → LangChain Chain → ChatPromptTemplate
                                   ↓
                    Template has placeholders: {title}, {genre}
                                   ↓
                    RunnableSequence.invoke(values) → Should render
                                   ↓
                    BUT: Placeholders remain in some flows
                                   ↓
                    convertToZhipuMessages() receives unrendered template
                                   ↓
                    Filters out "suspicious" placeholder-only content
                                   ↓
                    Result: Only system messages remain
                                   ↓
                    ZhipuAI API: Error 1214 - Invalid messages parameter
```

---

## Solution Overview

### Phase 1: Critical Fixes (4-6 hours)

**1.1 Research LangChain Template Rendering**

- Investigate when `ChatPromptTemplate` renders placeholders
- Verify `RunnableSequence` properly passes values through templates
- Create minimal test case for template rendering

**1.2 Fix Template Invocation in Chains**

- Ensure templates receive input values before LLM call
- Verify `RunnableSequence` composition
- Add logging to trace message flow

**1.3 Improve convertToZhipuMessages Error Handling**

- Add detailed logging for debugging
- Add placeholder pattern detection
- Warn when placeholders detected in content
- Provide clear error messages

**1.4 Add Message Content Validation**

- Validate messages before sending to API
- Check for placeholder patterns
- Warn for suspicious message patterns
- Helpful error messages

### Phase 2: Error Handling & Validation (3-4 hours)

**2.1 Standardize API Error Responses**

- Create consistent error response format
- Add error codes for different failure types
- Include request ID for tracing
- Create shared error handler utility

**2.2 Add Input Validation at Service Layer**

- Validate all input parameters
- Check for empty/invalid values
- Provide validation errors with context
- Write tests for validation logic

**2.3 Improve ZhipuAI Client Error Handling**

- Better error messages and retry logic
- Implement exponential backoff for transient failures
- Log full request/response on failure
- Specific guidance for common errors

**2.4 Add Request/Response Logging Middleware**

- Track all AI API calls for debugging
- Mask sensitive data automatically
- Include timing metrics
- No performance impact

### Phase 3: Comprehensive Testing with TDD (4-6 hours)

**3.1 Write Unit Tests for convertToZhipuMessages**

- Test all message conversion scenarios
- Test placeholder detection
- Test edge cases
- Coverage: 100%

**3.2 Write Integration Tests for LangChain Chains**

- Test full chain execution with mocked AI
- Test progress callbacks
- Test error propagation
- Verify template rendering

**3.3 Write API Route Tests**

- Test all API endpoints end-to-end
- Happy path, edge cases, error scenarios
- Zod schema enforcement
- Coverage: 80%+

**3.4 Write E2E Tests with Playwright**

- Test complete user flows
- UI interactions, API calls, error states
- Loading states and progress
- All critical flows

**3.5 Run Test Suite and Verify Coverage**

- Execute all tests
- Verify 80%+ coverage overall
- Fix any failing tests
- Ensure no skipped tests

### Phase 4: Documentation & Verification (2-3 hours)

**4.1 Create API Documentation**

- Document all AI API endpoints
- Request/response schemas
- Error codes and handling
- Usage examples

**4.2 Create Troubleshooting Guide**

- Document common issues and solutions
- Debugging steps
- Logging interpretation
- Performance tips

**4.3 Update Code Comments**

- Add JSDoc comments to functions
- Explain complex logic
- Note edge cases
- Usage examples

**4.4 Run Comprehensive System Tests**

- Start dev server
- Test each API endpoint
- Check logs for issues
- Run full test suite
- Manual UI testing

**4.5 Create Rollback Plan**

- Document steps to revert changes
- List all modified files
- Dependencies and configuration changes
- Quick rollback if needed

---

## Files to Modify

### Core Files

- `/src/lib/ai/langchain/models/zhipu.ts` - Message conversion logic
- `/src/lib/ai/langchain/chains/novel-chain.ts` - Chain execution
- `/src/lib/ai/langchain/prompts/novel-prompts.ts` - Template definitions
- `/src/lib/ai/zhipuai/client.ts` - API client error handling
- `/src/lib/ai/index.ts` - Service layer validation

### API Routes

- `/src/app/api/ai/generate-outline/route.ts`
- `/src/app/api/ai/generate-chapter/route.ts`
- `/src/app/api/ai/generate-characters/route.ts`
- `/src/app/api/ai/polish-content/route.ts`
- `/src/app/api/ai/analyze-scene/route.ts`

### New Files to Create

- `/src/lib/api/error-handler.ts` - Standardized error handling
- `/src/lib/api/logger.ts` - Request/response logging
- `/src/app/api/ai/generate-outline/route.test.ts`
- `/src/app/api/ai/generate-chapter/route.test.ts`
- `/src/app/api/ai/generate-characters/route.test.ts`
- `/e2e/api-communication.spec.ts` - E2E tests
- `/docs/AI_API.md` - API documentation
- `/docs/AI_TROUBLESHOOTING.md` - Troubleshooting guide
- `/docs/API_FIX_ROLLBACK.md` - Rollback plan

---

## Test Strategy

### Unit Tests (Vitest)

- Framework: Vitest
- Coverage Target: 100% for modified functions
- Mocking: Mock external APIs (ZhipuAI, Gemini)
- Files: `*.test.ts`

### Integration Tests (Vitest)

- Framework: Vitest
- Coverage Target: All chain execution paths
- Mocking: Mock LLM responses, test chain logic
- Files: `*.test.ts`

### API Tests (Vitest)

- Framework: Vitest
- Coverage Target: 80%+ for API routes
- Scope: Request validation, error handling, response format
- Files: `route.test.ts`

### E2E Tests (Playwright)

- Framework: Playwright
- Coverage Target: All critical user flows
- Scope: UI interactions, API calls, error states
- Files: `*.spec.ts`

---

## Success Metrics

- [ ] All API endpoints return 200 OK for valid inputs
- [ ] Test coverage > 80% overall (100% for critical functions)
- [ ] No 400/500 errors for normal operations
- [ ] Error messages are helpful and actionable
- [ ] Logging provides sufficient debugging information
- [ ] Documentation is complete and accurate
- [ ] Rollback plan is documented and tested

---

## Timeline Estimate

| Phase                   | Duration        | Dependencies |
| ----------------------- | --------------- | ------------ |
| Phase 1: Critical Fixes | 4-6 hours       | None         |
| Phase 2: Error Handling | 3-4 hours       | Phase 1      |
| Phase 3: Testing        | 4-6 hours       | Phase 2      |
| Phase 4: Documentation  | 2-3 hours       | Phase 3      |
| **Total**               | **13-19 hours** | -            |

---

## Key Decisions

| Decision                      | Rationale                                                |
| ----------------------------- | -------------------------------------------------------- |
| Use TDD approach              | Ensures comprehensive test coverage, prevents regression |
| Improve logging before fixing | Helps diagnose root cause, aids future debugging         |
| Standardize error responses   | Improves frontend error handling and user experience     |
| Add placeholder detection     | Catches template rendering issues early                  |
| Document everything           | Reduces onboarding time, helps future maintenance        |

---

## Next Steps

1. **Review the detailed plan** at `/Users/smart/Desktop/next/api-fix-plan.md`
2. **Confirm the approach** and any adjustments needed
3. **Begin Phase 1** - Start with research into template rendering
4. **Follow TDD methodology** - Write tests first, then implement fixes
5. **Update progress** in `task-plan.md` as work progresses

---

## Risk Assessment

| Risk                                             | Impact | Probability | Mitigation                                  |
| ------------------------------------------------ | ------ | ----------- | ------------------------------------------- |
| Template rendering requires architectural change | High   | Low         | Research first, have fallback plan          |
| Fixing conversion breaks existing functionality  | High   | Medium      | Comprehensive test coverage                 |
| Performance impact from logging                  | Low    | Low         | Minimal overhead, can disable in production |
| Rollback needed after deployment                 | High   | Low         | Detailed rollback plan, quick verification  |

---

## Contact & Support

For questions or issues during implementation:

1. Refer to `/docs/AI_TROUBLESHOOTING.md`
2. Check logs with debug mode enabled
3. Review test failures for guidance
4. Use rollback plan if needed

---

**Version:** 1.0
**Created:** 2026-02-09
**Author:** AI Assistant (Sisyphus-Junior)
**Status:** Ready for execution

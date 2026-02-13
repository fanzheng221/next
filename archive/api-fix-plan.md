# API Communication Fix Plan - Frontend-Backend Errors (400/500)

<!--
  WHAT: Fix API communication errors between frontend and backend for ZhipuAI/LangChain integration
  WHY: Multiple API endpoints returning 400/500 errors due to message construction issues
  WHEN: 2026-02-09
-->

## Executive Summary

This plan addresses critical API communication errors in the StoryForge AI platform. Root cause analysis reveals that LangChain ChatPromptTemplates with unrendered placeholders are being sent to ZhipuAI, causing "Invalid messages parameter" errors (Error code 1214).

**Primary Issue**: Template variables like `{title}`, `{genre}`, `{theme}` are not being replaced with actual values before the messages reach the `convertToZhipuMessages()` function, which then filters out messages containing these placeholders, leaving only system messages that ZhipuAI rejects.

## Current Phase

**Phase 0: Analysis & Planning** - in_progress

## Root Cause Analysis

### Error Flow Diagram

```
User Request → API Route → AIService.generateNovelOutline()
                     ↓
           LangChain RunnableSequence
                     ↓
  ChatPromptTemplate.fromMessages([
    ['system', '你是一位专业的小说作家...'],
    ['human', '小说标题: {title}\n主题: {theme}']  // ← Placeholder!
  ])
                     ↓
  RunnableSequence.invoke({ title: 'My Novel', theme: 'Adventure' })
                     ↓
  Template SHOULD render values but doesn't in some flows
                     ↓
  convertToZhipuMessages() receives:
    [{ role: 'system', content: '...' },
     { role: 'user', content: '小说标题: {title}\n主题: {theme}' }]
                     ↓
  Filters out "empty" content (contains placeholders)
                     ↓
  Result: [{ role: 'system', content: '...' }]
                     ↓
  ZhipuAI API: "Invalid messages parameter" (Error 1214)
```

### Key Finding

The `convertToZhipuMessages()` function at `/src/lib/ai/langchain/models/zhipu.ts:27-29, 33-35, 39-41` filters out messages with empty/whitespace-only content:

```typescript
if (!content.trim()) continue; // THIS IS THE ISSUE
```

However, the human messages contain placeholders like `{title}` which are NOT empty strings, so they should NOT be filtered out by this logic. This suggests the issue might be:

1. **Placeholder detection**: The content might be just `{title}` without the template text around it
2. **Template not rendering**: The ChatPromptTemplate might not be properly rendering values
3. **Different flow**: Some code paths bypass the template rendering

### Affected Files

**Core Issue:**

- `/src/lib/ai/langchain/models/zhipu.ts:13-73` - Message conversion logic
- `/src/lib/ai/langchain/chains/novel-chain.ts:68-69` - Chain execution

**Affected API Routes:**

- `/src/app/api/ai/generate-outline/route.ts`
- `/src/app/api/ai/generate-chapter/route.ts`
- `/src/app/api/ai/generate-characters/route.ts`
- All `/api/ai/*` endpoints
- All `/api/langchain/*` endpoints

## Phases

### Phase 1: Critical Fixes - Message Construction & Template Rendering

**Status:** pending

#### 1.1 Research LangChain Template Rendering Behavior

**Task:** Understand when ChatPromptTemplate renders placeholders and verify if RunnableSequence properly passes values.

**Investigation Steps:**

1. Read LangChain documentation on ChatPromptTemplate
2. Create a minimal test case to verify template rendering
3. Add logging to see what messages are passed through each step

**Files to Investigate:**

- `/src/lib/ai/langchain/prompts/novel-prompts.ts` - Template definitions
- `/src/lib/ai/langchain/chains/novel-chain.ts:69` - Template usage

**Expected Behavior:**

```typescript
const prompt = ChatPromptTemplate.fromMessages([
  ['system', 'You are a writer.'],
  ['human', 'Write a {genre} novel about {theme}'],
]);

const formatted = await prompt.formatMessages({
  genre: 'fantasy',
  theme: 'adventure',
});
// Should produce: [{ role: 'system', content: '...' },
//                   { role: 'user', content: 'Write a fantasy novel about adventure' }]
```

**Risk Assessment:**

- Low: Template rendering is well-tested in LangChain
- High: If template isn't rendering, indicates deeper architectural issue

**Success Criteria:**

- Verify templates render values correctly when invoked with input
- Identify if any code path bypasses rendering

---

#### 1.2 Fix Template Invocation in Chains

**Task:** Ensure templates receive input values before LLM call and verify RunnableSequence properly passes values through templates.

**Files to Modify:**

- `/src/lib/ai/langchain/chains/novel-chain.ts:69`
- `/src/lib/ai/langchain/chains/novel-chain.ts:72`

**Current Code:**

```typescript
const outlineChain = RunnableSequence.from([
  novelOutlineTemplate, // ← Template
  llm as any, // ← Should receive formatted messages
  stringParser,
]);
```

**Investigation:**

1. Add logging to see messages passed to LLM
2. Verify if template is being called with correct input
3. Check if there are multiple invocation paths

**Potential Fixes:**

1. Ensure input values are passed correctly through the chain
2. Add explicit template formatting if needed
3. Verify RunnableSequence composition is correct

**Test Cases to Write:**

```typescript
// Test template rendering
it('should render template with provided values', async () => {
  const formatted = await novelOutlineTemplate.formatMessages({
    title: 'Test Novel',
    genre: 'Fantasy',
    theme: 'Adventure',
    chapterCount: 5,
  });

  expect(formatted[0].content).toContain('Fantasy');
  expect(formatted[1].content).toContain('Test Novel');
  expect(formatted[1].content).not.toContain('{title}');
});

// Test chain with template
it('should invoke LLM with formatted messages', async () => {
  const llm = createZhipuLLM({ model: 'glm-4-flash' });
  const spy = vi.spyOn(llm, '_generate');

  const chain = RunnableSequence.from([novelOutlineTemplate, llm, stringParser]);

  await chain.invoke({
    title: 'Test Novel',
    genre: 'Fantasy',
    theme: 'Adventure',
    chapterCount: 5,
  });

  expect(spy).toHaveBeenCalledWith(
    expect.arrayContaining([
      expect.objectContaining({
        content: expect.not.stringMatching(/\{.*\}/), // No placeholders
      }),
    ]),
    expect.any(Object)
  );
});
```

**Success Criteria:**

- Templates render values correctly
- No placeholders in messages sent to LLM
- Chain execution passes values through correctly

---

#### 1.3 Improve convertToZhipuMessages Error Handling

**Task:** Add detailed logging and better validation to diagnose message conversion issues.

**File to Modify:** `/src/lib/ai/langchain/models/zhipu.ts:13-73`

**Current Implementation:**

```typescript
function convertToZhipuMessages(messages: any[]): ChatMessage[] {
  const result: ChatMessage[] = [];

  for (const msg of messages) {
    if (!msg) continue;

    // ... conversion logic ...

    if (!content.trim()) continue; // ← Silent filtering
  }

  return result;
}
```

**Proposed Changes:**

```typescript
function convertToZhipuMessages(
  messages: any[],
  options?: { debug?: boolean; allowPlaceholders?: boolean }
): ChatMessage[] {
  const { debug = false, allowPlaceholders = false } = options || {};
  const result: ChatMessage[] = [];
  const filtered: Array<{ msg: any; reason: string }> = [];

  // Log input for debugging
  if (debug) {
    console.log('[convertToZhipuMessages] Input messages:', JSON.stringify(messages, null, 2));
  }

  for (const msg of messages) {
    if (!msg) {
      filtered.push({ msg, reason: 'null or undefined message' });
      continue;
    }

    let chatMessage: ChatMessage | null = null;

    // ... existing conversion logic ...

    // NEW: Check for placeholder patterns
    if (!allowPlaceholders && content.match(/\{[a-zA-Z_]+\}/)) {
      filtered.push({
        msg,
        reason: `contains placeholder: ${content.match(/\{[a-zA-Z_]+\}/)?.[0]}`,
      });
      console.warn(
        '[convertToZhipuMessages] Placeholder detected in message content.',
        'This usually indicates the template was not rendered.',
        'Content:',
        content.substring(0, 100)
      );
      continue;
    }

    // NEW: Check for suspiciously short content
    if (content.length < 10 && content.match(/^[a-z_]+$/)) {
      filtered.push({
        msg,
        reason: `suspiciously short content (likely placeholder): ${content}`,
      });
      console.warn('[convertToZhipuMessages] Suspicious content detected.', 'Content:', content);
      continue;
    }

    if (chatMessage) {
      result.push(chatMessage);
    }
  }

  // Log filtered messages
  if (debug && filtered.length > 0) {
    console.log('[convertToZhipuMessages] Filtered messages:', JSON.stringify(filtered, null, 2));
  }

  // Log result
  if (debug) {
    console.log('[convertToZhipuMessages] Output messages:', JSON.stringify(result, null, 2));
  }

  // NEW: Provide helpful error if result is empty
  if (result.length === 0 && messages.length > 0) {
    console.error('[convertToZhipuMessages] No valid messages after conversion!');
    console.error('[convertToZhipuMessages] Input messages:', JSON.stringify(messages, null, 2));
    console.error('[convertToZhipuMessages] Filtered messages:', JSON.stringify(filtered, null, 2));
    throw new Error(
      'No valid messages to send to ZhipuAI API after conversion. ' +
        'This usually indicates template rendering issues. ' +
        'Enable debug mode to see details.'
    );
  }

  return result;
}
```

**Test Cases:**

```typescript
describe('convertToZhipuMessages - Error Handling', () => {
  it('should log filtered messages when debug is enabled', () => {
    const consoleSpy = vi.spyOn(console, 'log');

    const messages = [
      { role: 'system', content: 'System message' },
      { role: 'user', content: '' }, // Will be filtered
    ];

    const result = convertToZhipuMessages(messages, { debug: true });

    expect(consoleSpy).toHaveBeenCalledWith(
      '[convertToZhipuMessages] Filtered messages:',
      expect.any(Array)
    );
    expect(result).toHaveLength(1);
  });

  it('should detect placeholder patterns and warn', () => {
    const consoleSpy = vi.spyOn(console, 'warn');

    const messages = [
      { role: 'system', content: 'You are a helper' },
      { role: 'user', content: '{title}' }, // Placeholder!
    ];

    const result = convertToZhipuMessages(messages);

    expect(consoleSpy).toHaveBeenCalledWith(
      '[convertToZhipuMessages] Placeholder detected in message content.',
      expect.any(String),
      expect.any(String),
      '{title}'
    );
    expect(result).toHaveLength(1); // Only system message
  });

  it('should throw error when all messages are filtered', () => {
    const consoleSpy = vi.spyOn(console, 'error');

    const messages = [
      { role: 'user', content: '{title}' },
      { role: 'user', content: '{genre}' },
    ];

    expect(() => convertToZhipuMessages(messages)).toThrow(
      'No valid messages to send to ZhipuAI API after conversion'
    );
  });

  it('should allow placeholders when explicitly enabled', () => {
    const messages = [
      { role: 'system', content: 'You are a helper' },
      { role: 'user', content: 'Write about {title}' },
    ];

    const result = convertToZhipuMessages(messages, { allowPlaceholders: true });

    expect(result).toHaveLength(2);
  });
});
```

**Success Criteria:**

- Detailed logging helps diagnose issues
- Placeholder detection catches template rendering problems
- Clear error messages guide debugging
- No silent failures

---

#### 1.4 Add Message Content Validation

**Task:** Validate message content before sending to API to catch errors early.

**File to Modify:** `/src/lib/ai/langchain/models/zhipu.ts:132-138`

**Proposed Changes:**

```typescript
async _generate(messages: any, options?: any, callbacks?: any): Promise<any> {
  // Enable debug mode in development
  const debug = process.env.NODE_ENV === 'development';

  try {
    const zhipuMessages = convertToZhipuMessages(messages, { debug });

    // Additional validation
    if (zhipuMessages.length === 0) {
      console.error('[_generate] No messages after conversion:', JSON.stringify(messages, null, 2));
      throw new Error('No valid messages to send to ZhipuAI API after conversion');
    }

    // Check if we have at least one user message
    const hasUserMessage = zhipuMessages.some(m => m.role === 'user');
    if (!hasUserMessage) {
      console.warn('[_generate] No user messages found. This may cause API errors.');
      console.warn('[_generate] Messages:', JSON.stringify(zhipuMessages, null, 2));
    }

    const result = await generateText(zhipuMessages, {
      model: this.model,
      temperature: this.temperature,
      maxTokens: this.maxTokens,
      topP: this.topP,
    });

    return {
      generations: [
        {
          text: result,
          generationInfo: {},
        },
      ],
      llmOutput: {
        tokenUsage: {
          totalTokens: result?.length || 0,
          promptTokens: zhipuMessages.reduce(
            (sum: number, m: ChatMessage) => sum + m.content.length,
            0
          ),
          completionTokens: result?.length || 0,
        },
      },
    };
  } catch (error) {
    console.error('[_generate] Error generating text:', error);
    console.error('[_generate] Original messages:', JSON.stringify(messages, null, 2));
    throw error;
  }
}
```

**Test Cases:**

```typescript
describe('ZhipuLLM._generate - Validation', () => {
  it('should throw error when no messages after conversion', async () => {
    const llm = createZhipuLLM({ model: 'glm-4-flash' });

    const messages = [
      { role: 'user', content: '{title}' }, // Placeholder, will be filtered
    ];

    await expect(llm._generate(messages)).rejects.toThrow(
      'No valid messages to send to ZhipuAI API after conversion'
    );
  });

  it('should warn when no user messages present', async () => {
    const consoleSpy = vi.spyOn(console, 'warn');
    const mockGenerateText = vi.mocked(generateText);
    mockGenerateText.mockResolvedValue('Response');

    const llm = createZhipuLLM({ model: 'glm-4-flash' });

    const messages = [{ role: 'system', content: 'System message' }];

    await llm._generate(messages);

    expect(consoleSpy).toHaveBeenCalledWith(
      '[_generate] No user messages found. This may cause API errors.',
      expect.any(String)
    );
  });

  it('should handle errors and log original messages', async () => {
    const consoleSpy = vi.spyOn(console, 'error');
    const mockGenerateText = vi.mocked(generateText);
    mockGenerateText.mockRejectedValue(new Error('API Error'));

    const llm = createZhipuLLM({ model: 'glm-4-flash' });

    const messages = [
      { role: 'system', content: 'System' },
      { role: 'user', content: 'User message' },
    ];

    await expect(llm._generate(messages)).rejects.toThrow('API Error');
    expect(consoleSpy).toHaveBeenCalledWith(
      '[_generate] Error generating text:',
      expect.any(Error)
    );
  });
});
```

**Success Criteria:**

- Validation catches errors before API call
- Clear warnings for suspicious message patterns
- Original messages logged on error for debugging
- Helpful error messages for troubleshooting

---

### Phase 2: Error Handling & Validation Improvements

**Status:** pending

#### 2.1 Standardize API Error Responses

**Task:** Create consistent error response format across all AI API endpoints.

**Create New File:** `/src/lib/api/error-handler.ts`

```typescript
/**
 * Standardized error handler for API routes
 */

import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export enum ErrorCode {
  // Validation errors (400)
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD = 'MISSING_REQUIRED_FIELD',

  // AI API errors (500)
  AI_API_ERROR = 'AI_API_ERROR',
  TEMPLATE_RENDERING_ERROR = 'TEMPLATE_RENDERING_ERROR',
  MESSAGE_CONVERSION_ERROR = 'MESSAGE_CONVERSION_ERROR',

  // Service errors (500)
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: any;
    requestId?: string;
    timestamp: string;
  };
}

export function createErrorResponse(
  code: ErrorCode,
  message: string,
  details?: any,
  status: number = 500
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        details,
        requestId: generateRequestId(),
        timestamp: new Date().toISOString(),
      },
    },
    { status }
  );
}

export function handleZodError(error: ZodError): NextResponse<ApiErrorResponse> {
  return createErrorResponse(
    ErrorCode.VALIDATION_ERROR,
    '参数验证失败',
    {
      issues: error.issues,
      // Simplified message for common cases
      summary: error.issues[0]?.message || '请检查输入参数',
    },
    400
  );
}

export function handleAiError(error: Error, context?: string): NextResponse<ApiErrorResponse> {
  const message = context ? `${context}失败: ${error.message}` : error.message || 'AI服务调用失败';

  let code = ErrorCode.AI_API_ERROR;

  // Detect specific error types
  if (error.message.includes('Invalid messages parameter') || error.message.includes('1214')) {
    code = ErrorCode.MESSAGE_CONVERSION_ERROR;
    message = '消息格式错误: 模板可能未正确渲染';
  }

  if (error.message.includes('No valid messages') || error.message.includes('template')) {
    code = ErrorCode.TEMPLATE_RENDERING_ERROR;
    message = '模板渲染错误: 无法生成有效的消息';
  }

  return createErrorResponse(code, message, {
    originalError: error.message,
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
  });
}

function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substring(7)}`;
}
```

**Usage Example:**

```typescript
// In API route
import { handleZodError, handleAiError, createErrorResponse } from '@/lib/api/error-handler';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const params = generateOutlineSchema.parse(body);

    const outline = await aiService.generateNovelOutline(params);

    return NextResponse.json({ success: true, data: { outline } });
  } catch (error) {
    console.error('Generate outline error:', error);

    if (error instanceof ZodError) {
      return handleZodError(error);
    }

    return handleAiError(error, '生成大纲');
  }
}
```

**Test Cases:**

```typescript
describe('Error Handler', () => {
  it('should create consistent error response format', () => {
    const response = createErrorResponse(
      ErrorCode.VALIDATION_ERROR,
      'Invalid input',
      { field: 'title' },
      400
    );

    const json = response.json();
    expect(json).toMatchObject({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: { field: 'title' },
        requestId: expect.stringMatching(/^req_\d+_[a-z0-9]+$/),
        timestamp: expect.any(String),
      },
    });
  });

  it('should handle ZodError correctly', () => {
    const zodError = new ZodError([
      {
        code: 'invalid_type',
        path: ['title'],
        message: 'Title is required',
      },
    ]);

    const response = handleZodError(zodError);
    const json = response.json();

    expect(response.status).toBe(400);
    expect(json.error.code).toBe('VALIDATION_ERROR');
    expect(json.error.details.issues).toHaveLength(1);
  });

  it('should detect message conversion errors', () => {
    const error = new Error('Invalid messages parameter (code: 1214)');

    const response = handleAiError(error, 'Generation failed');
    const json = response.json();

    expect(json.error.code).toBe('MESSAGE_CONVERSION_ERROR');
    expect(json.error.message).toContain('模板可能未正确渲染');
  });
});
```

**Files to Update:**

- `/src/app/api/ai/generate-outline/route.ts`
- `/src/app/api/ai/generate-chapter/route.ts`
- `/src/app/api/ai/generate-characters/route.ts`
- All `/api/ai/*` routes

**Success Criteria:**

- All API errors have consistent format
- Error codes are meaningful and actionable
- Request IDs enable tracing
- Development mode includes stack traces

---

#### 2.2 Add Input Validation at Service Layer

**Task:** Add comprehensive validation before AI calls to catch invalid inputs early.

**File to Modify:** `/src/lib/ai/index.ts`

**Proposed Changes:**

```typescript
/**
 * Validation helper functions
 */

function validateString(value: unknown, fieldName: string, minLength: number = 1): string {
  if (typeof value !== 'string') {
    throw new Error(`${fieldName} must be a string`);
  }
  if (value.trim().length < minLength) {
    throw new Error(`${fieldName} must be at least ${minLength} characters`);
  }
  return value.trim();
}

function validateNumber(value: unknown, fieldName: string, min: number, max: number): number {
  if (typeof value !== 'number') {
    throw new Error(`${fieldName} must be a number`);
  }
  if (value < min || value > max) {
    throw new Error(`${fieldName} must be between ${min} and ${max}`);
  }
  return value;
}

/**
 * Updated AIService methods with validation
 */

export class AIService {
  async generateNovelOutline(options: NovelOutlineOptions): Promise<string> {
    // Validate inputs
    const title = validateString(options.title, 'title', 1);
    const genre = validateString(options.genre, 'genre', 1);
    const theme = validateString(options.theme, 'theme', 1);
    const chapterCount = validateNumber(options.chapterCount, 'chapterCount', 1, 100);

    // Call API with validated inputs
    const result = await generateOutline({
      title,
      genre,
      theme,
      chapterCount,
    });

    return result || '';
  }

  async generateChapterContent(options: ChapterGenerationOptions): Promise<string> {
    // Validate inputs
    const outline = validateString(options.outline, 'outline', 10);
    const chapterTitle = validateString(options.chapterTitle, 'chapterTitle', 1);
    const chapterNumber = validateNumber(options.chapterNumber, 'chapterNumber', 1, 1000);
    const previousContext = options.previousContext
      ? validateString(options.previousContext, 'previousContext', 0)
      : undefined;
    const targetWords = options.targetWords
      ? validateNumber(options.targetWords, 'targetWords', 100, 20000)
      : 3000;

    // Call API with validated inputs
    const result = await generateChapter({
      outline,
      chapterTitle,
      chapterNumber,
      previousContext,
      targetWords,
    });

    return result || '';
  }

  async generateCharacters(params: {
    genre: string;
    theme: string;
    count?: number;
  }): Promise<any[]> {
    // Validate inputs
    const genre = validateString(params.genre, 'genre', 1);
    const theme = validateString(params.theme, 'theme', 1);
    const count = validateNumber(params.count || 3, 'count', 1, 10);

    // ... rest of implementation
  }
}
```

**Test Cases:**

```typescript
describe('AIService Validation', () => {
  it('should validate novel outline inputs', async () => {
    const service = new AIService();

    await expect(
      service.generateNovelOutline({ title: '', genre: 'Fantasy', theme: 'Test', chapterCount: 5 })
    ).rejects.toThrow('title must be at least 1 characters');

    await expect(
      service.generateNovelOutline({ title: 'Test', genre: '', theme: 'Test', chapterCount: 5 })
    ).rejects.toThrow('genre must be at least 1 characters');

    await expect(
      service.generateNovelOutline({
        title: 'Test',
        genre: 'Fantasy',
        theme: 'Test',
        chapterCount: 0,
      })
    ).rejects.toThrow('chapterCount must be between 1 and 100');
  });

  it('should validate chapter generation inputs', async () => {
    const service = new AIService();

    await expect(
      service.generateChapterContent({ outline: '', chapterTitle: 'Test', chapterNumber: 1 })
    ).rejects.toThrow('outline must be at least 10 characters');

    await expect(
      service.generateChapterContent({
        outline: 'Test outline content',
        chapterTitle: '',
        chapterNumber: 1,
      })
    ).rejects.toThrow('chapterTitle must be at least 1 characters');
  });
});
```

**Success Criteria:**

- All inputs validated before AI calls
- Clear error messages for invalid inputs
- Edge cases handled (empty strings, zero values, etc.)
- Validation tests cover all methods

---

#### 2.3 Improve ZhipuAI Client Error Handling

**Task:** Add better error messages and retry logic for transient failures.

**File to Modify:** `/src/lib/ai/zhipuai/client.ts:30-61`

**Proposed Changes:**

```typescript
import { retry } from '@lifeomic/attempt-retry'; // or custom retry logic

/**
 * Error types
 */
export class ZhipuAIError extends Error {
  constructor(
    public code: string,
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'ZhipuAIError';
  }
}

/**
 * Retry configuration
 */
const RETRY_CONFIG = {
  maxAttempts: 3,
  delay: 1000,
  factor: 2,
  retryableErrors: ['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN'],
  retryableStatusCodes: [429, 500, 502, 503, 504],
};

/**
 * Generate text with retry logic
 */
export async function generateText(
  messages: ChatMessage[],
  options?: {
    model?: string;
    temperature?: number;
    topP?: number;
    maxTokens?: number;
    stream?: boolean;
  }
): Promise<string> {
  const logPrefix = `[generateText ${options?.model || 'glm-4-flash'}]`;

  try {
    console.log(`${logPrefix} Sending request with ${messages.length} messages`);

    const response = await retry(async () => {
      try {
        const res = await zhipuai.chat.completions.create({
          model: options?.model || 'glm-4-flash',
          messages,
          temperature: options?.temperature || 0.7,
          top_p: options?.topP || 0.9,
        });

        return res;
      } catch (error: any) {
        // Determine if error is retryable
        const isRetryable =
          RETRY_CONFIG.retryableErrors.includes(error?.code) ||
          RETRY_CONFIG.retryableStatusCodes.includes(error?.status) ||
          error?.message?.includes('timeout') ||
          error?.message?.includes('network');

        if (isRetryable) {
          console.warn(`${logPrefix} Retrying due to error:`, error.message);
          throw error; // Let retry mechanism handle it
        }

        // Non-retryable error - throw immediately
        throw new ZhipuAIError(
          error?.code || 'UNKNOWN',
          error?.status || 500,
          error?.message || 'Unknown error'
        );
      }
    }, RETRY_CONFIG);

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new ZhipuAIError('EMPTY_RESPONSE', 500, 'Empty response from ZhipuAI');
    }

    console.log(`${logPrefix} Success. Response length: ${content.length} chars`);
    return content;
  } catch (error: any) {
    // Handle specific errors with helpful messages
    if (error instanceof ZhipuAIError) {
      console.error(`${logPrefix} ZhipuAI API Error:`, {
        code: error.code,
        statusCode: error.statusCode,
        message: error.message,
      });

      // Provide specific guidance for known errors
      if (error.statusCode === 400 && error.code === '1214') {
        console.error(`${logPrefix} Invalid messages parameter. Check:`, {
          messageCount: messages.length,
          messages: messages.map((m, i) => ({
            index: i,
            role: m.role,
            contentLength: m.content.length,
            contentPreview: m.content.substring(0, 50),
            hasPlaceholders: !!m.content.match(/\{[a-zA-Z_]+\}/),
          })),
        });
      }

      throw error;
    }

    // Unexpected error
    console.error(`${logPrefix} Unexpected error:`, error);
    throw new Error(`Failed to generate text: ${error.message}`);
  }
}
```

**Test Cases:**

```typescript
describe('generateText - Error Handling', () => {
  it('should retry on network errors', async () => {
    const mockZhipuai = vi.mocked(zhipuai.chat.completions.create);
    const attempts: number[] = [];

    mockZhipuai
      .mockImplementationOnce(() => {
        throw { code: 'ECONNRESET', message: 'Connection reset' };
      })
      .mockImplementationOnce(() => {
        throw { code: 'ETIMEDOUT', message: 'Timeout' };
      })
      .mockImplementationOnce(() => {
        return { choices: [{ message: { content: 'Success' } }] };
      });

    const result = await generateText([{ role: 'user', content: 'Test' }]);

    expect(result).toBe('Success');
    expect(mockZhipuai).toHaveBeenCalledTimes(3);
  });

  it('should not retry on validation errors', async () => {
    const mockZhipuai = vi.mocked(zhipuai.chat.completions.create);
    mockZhipuai.mockRejectedValueOnce({
      status: 400,
      code: '1214',
      message: 'Invalid messages parameter',
    });

    await expect(generateText([{ role: 'system', content: 'Test' }])).rejects.toThrow(ZhipuAIError);

    expect(mockZhipuai).toHaveBeenCalledTimes(1); // No retry
  });

  it('should provide detailed logging for 1214 errors', async () => {
    const consoleSpy = vi.spyOn(console, 'error');
    const mockZhipuai = vi.mocked(zhipuai.chat.completions.create);
    mockZhipuai.mockRejectedValueOnce({
      status: 400,
      code: '1214',
      message: 'Invalid messages parameter',
    });

    await expect(
      generateText([
        { role: 'system', content: 'System' },
        { role: 'user', content: '{title}' },
      ])
    ).rejects.toThrow();

    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining('Invalid messages parameter'),
      expect.objectContaining({
        messageCount: 2,
        messages: expect.arrayContaining([
          expect.objectContaining({
            hasPlaceholders: true,
          }),
        ]),
      })
    );
  });
});
```

**Success Criteria:**

- Retry logic handles transient failures
- Non-retryable errors fail immediately
- Detailed logging helps debugging
- Specific guidance for common errors (1214)

---

#### 2.4 Add Request/Response Logging Middleware

**Task:** Track API calls for debugging and monitoring.

**Create New File:** `/src/lib/api/logger.ts`

```typescript
/**
 * API Request/Response Logger
 *
 * Logs all AI API calls with timing metrics
 * Masks sensitive data before logging
 */

import { performance } from 'perf_hooks';

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  requestId: string;
  action: string;
  duration?: number;
  success?: boolean;
  error?: string;
  data?: any;
}

class ApiLogger {
  private logs: LogEntry[] = [];
  private maxLogs = 1000; // Keep last 1000 logs

  private shouldLog(level: LogLevel): boolean {
    if (process.env.NODE_ENV === 'production') {
      return level === 'error' || level === 'warn';
    }
    return true;
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  }

  private maskSensitiveData(data: any): any {
    if (!data) return data;

    const sensitiveKeys = ['apiKey', 'token', 'password', 'secret'];
    const masked = { ...data };

    for (const key in masked) {
      if (sensitiveKeys.some((k) => key.toLowerCase().includes(k))) {
        masked[key] = '***MASKED***';
      } else if (typeof masked[key] === 'object') {
        masked[key] = this.maskSensitiveData(masked[key]);
      }
    }

    return masked;
  }

  log(entry: Omit<LogEntry, 'timestamp' | 'requestId'>): void {
    const logEntry: LogEntry = {
      ...entry,
      timestamp: new Date().toISOString(),
      requestId: this.generateRequestId(),
    };

    if (!this.shouldLog(logEntry.level)) {
      return;
    }

    // Mask sensitive data
    if (logEntry.data) {
      logEntry.data = this.maskSensitiveData(logEntry.data);
    }

    // Add to logs
    this.logs.push(logEntry);

    // Trim if too many logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Console output
    const prefix = `[${logEntry.timestamp}] [${logEntry.requestId}]`;
    const message = `${prefix} ${logEntry.action}`;

    switch (logEntry.level) {
      case 'error':
        console.error(message, logEntry.error, logEntry.data);
        break;
      case 'warn':
        console.warn(message, logEntry.data);
        break;
      case 'info':
        console.info(message, logEntry.data);
        break;
      case 'debug':
        console.debug(message, logEntry.data);
        break;
    }
  }

  startRequest(action: string, data?: any): () => void {
    const requestId = this.generateRequestId();
    const startTime = performance.now();

    this.log({
      level: 'debug',
      requestId,
      action: `${action} - START`,
      data,
    });

    return () => {
      const duration = performance.now() - startTime;
      this.log({
        level: 'info',
        requestId,
        action: `${action} - END`,
        duration,
        success: true,
      });
    };
  }

  logError(action: string, error: Error, data?: any): void {
    this.log({
      level: 'error',
      action: `${action} - ERROR`,
      success: false,
      error: error.message,
      data: {
        ...data,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      },
    });
  }

  getLogs(filter?: { action?: string; level?: LogLevel }): LogEntry[] {
    let filtered = [...this.logs];

    if (filter?.action) {
      filtered = filtered.filter((log) => log.action.includes(filter.action));
    }

    if (filter?.level) {
      filtered = filtered.filter((log) => log.level === filter.level);
    }

    return filtered;
  }
}

export const apiLogger = new ApiLogger();
```

**Usage Example:**

```typescript
// In API route or service
import { apiLogger } from '@/lib/api/logger';

export async function POST(request: NextRequest) {
  const endRequest = apiLogger.startRequest('generateOutline', { title: 'Test' });

  try {
    const body = await request.json();
    const outline = await aiService.generateNovelOutline(body);

    endRequest();
    return NextResponse.json({ success: true, data: { outline } });
  } catch (error) {
    apiLogger.logError('generateOutline', error as Error, { input: body });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
```

**Test Cases:**

```typescript
describe('ApiLogger', () => {
  it('should log request start and end', () => {
    const logger = new ApiLogger();
    const endRequest = logger.startRequest('testAction', { data: 'test' });

    expect(logger.getLogs()).toHaveLength(1);
    expect(logger.getLogs()[0].action).toBe('testAction - START');

    endRequest();

    expect(logger.getLogs()).toHaveLength(2);
    expect(logger.getLogs()[1].action).toBe('testAction - END');
    expect(logger.getLogs()[1].duration).toBeDefined();
  });

  it('should mask sensitive data', () => {
    const logger = new ApiLogger();
    logger.log({
      level: 'info',
      action: 'test',
      data: { apiKey: 'secret', token: 'token123', normalData: 'value' },
    });

    const logs = logger.getLogs();
    expect(logs[0].data?.apiKey).toBe('***MASKED***');
    expect(logs[0].data?.token).toBe('***MASKED***');
    expect(logs[0].data?.normalData).toBe('value');
  });

  it('should filter logs', () => {
    const logger = new ApiLogger();
    logger.log({ level: 'info', action: 'action1', data: {} });
    logger.log({ level: 'error', action: 'action2', data: {} });
    logger.log({ level: 'info', action: 'action1', data: {} });

    const infoLogs = logger.getLogs({ level: 'info' });
    expect(infoLogs).toHaveLength(2);

    const action1Logs = logger.getLogs({ action: 'action1' });
    expect(action1Logs).toHaveLength(2);
  });
});
```

**Success Criteria:**

- All API calls logged with timing
- Sensitive data masked automatically
- Logs can be filtered by action/level
- No performance impact (minimal overhead)

---

### Phase 3: Comprehensive Testing with TDD

**Status:** pending

#### 3.1 Write Unit Tests for convertToZhipuMessages

**File to Update:** `/src/lib/ai/langchain/models/zhipu.test.ts`

**Test Cases:**

```typescript
describe('convertToZhipuMessages - Comprehensive Coverage', () => {
  describe('Message Type Conversion', () => {
    it('should convert SystemMessage correctly', () => {
      const messages = [{ lc: 1, type: 'system', content: 'You are a helper' }];

      const result = convertToZhipuMessages(messages);

      expect(result).toEqual([{ role: 'system', content: 'You are a helper' }]);
    });

    it('should convert HumanMessage correctly', () => {
      const messages = [{ lc: 1, type: 'human', content: 'Help me write' }];

      const result = convertToZhipuMessages(messages);

      expect(result).toEqual([{ role: 'user', content: 'Help me write' }]);
    });

    it('should convert AIMessage correctly', () => {
      const messages = [{ lc: 1, type: 'ai', content: 'Here is the text' }];

      const result = convertToZhipuMessages(messages);

      expect(result).toEqual([{ role: 'assistant', content: 'Here is the text' }]);
    });

    it('should convert already formatted messages', () => {
      const messages = [
        { role: 'system' as const, content: 'System' },
        { role: 'user' as const, content: 'User message' },
        { role: 'assistant' as const, content: 'Assistant' },
      ];

      const result = convertToZhipuMessages(messages);

      expect(result).toEqual(messages);
    });

    it('should convert string messages with role prefixes', () => {
      const messages = [
        'System: You are a helper',
        'Human: Help me',
        'Assistant: Here is help',
        'AI: Alternative format',
      ];

      const result = convertToZhipuMessages(messages as any);

      expect(result).toEqual([
        { role: 'system', content: 'You are a helper' },
        { role: 'user', content: 'Help me' },
        { role: 'assistant', content: 'Here is help' },
        { role: 'assistant', content: 'Alternative format' },
      ]);
    });
  });

  describe('Content Filtering', () => {
    it('should filter out empty content', () => {
      const messages = [
        { role: 'system', content: 'System' },
        { role: 'user', content: '' },
        { role: 'assistant', content: '   ' }, // Whitespace only
        { role: 'user', content: 'Valid' },
      ];

      const result = convertToZhipuMessages(messages);

      expect(result).toEqual([
        { role: 'system', content: 'System' },
        { role: 'user', content: 'Valid' },
      ]);
    });

    it('should filter out null/undefined messages', () => {
      const messages = [
        null,
        undefined,
        { role: 'system', content: 'System' },
        null,
        { role: 'user', content: 'User' },
      ];

      const result = convertToZhipuMessages(messages as any);

      expect(result).toEqual([
        { role: 'system', content: 'System' },
        { role: 'user', content: 'User' },
      ]);
    });

    it('should trim content', () => {
      const messages = [{ role: 'user', content: '  trimmed  ' }];

      const result = convertToZhipuMessages(messages);

      expect(result[0].content).toBe('trimmed');
    });
  });

  describe('Placeholder Detection', () => {
    it('should detect and filter placeholder patterns', () => {
      const consoleSpy = vi.spyOn(console, 'warn');

      const messages = [
        { role: 'system', content: 'System' },
        { role: 'user', content: '{title}' },
        { role: 'user', content: 'Valid message' },
      ];

      const result = convertToZhipuMessages(messages);

      expect(result).toHaveLength(2); // System + valid user message
      expect(consoleSpy).toHaveBeenCalledWith(
        '[convertToZhipuMessages] Placeholder detected',
        expect.any(String),
        expect.any(String),
        '{title}'
      );
    });

    it('should detect placeholders in longer text', () => {
      const consoleSpy = vi.spyOn(console, 'warn');

      const messages = [{ role: 'user', content: 'Write about {title} in {genre} style' }];

      const result = convertToZhipuMessages(messages);

      expect(result).toHaveLength(0);
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('should not filter when allowPlaceholders is true', () => {
      const messages = [
        { role: 'system', content: 'System' },
        { role: 'user', content: '{title}' },
      ];

      const result = convertToZhipuMessages(messages, { allowPlaceholders: true });

      expect(result).toHaveLength(2);
    });
  });

  describe('Edge Cases', () => {
    it('should throw error when all messages filtered', () => {
      const messages = [
        { role: 'user', content: '{title}' },
        { role: 'user', content: '' },
      ];

      expect(() => convertToZhipuMessages(messages)).toThrow(
        'No valid messages to send to ZhipuAI API'
      );
    });

    it('should handle complex message objects', () => {
      const messages = [
        {
          lc: 1,
          type: 'human',
          content: 'Test',
          kwargs: { additional_kwargs: { content: 'Should not override' } },
        },
      ];

      const result = convertToZhipuMessages(messages);

      expect(result[0].content).toBe('Test');
    });

    it('should handle empty input', () => {
      const result = convertToZhipuMessages([]);

      expect(result).toEqual([]);
    });
  });

  describe('Debug Mode', () => {
    it('should log input when debug is enabled', () => {
      const consoleSpy = vi.spyOn(console, 'log');

      const messages = [
        { role: 'system', content: 'System' },
        { role: 'user', content: 'User' },
      ];

      convertToZhipuMessages(messages, { debug: true });

      expect(consoleSpy).toHaveBeenCalledWith(
        '[convertToZhipuMessages] Input messages:',
        expect.any(String)
      );
    });

    it('should log filtered messages when debug is enabled', () => {
      const consoleSpy = vi.spyOn(console, 'log');

      const messages = [
        { role: 'system', content: 'System' },
        { role: 'user', content: '' }, // Will be filtered
      ];

      convertToZhipuMessages(messages, { debug: true });

      expect(consoleSpy).toHaveBeenCalledWith(
        '[convertToZhipuMessages] Filtered messages:',
        expect.any(String)
      );
    });

    it('should log output when debug is enabled', () => {
      const consoleSpy = vi.spyOn(console, 'log');

      const messages = [{ role: 'system', content: 'System' }];

      convertToZhipuMessages(messages, { debug: true });

      expect(consoleSpy).toHaveBeenCalledWith(
        '[convertToZhipuMessages] Output messages:',
        expect.any(String)
      );
    });
  });
});
```

**Coverage Target:** 100% of convertToZhipuMessages function

**Success Criteria:**

- All test cases pass
- Code coverage > 95%
- Edge cases handled
- No unreachable code

---

#### 3.2 Write Integration Tests for LangChain Chains

**File to Update:** `/src/lib/ai/langchain/chains/novel-chain.test.ts`

**Test Cases:**

```typescript
describe('NovelChain - Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Outline Generation Chain', () => {
    it('should generate outline with template rendering', async () => {
      const mockGenerateText = vi.mocked(generateText);
      mockGenerateText.mockResolvedValue(`{
  "summary": "Test summary",
  "worldBuilding": "Test world",
  "conflicts": ["conflict1"],
  "chapters": [
    {
      "number": 1,
      "title": "Chapter 1",
      "summary": "Test",
      "keyEvents": ["event"],
      "characters": ["char"],
      "location": "test",
      "emotionalArc": "test"
    }
  ]
}`);

      const chain = createNovelChain({ model: 'glm-4-flash' });

      const result = await chain.invoke({
        title: 'Test Novel',
        genre: 'Fantasy',
        theme: 'Adventure',
        chapterCount: 5,
      });

      expect(mockGenerateText).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            content: expect.stringContaining('Fantasy'), // Template rendered
          }),
        ]),
        expect.any(Object)
      );

      expect(result.outline).toBeDefined();
    });

    it('should call progress callbacks during outline generation', async () => {
      const mockGenerateText = vi.mocked(generateText);
      mockGenerateText.mockResolvedValue(`{ "chapters": [] }`);

      const progressCalls: Array<[string, number]> = [];

      const chain = createNovelChain({
        onProgress: (step, progress) => progressCalls.push([step, progress]),
      });

      await chain.invoke({
        title: 'Test Novel',
        genre: 'Fantasy',
        theme: 'Adventure',
        chapterCount: 5,
      });

      expect(progressCalls).toContainEqual(['生成大纲', 10]);
      expect(progressCalls).toContainEqual(['大纲生成完成', 30]);
    });
  });

  describe('Character Generation Chain', () => {
    it('should generate characters with proper prompts', async () => {
      const mockGenerateText = vi.mocked(generateText);
      mockGenerateText.mockResolvedValue(`[{"name": "Hero", "role": "protagonist"}]`);

      const chain = createNovelChain({ model: 'glm-4-flash' });

      const result = await chain.invoke({
        title: 'Test Novel',
        genre: 'Fantasy',
        theme: 'Adventure',
        chapterCount: 5,
      });

      expect(result.characters).toBeDefined();
      expect(result.characters).toHaveLength(1);
    });
  });

  describe('Chapter Generation Chain', () => {
    it('should generate chapters sequentially', async () => {
      const mockGenerateText = vi.mocked(generateText);
      let callCount = 0;
      mockGenerateText.mockImplementation(() => {
        callCount++;
        return Promise.resolve(`Chapter ${callCount} content...`);
      });

      const chain = createNovelChain({ model: 'glm-4-flash' });

      const result = await chain.invoke({
        title: 'Test Novel',
        genre: 'Fantasy',
        theme: 'Adventure',
        chapterCount: 2,
      });

      expect(result.chapters).toHaveLength(2);
      expect(result.chapters[0].number).toBe(1);
      expect(result.chapters[1].number).toBe(2);
    });

    it('should pass previous context to next chapter', async () => {
      const mockGenerateText = vi.mocked(generateText);
      const calls: any[] = [];
      mockGenerateText.mockImplementation((messages: any) => {
        calls.push(messages);
        return Promise.resolve(`Chapter content`);
      });

      const chain = createNovelChain({ model: 'glm-4-flash' });

      await chain.invoke({
        title: 'Test Novel',
        genre: 'Fantasy',
        theme: 'Adventure',
        chapterCount: 2,
      });

      // Check that previous context is passed
      const secondChapterCall = calls[calls.length - 1]; // Last call is chapter generation
      const userMessage = secondChapterCall.find((m: any) => m.role === 'user');
      expect(userMessage?.content).toContain('前情提要');
    });
  });

  describe('Error Handling', () => {
    it('should propagate LLM errors', async () => {
      const mockGenerateText = vi.mocked(generateText);
      mockGenerateText.mockRejectedValue(new Error('API Error'));

      const chain = createNovelChain({ model: 'glm-4-flash' });

      await expect(
        chain.invoke({
          title: 'Test Novel',
          genre: 'Fantasy',
          theme: 'Adventure',
          chapterCount: 5,
        })
      ).rejects.toThrow('API Error');
    });

    it('should handle JSON parse errors', async () => {
      const mockGenerateText = vi.mocked(generateText);
      mockGenerateText.mockResolvedValue('Invalid JSON');

      const chain = createNovelChain({ model: 'glm-4-flash' });

      const result = await chain.invoke({
        title: 'Test Novel',
        genre: 'Fantasy',
        theme: 'Adventure',
        chapterCount: 5,
      });

      // Should still return even with parse error
      expect(result).toBeDefined();
    });
  });
});
```

**Coverage Target:** All chain execution paths

**Success Criteria:**

- All test cases pass
- Template rendering verified
- Progress callbacks tested
- Error propagation tested
- No unreachable code

---

#### 3.3 Write API Route Tests

**Create New Files:**

- `/src/app/api/ai/generate-outline/route.test.ts`
- `/src/app/api/ai/generate-chapter/route.test.ts`
- `/src/app/api/ai/generate-characters/route.test.ts`

**Test Template:**

```typescript
/**
 * API Route Tests - generate-outline
 */

import { POST } from './route';
import { NextRequest } from 'next/server';
import { aiService } from '@/lib/ai';

vi.mock('@/lib/ai', () => ({
  aiService: {
    generateNovelOutline: vi.fn(),
  },
}));

describe('POST /api/ai/generate-outline', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Happy Path', () => {
    it('should return 200 with generated outline', async () => {
      const mockOutline = JSON.stringify({
        summary: 'Test summary',
        chapters: [],
      });
      vi.mocked(aiService.generateNovelOutline).mockResolvedValue(mockOutline);

      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Test Novel',
          genre: 'Fantasy',
          theme: 'Adventure',
          chapterCount: 5,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.outline).toBe(mockOutline);
      expect(aiService.generateNovelOutline).toHaveBeenCalledWith({
        title: 'Test Novel',
        genre: 'Fantasy',
        theme: 'Adventure',
        chapterCount: 5,
      });
    });

    it('should handle minimal valid inputs', async () => {
      const mockOutline = '{}';
      vi.mocked(aiService.generateNovelOutline).mockResolvedValue(mockOutline);

      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: JSON.stringify({
          title: 'A',
          genre: 'G',
          theme: 'T',
          chapterCount: 1,
        }),
      });

      const response = await POST(request);

      expect(response.status).toBe(200);
    });
  });

  describe('Validation Errors', () => {
    it('should return 400 for missing title', async () => {
      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: JSON.stringify({
          genre: 'Fantasy',
          theme: 'Adventure',
          chapterCount: 5,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toContain('参数验证失败');
      expect(data.details).toBeDefined();
    });

    it('should return 400 for empty title', async () => {
      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: JSON.stringify({
          title: '',
          genre: 'Fantasy',
          theme: 'Adventure',
          chapterCount: 5,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.details?.issues[0].path).toContain('title');
    });

    it('should return 400 for invalid chapterCount', async () => {
      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Test',
          genre: 'Fantasy',
          theme: 'Adventure',
          chapterCount: 0,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.details?.issues[0].path).toContain('chapterCount');
    });

    it('should return 400 for malformed JSON', async () => {
      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: '{ invalid json',
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
    });
  });

  describe('Service Errors', () => {
    it('should return 500 for service errors', async () => {
      vi.mocked(aiService.generateNovelOutline).mockRejectedValue(new Error('AI service failed'));

      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Test',
          genre: 'Fantasy',
          theme: 'Adventure',
          chapterCount: 5,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.error).toContain('AI service failed');
    });

    it('should return 500 for template rendering errors', async () => {
      vi.mocked(aiService.generateNovelOutline).mockRejectedValue(
        new Error('No valid messages to send to ZhipuAI API')
      );

      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Test',
          genre: 'Fantasy',
          theme: 'Adventure',
          chapterCount: 5,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toContain('No valid messages');
    });
  });

  describe('Edge Cases', () => {
    it('should handle very long titles', async () => {
      const longTitle = 'A'.repeat(1000);
      const mockOutline = '{}';
      vi.mocked(aiService.generateNovelOutline).mockResolvedValue(mockOutline);

      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: JSON.stringify({
          title: longTitle,
          genre: 'Fantasy',
          theme: 'Adventure',
          chapterCount: 5,
        }),
      });

      const response = await POST(request);

      expect(response.status).toBe(200);
    });

    it('should handle special characters in theme', async () => {
      const mockOutline = '{}';
      vi.mocked(aiService.generateNovelOutline).mockResolvedValue(mockOutline);

      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Test',
          genre: 'Fantasy',
          theme: '测试主题 with émojis 🎉',
          chapterCount: 5,
        }),
      });

      const response = await POST(request);

      expect(response.status).toBe(200);
    });

    it('should handle boundary values', async () => {
      const mockOutline = '{}';
      vi.mocked(aiService.generateNovelOutline).mockResolvedValue(mockOutline);

      const request = new NextRequest('http://localhost/api/ai/generate-outline', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Test',
          genre: 'Fantasy',
          theme: 'Adventure',
          chapterCount: 100, // Maximum allowed
        }),
      });

      const response = await POST(request);

      expect(response.status).toBe(200);
    });
  });
});
```

**Coverage Target:** 80%+ for all API routes

**Success Criteria:**

- All test cases pass
- Happy path tested
- Validation errors tested
- Service errors tested
- Edge cases tested
- No skipped tests

---

#### 3.4 Write E2E Tests with Playwright

**Create New File:** `/e2e/api-communication.spec.ts`

**Test Cases:**

```typescript
import { test, expect } from '@playwright/test';

test.describe('API Communication - End-to-End', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/auth/signin');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/dashboard');
  });

  test.describe('Generate Outline', () => {
    test('should successfully generate outline from UI', async ({ page }) => {
      await page.goto('/dashboard/novels/new');

      // Fill form
      await page.fill('input[name="title"]', 'Test Novel');
      await page.fill('input[name="genre"]', 'Fantasy');
      await page.fill('input[name="theme"]', 'Adventure');
      await page.fill('input[name="chapterCount"]', '5');

      // Submit
      await page.click('button:has-text("Generate Outline")');

      // Wait for success
      await expect(page.locator('text=大纲生成成功')).toBeVisible({ timeout: 30000 });

      // Verify outline is displayed
      await expect(page.locator('[data-testid="outline-content"]')).toBeVisible();
    });

    test('should show error for invalid input', async ({ page }) => {
      await page.goto('/dashboard/novels/new');

      // Submit without filling form
      await page.click('button:has-text("Generate Outline")');

      // Wait for validation errors
      await expect(page.locator('text=标题不能为空')).toBeVisible();
    });

    test('should handle API errors gracefully', async ({ page }) => {
      // Mock API to return error
      await page.route('**/api/ai/generate-outline', async (route) => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            success: false,
            error: 'AI service unavailable',
          }),
        });
      });

      await page.goto('/dashboard/novels/new');
      await page.fill('input[name="title"]', 'Test Novel');
      await page.fill('input[name="genre"]', 'Fantasy');
      await page.fill('input[name="theme"]', 'Adventure');
      await page.fill('input[name="chapterCount"]', '5');

      await page.click('button:has-text("Generate Outline")');

      // Wait for error message
      await expect(page.locator('text=AI service unavailable')).toBeVisible();
    });
  });

  test.describe('Generate Chapter', () => {
    test('should successfully generate chapter from UI', async ({ page }) => {
      await page.goto('/dashboard/novels/test-novel-id');

      // Click generate chapter
      await page.click('button:has-text("Generate Chapter")');

      // Fill form
      await page.fill('input[name="chapterTitle"]', 'Chapter 1');
      await page.click('button:has-text("Submit")');

      // Wait for success
      await expect(page.locator('text=章节生成成功')).toBeVisible({ timeout: 30000 });

      // Verify content is displayed
      await expect(page.locator('[data-testid="chapter-content"]')).toBeVisible();
    });
  });

  test.describe('Generate Characters', () => {
    test('should successfully generate characters from UI', async ({ page }) => {
      await page.goto('/dashboard/novels/test-novel-id/characters');

      // Click generate characters
      await page.click('button:has-text("Generate Characters")');

      // Fill form
      await page.fill('input[name="genre"]', 'Fantasy');
      await page.fill('input[name="theme"]', 'Adventure');
      await page.fill('input[name="count"]', '3');
      await page.click('button:has-text("Submit")');

      // Wait for success
      await expect(page.locator('text=人物生成成功')).toBeVisible({ timeout: 30000 });

      // Verify characters are displayed
      await expect(page.locator('[data-testid="character-card"]')).toHaveCount(3);
    });
  });

  test.describe('Loading States', () => {
    test('should show loading spinner during generation', async ({ page }) => {
      await page.goto('/dashboard/novels/new');

      // Mock slow API
      await page.route('**/api/ai/generate-outline', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: { outline: '{}' },
          }),
        });
      });

      await page.fill('input[name="title"]', 'Test Novel');
      await page.fill('input[name="genre"]', 'Fantasy');
      await page.fill('input[name="theme"]', 'Adventure');
      await page.fill('input[name="chapterCount"]', '5');

      await page.click('button:has-text("Generate Outline")');

      // Check loading state
      await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
      await expect(page.locator('button:has-text("Generate Outline")')).toBeDisabled();

      // Wait for completion
      await expect(page.locator('[data-testid="loading-spinner"]')).not.toBeVisible({
        timeout: 5000,
      });
    });
  });

  test.describe('Progress Tracking', () => {
    test('should display progress during multi-step generation', async ({ page }) => {
      await page.goto('/dashboard/novels/new');

      // Fill form and submit
      await page.fill('input[name="title"]', 'Test Novel');
      await page.fill('input[name="genre"]', 'Fantasy');
      await page.fill('input[name="theme"]', 'Adventure');
      await page.fill('input[name="chapterCount"]', '5');

      await page.click('button:has-text("Generate Full Novel")');

      // Wait for progress updates
      await expect(page.locator('text=生成大纲')).toBeVisible();
      await expect(page.locator('text=生成人物')).toBeVisible();
      await expect(page.locator('text=生成章节')).toBeVisible();

      // Verify progress bar
      const progressBar = page.locator('[role="progressbar"]');
      await expect(progressBar).toBeVisible();

      // Check progress value increases
      const initialProgress = await progressBar.getAttribute('aria-valuenow');
      await page.waitForTimeout(1000);
      const updatedProgress = await progressBar.getAttribute('aria-valuenow');
      expect(parseInt(updatedProgress || '0')).toBeGreaterThanOrEqual(
        parseInt(initialProgress || '0')
      );
    });
  });
});
```

**Coverage Target:** All critical user flows

**Success Criteria:**

- All E2E tests pass
- User interactions tested
- Error handling verified
- Loading states checked
- Progress tracking verified

---

#### 3.5 Run Test Suite and Verify Coverage

**Commands:**

```bash
# Run all tests
npm run test:run

# Run with coverage
npm run test:coverage

# Run specific test file
npm test src/lib/ai/langchain/models/zhipu.test.ts

# Run tests in watch mode
npm test -- --watch
```

**Coverage Targets:**

| Component              | Target |
| ---------------------- | ------ |
| convertToZhipuMessages | 100%   |
| NovelChain             | 90%    |
| API Routes             | 80%    |
| Error Handler          | 100%   |
| API Logger             | 90%    |
| Overall                | 80%    |

**Success Criteria:**

- All tests pass (green)
- Code coverage > 80% overall
- No skipped tests
- Tests run in reasonable time (< 30s for unit tests)
- No flaky tests

**Troubleshooting:**

If tests fail:

1. Check console for error messages
2. Verify mocks are configured correctly
3. Check test isolation (no state between tests)
4. Verify environment variables are set
5. Check for race conditions in async tests

If coverage is low:

1. Identify untested code paths
2. Write additional tests for edge cases
3. Test error handling paths
4. Test boundary conditions
5. Remove unreachable code if necessary

---

### Phase 4: Documentation & Verification

**Status:** pending

#### 4.1 Create API Documentation

**Create New File:** `/docs/AI_API.md`

```markdown
# AI API Documentation

## Overview

This document describes all AI-related API endpoints in the StoryForge AI platform.

## Base URL
```

/api/ai

````

## Authentication

All API endpoints require authentication via NextAuth.js session.

## Error Response Format

All errors follow a consistent format:

```typescript
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": any,  // Additional error details
    "requestId": "req_1234567890_abc123",
    "timestamp": "2026-02-09T10:30:00.000Z"
  }
}
````

## Error Codes

| Code                     | Status | Description                            |
| ------------------------ | ------ | -------------------------------------- |
| VALIDATION_ERROR         | 400    | Input validation failed                |
| INVALID_INPUT            | 400    | Invalid input provided                 |
| MISSING_REQUIRED_FIELD   | 400    | Required field missing                 |
| AI_API_ERROR             | 500    | AI API call failed                     |
| TEMPLATE_RENDERING_ERROR | 500    | Template rendering failed              |
| MESSAGE_CONVERSION_ERROR | 500    | Message conversion to AI format failed |
| INTERNAL_ERROR           | 500    | Internal server error                  |
| SERVICE_UNAVAILABLE      | 503    | Service temporarily unavailable        |

## Endpoints

### POST /api/ai/generate-outline

Generate a novel outline based on title, genre, and theme.

**Request:**

```json
{
  "title": "Test Novel",
  "genre": "Fantasy",
  "theme": "Adventure",
  "chapterCount": 5
}
```

**Parameters:**

| Parameter    | Type   | Required | Min | Max | Description                            |
| ------------ | ------ | -------- | --- | --- | -------------------------------------- |
| title        | string | Yes      | 1   | 200 | Novel title                            |
| genre        | string | Yes      | 1   | 100 | Novel genre (e.g., Fantasy, Sci-Fi)    |
| theme        | string | Yes      | 1   | 200 | Novel theme (e.g., Adventure, Romance) |
| chapterCount | number | Yes      | 1   | 100 | Number of chapters                     |

**Response (Success):**

```json
{
  "success": true,
  "data": {
    "outline": "{...JSON outline...}"
  }
}
```

**Response (Error):**

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "参数验证失败",
    "details": {
      "issues": [
        {
          "path": ["title"],
          "message": "标题不能为空"
        }
      ]
    },
    "requestId": "req_1234567890_abc123",
    "timestamp": "2026-02-09T10:30:00.000Z"
  }
}
```

**Example Usage:**

```typescript
const response = await fetch('/api/ai/generate-outline', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: "The Dragon's Quest",
    genre: 'Fantasy',
    theme: 'Adventure',
    chapterCount: 10,
  }),
});

const data = await response.json();
if (data.success) {
  const outline = JSON.parse(data.data.outline);
  console.log(outline.summary);
}
```

### POST /api/ai/generate-chapter

Generate a chapter based on outline and chapter title.

**Request:**

```json
{
  "outline": "{...JSON outline...}",
  "chapterTitle": "The Beginning",
  "chapterNumber": 1,
  "previousContext": "...previous chapter content...",
  "targetWords": 3000
}
```

**Parameters:**

| Parameter       | Type   | Required | Min | Max   | Description                       |
| --------------- | ------ | -------- | --- | ----- | --------------------------------- |
| outline         | string | Yes      | 10  | -     | JSON outline string               |
| chapterTitle    | string | Yes      | 1   | 200   | Chapter title                     |
| chapterNumber   | number | Yes      | 1   | 1000  | Chapter number                    |
| previousContext | string | No       | 0   | 10000 | Previous chapter content          |
| targetWords     | number | No       | 100 | 20000 | Target word count (default: 3000) |

**Response (Success):**

```json
{
  "success": true,
  "data": {
    "content": "Chapter content..."
  }
}
```

### POST /api/ai/generate-characters

Generate character descriptions for a novel.

**Request:**

```json
{
  "genre": "Fantasy",
  "theme": "Adventure",
  "count": 3
}
```

**Parameters:**

| Parameter | Type   | Required | Min | Max | Description                       |
| --------- | ------ | -------- | --- | --- | --------------------------------- |
| genre     | string | Yes      | 1   | 100 | Novel genre                       |
| theme     | string | Yes      | 1   | 200 | Novel theme                       |
| count     | number | No       | 1   | 10  | Number of characters (default: 3) |

**Response (Success):**

```json
{
  "success": true,
  "data": {
    "characters": [
      {
        "name": "Hero",
        "role": "protagonist",
        "appearance": "...",
        "personality": "...",
        "background": "..."
      }
    ]
  }
}
```

### POST /api/ai/polish-content

Polish and improve existing content.

**Request:**

```json
{
  "content": "Original content...",
  "scope": "opening"
}
```

**Parameters:**

| Parameter | Type   | Required | Values                   | Description       |
| --------- | ------ | -------- | ------------------------ | ----------------- |
| content   | string | Yes      | -                        | Content to polish |
| scope     | string | Yes      | opening, full, selection | Scope of polish   |

**Response (Success):**

```json
{
  "success": true,
  "data": {
    "polished": "Polished content..."
  }
}
```

### POST /api/ai/analyze-scene

Analyze a scene for storyboard generation.

**Request:**

```json
{
  "chapterContent": "Chapter content...",
  "visualStyle": "cinematic",
  "aspectRatio": "16:9"
}
```

**Parameters:**

| Parameter      | Type   | Required | Default   | Description                |
| -------------- | ------ | -------- | --------- | -------------------------- |
| chapterContent | string | Yes      | -         | Chapter content to analyze |
| visualStyle    | string | No       | cinematic | Visual style               |
| aspectRatio    | string | No       | 16:9      | Aspect ratio               |

**Response (Success):**

```json
{
  "success": true,
  "data": {
    "scenes": [
      {
        "id": "scene-1",
        "location": "Castle",
        "timeOfDay": "day",
        "mood": "tense",
        "characters": ["Hero"],
        "narrative": "...",
        "suggestedShots": 5
      }
    ]
  }
}
```

## Rate Limits

| Endpoint                    | Rate Limit         |
| --------------------------- | ------------------ |
| /api/ai/generate-outline    | 10 requests/minute |
| /api/ai/generate-chapter    | 20 requests/minute |
| /api/ai/generate-characters | 15 requests/minute |
| /api/ai/polish-content      | 30 requests/minute |

## Common Errors

### Error: TEMPLATE_RENDERING_ERROR

```json
{
  "success": false,
  "error": {
    "code": "TEMPLATE_RENDERING_ERROR",
    "message": "模板渲染错误: 无法生成有效的消息",
    "details": {
      "originalError": "No valid messages to send to ZhipuAI API"
    }
  }
}
```

**Cause:** Template placeholders not properly rendered.

**Solution:** Check that all required parameters are provided and valid.

### Error: MESSAGE_CONVERSION_ERROR

```json
{
  "success": false,
  "error": {
    "code": "MESSAGE_CONVERSION_ERROR",
    "message": "消息格式错误: 模板可能未正确渲染"
  }
}
```

**Cause:** Messages could not be converted to AI API format.

**Solution:** Enable debug mode to see detailed message conversion logs.

## Debugging

### Enable Debug Mode

Set `NODE_ENV=development` to enable detailed logging.

### Check Logs

```bash
# Check server logs
pnpm dev

# Look for messages like:
# [convertToZhipuMessages] Input messages: [...]
# [generateText glm-4-flash] Sending request with 2 messages
```

### Test API with curl

```bash
curl -X POST http://localhost:3000/api/ai/generate-outline \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test",
    "genre": "Fantasy",
    "theme": "Adventure",
    "chapterCount": 5
  }'
```

## Support

For issues with the AI API, check:

1. This documentation
2. `/docs/AI_TROUBLESHOOTING.md`
3. Console logs for detailed error messages
4. Network tab in browser dev tools

````

**Success Criteria:**
- All endpoints documented
- Request/response schemas defined
- Error codes documented
- Examples provided
- Troubleshooting guide included

---

#### 4.2 Create Troubleshooting Guide

**Create New File:** `/docs/AI_TROUBLESHOOTING.md`

```markdown
# AI API Troubleshooting Guide

## Common Issues and Solutions

### Issue: "Invalid messages parameter" (Error 1214)

**Error Message:**
````

ZhipuAI API Error: Invalid messages parameter
Error code: 1214
Messages sent: [{"role": "system"}]

````

**Cause:**
Only system message sent to API, no user messages. This happens when template placeholders are not rendered.

**Diagnosis:**
1. Check server logs for placeholder warnings
2. Enable debug mode to see message conversion
3. Look for messages like `Placeholder detected in message content`

**Solution:**
1. Verify all required parameters are provided
2. Check parameter types (strings, numbers)
3. Ensure values are not empty strings
4. Review template rendering in chains

**Example Fix:**
```typescript
// ❌ Wrong - missing parameters
await generateOutline({ title: '', genre: 'Fantasy', theme: 'Test', chapterCount: 5 });

// ✅ Correct - all parameters provided
await generateOutline({ title: 'My Novel', genre: 'Fantasy', theme: 'Adventure', chapterCount: 5 });
````

---

### Issue: "No valid messages after conversion"

**Error Message:**

```
No valid messages to send to ZhipuAI API after conversion
This usually indicates template rendering issues
```

**Cause:**
All messages were filtered out during conversion to ZhipuAI format.

**Diagnosis:**

1. Enable debug mode: `NODE_ENV=development`
2. Check logs for "Filtered messages"
3. Review what messages were filtered and why

**Solution:**

1. Check if messages contain placeholder patterns
2. Verify message content is not empty
3. Ensure message roles are valid (system, user, assistant)

**Example Debug Output:**

```
[convertToZhipuMessages] Input messages: [
  { role: 'system', content: '...' },
  { role: 'user', content: '{title}' }  // ← Placeholder!
]
[convertToZhipuMessages] Filtered messages: [
  { msg: {...}, reason: 'contains placeholder: {title}' }
]
```

---

### Issue: API Timeout

**Error Message:**

```
ETIMEDOUT: Connection timeout
```

**Cause:**
Network issue or AI service slow to respond.

**Diagnosis:**

1. Check network connectivity
2. Check AI service status
3. Review request size (large prompts take longer)

**Solution:**

1. Retry the request (automatic retry enabled)
2. Reduce prompt size
3. Check rate limits
4. Contact AI service provider if issue persists

---

### Issue: Rate Limit Exceeded

**Error Message:**

```
429 Too Many Requests
```

**Cause:**
Too many requests to AI API within rate limit window.

**Diagnosis:**

1. Check rate limit for endpoint
2. Review recent request logs
3. Count requests in time window

**Solution:**

1. Implement backoff strategy
2. Reduce request frequency
3. Use caching for repeat requests
4. Upgrade API plan if needed

---

### Issue: JSON Parse Error

**Error Message:**

```
SyntaxError: Unexpected token in JSON
```

**Cause:**
AI service returned invalid JSON.

**Diagnosis:**

1. Check AI service response format
2. Look for markdown wrapping in response
3. Review service documentation

**Solution:**

1. Extract JSON from response (handles markdown)
2. Update parsing logic to handle variations
3. Report issue to AI service provider

**Example Fix:**

```typescript
// ❌ Fragile - direct parse
const data = JSON.parse(response);

// ✅ Robust - extract and parse
const jsonMatch = response.match(/\{[\s\S]*\}/);
const data = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
```

---

### Issue: Empty Response

**Error Message:**

```
Empty response from ZhipuAI
```

**Cause:**
AI service returned empty content.

**Diagnosis:**

1. Check API key validity
2. Verify service status
3. Review prompt for issues

**Solution:**

1. Check API key configuration
2. Verify service is accessible
3. Simplify prompt
4. Check API credits/balance

---

### Issue: Slow Generation

**Symptom:**
Generation takes > 30 seconds

**Diagnosis:**

1. Check prompt size
2. Review target word count
3. Check AI service latency
4. Review network speed

**Solution:**

1. Reduce prompt size
2. Lower target word count
3. Use faster model (glm-4-flash vs glm-4)
4. Implement caching
5. Use streaming response for feedback

---

## Debugging Checklist

When encountering AI API issues, follow this checklist:

### 1. Check Logs

- [ ] Review server console output
- [ ] Check browser network tab
- [ ] Look for error messages
- [ ] Note request/response times

### 2. Verify Inputs

- [ ] All required parameters provided?
- [ ] Parameter types correct?
- [ ] Values not empty?
- [ ] No special characters causing issues?

### 3. Check Configuration

- [ ] API key configured?
- [ ] Environment variables set?
- [ ] Service endpoint correct?
- [ ] CORS settings correct?

### 4. Test API Directly

- [ ] Use curl to test endpoint
- [ ] Test with minimal input
- [ ] Check service status page
- [ ] Verify API key validity

### 5. Review Code

- [ ] Check template rendering
- [ ] Verify message conversion
- [ ] Review error handling
- [ ] Check for edge cases

### 6. Monitor Metrics

- [ ] Request count
- [ ] Response time
- [ ] Error rate
- [ ] Rate limit status

## Logging Interpretation

### Normal Flow

```
[generateText glm-4-flash] Sending request with 2 messages
[convertToZhipuMessages] Input messages: [{...}, {...}]
[convertToZhipuMessages] Output messages: [{...}, {...}]
[generateText glm-4-flash] Success. Response length: 1234 chars
```

### Error Flow

```
[generateText glm-4-flash] Sending request with 1 messages
[convertToZhipuMessages] Input messages: [{ role: 'system', content: '...' }]
[convertToZhipuMessages] Filtered messages: [{ reason: 'contains placeholder: {title}' }]
[convertToZhipuMessages] No valid messages after conversion!
[_generate] No messages after conversion: [...]
[_generate] Error generating text: ZhipuAIError: Invalid messages parameter
```

### Placeholder Detection

```
[convertToZhipuMessages] Placeholder detected in message content.
This usually indicates the template was not rendered.
Content: Write about {title}
```

## Performance Tips

1. **Use Faster Models**
   - Use `glm-4-flash` for quick responses
   - Use `glm-4-air` for balanced speed/quality
   - Reserve `glm-4` for complex tasks

2. **Reduce Prompt Size**
   - Keep system messages concise
   - Remove unnecessary context
   - Use summary instead of full text

3. **Implement Caching**
   - Cache repeated requests
   - Cache template results
   - Use stale-while-revalidate

4. **Use Streaming**
   - Provide immediate feedback
   - Show progress to users
   - Cancel long requests if needed

## Contact Support

If issues persist:

1. Collect relevant logs
2. Document reproduction steps
3. Note error codes and messages
4. Check service status page
5. Contact development team

Include in support request:

- Error code and message
- Request ID from error response
- Logs (with sensitive data masked)
- Steps to reproduce
- Expected vs actual behavior

````

**Success Criteria:**
- Common issues documented
- Clear solutions provided
- Debugging checklist included
- Logging interpretation guide provided
- Performance tips included

---

#### 4.3 Update Code Comments

**Task:** Add comprehensive inline documentation to all modified files.

**Example:**

```typescript
/**
 * Convert LangChain messages to ZhipuAI format.
 *
 * Handles various message formats including:
 * - LangChain message objects (SystemMessage, HumanMessage, AIMessage)
 * - Plain string messages with role prefixes
 * - Already-formatted message objects
 *
 * @param messages - Array of messages in various formats
 * @param options - Configuration options
 * @param options.debug - Enable detailed logging (default: false)
 * @param options.allowPlaceholders - Allow placeholder patterns (default: false)
 * @returns Array of messages in ZhipuAI format
 * @throws Error if all messages are filtered out
 *
 * @example
 * ```typescript
 * const messages = [
 *   { role: 'system', content: 'You are a helper' },
 *   { role: 'user', content: 'Help me write' }
 * ];
 * const zhipuMessages = convertToZhipuMessages(messages, { debug: true });
 * ```
 */
function convertToZhipuMessages(
  messages: any[],
  options?: { debug?: boolean; allowPlaceholders?: boolean }
): ChatMessage[] {
  // Implementation...
}

/**
 * Generate text using ZhipuAI API with retry logic.
 *
 * Automatically retries on transient failures with exponential backoff.
 * Throws immediately on validation errors (non-retryable).
 *
 * @param messages - Messages to send to API
 * @param options - Generation options
 * @param options.model - Model to use (default: 'glm-4-flash')
 * @param options.temperature - Sampling temperature (default: 0.7)
 * @param options.topP - Top-p sampling (default: 0.9)
 * @returns Generated text
 * @throws {ZhipuAIError} On API errors with detailed information
 *
 * @example
 * ```typescript
 * const messages = [
 *   { role: 'system', content: 'You are a writer' },
 *   { role: 'user', content: 'Write a story' }
 * ];
 * const text = await generateText(messages, {
 *   model: 'glm-4-flash',
 *   temperature: 0.8
 * });
 * ```
 */
export async function generateText(
  messages: ChatMessage[],
  options?: {
    model?: string;
    temperature?: number;
    topP?: number;
    maxTokens?: number;
    stream?: boolean;
  }
): Promise<string> {
  // Implementation...
}
````

**Files to Update:**

- All modified files in Phases 1-3

**Success Criteria:**

- All public functions documented
- Complex logic explained
- Edge cases noted
- Usage examples provided
- Follow existing codebase style

---

#### 4.4 Run Comprehensive System Tests

**Task:** Verify all functionality works end-to-end.

**Steps:**

1. **Start Development Server**

   ```bash
   pnpm dev
   ```

   Verify: Server starts on port 3000

2. **Test Each API Endpoint**

   ```bash
   # Generate outline
   curl -X POST http://localhost:3000/api/ai/generate-outline \
     -H "Content-Type: application/json" \
     -d '{
       "title": "Test Novel",
       "genre": "Fantasy",
       "theme": "Adventure",
       "chapterCount": 3
     }'

   # Generate chapter
   curl -X POST http://localhost:3000/api/ai/generate-chapter \
     -H "Content-Type: application/json" \
     -d '{
       "outline": "{\"summary\":\"Test\"}",
       "chapterTitle": "Chapter 1",
       "chapterNumber": 1
     }'

   # Generate characters
   curl -X POST http://localhost:3000/api/ai/generate-characters \
     -H "Content-Type: application/json" \
     -d '{
       "genre": "Fantasy",
       "theme": "Adventure",
       "count": 3
     }'
   ```

3. **Test Error Handling**

   ```bash
   # Test validation error
   curl -X POST http://localhost:3000/api/ai/generate-outline \
     -H "Content-Type: application/json" \
     -d '{"title": ""}'

   # Expected: 400 with validation error details
   ```

4. **Check Logs**
   - Verify no errors in server console
   - Check for placeholder warnings
   - Review timing metrics
   - Note any anomalies

5. **Run Full Test Suite**

   ```bash
   npm run test:run
   npm run test:coverage
   ```

   Verify:
   - All tests pass
   - Coverage > 80%
   - No skipped tests

6. **Manual UI Testing**
   - Navigate to dashboard
   - Test novel generation flow
   - Test chapter generation flow
   - Test character generation flow
   - Verify error display

**Expected Results:**

- All API endpoints return 200 OK for valid inputs
- Error responses are helpful and consistent
- No errors in server logs
- Tests pass with >80% coverage
- UI displays generated content correctly

**Failure Handling:**

If issues found:

1. Document the issue
2. Check logs for error details
3. Refer to troubleshooting guide
4. Fix the issue
5. Re-run tests

**Success Criteria:**

- All manual tests pass
- No errors in logs
- Test coverage > 80%
- UI displays correctly
- Performance acceptable (< 30s for generation)

---

#### 4.5 Create Rollback Plan

**Create New File:** `/docs/API_FIX_ROLLBACK.md`

````markdown
# API Fix Rollback Plan

## Overview

This document provides steps to rollback the API communication fixes if issues arise after deployment.

## Rollback Steps

### 1. Identify Commit

Find the commit that introduced the fixes:

```bash
git log --oneline --all | grep -i "api.*fix\|message.*conversion\|template.*rendering"
```
````

Example output:

```
abc1234 fix: improve message conversion and template rendering
```

### 2. Verify Current State

Check current commit:

```bash
git log -1 --oneline
```

Expected: Shows the fix commit or a later commit.

### 3. Create Rollback Branch

```bash
git checkout -b rollback-api-fix
```

### 4. Revert the Fix

Option A: Revert specific commit

```bash
git revert abc1234
git revert def5678  # If multiple commits
```

Option B: Reset to before fix

```bash
git reset --hard <commit-before-fix>
```

### 5. Verify Rollback

```bash
# Check files are reverted
git diff HEAD <commit-before-fix>

# Should show no differences
```

### 6. Test Rollback

```bash
# Start dev server
pnpm dev

# Run tests
npm run test:run

# Manual testing
# Test API endpoints
# Check UI functionality
```

### 7. Deploy Rollback

```bash
# If using Vercel
vercel --prod

# If using Docker
docker build -t storyforge-ai .
docker push storyforge-ai
kubectl apply -f deployment.yaml
```

### 8. Verify Deployment

```bash
# Check logs
kubectl logs -f deployment/storyforge-ai

# Test API endpoints
curl https://your-domain.com/api/ai/generate-outline \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","genre":"Fantasy","theme":"Adventure","chapterCount":3}'
```

### 9. Clear Caches

```bash
# Clear Redis cache
redis-cli FLUSHALL

# Clear CDN cache (Vercel)
vercel cache purge

# Clear browser cache (manual)
# Users may need to hard refresh (Ctrl+Shift+R)
```

## Files Modified

The following files were modified by this fix:

### Core Files

- `/src/lib/ai/langchain/models/zhipu.ts`
- `/src/lib/ai/langchain/chains/novel-chain.ts`
- `/src/lib/ai/langchain/prompts/novel-prompts.ts`
- `/src/lib/ai/zhipuai/client.ts`
- `/src/lib/ai/index.ts`

### API Routes

- `/src/app/api/ai/generate-outline/route.ts`
- `/src/app/api/ai/generate-chapter/route.ts`
- `/src/app/api/ai/generate-characters/route.ts`

### New Files

- `/src/lib/api/error-handler.ts`
- `/src/lib/api/logger.ts`
- `/docs/AI_API.md`
- `/docs/AI_TROUBLESHOOTING.md`

## Dependencies Changed

No new dependencies added.

Only internal code changes.

## Configuration Changes

No configuration changes.

Environment variables unchanged.

## Rollback Verification Checklist

- [ ] Commit identified
- [ ] Rollback branch created
- [ ] Changes reverted
- [ ] Files verified
- [ ] Tests pass
- [ ] Manual tests pass
- [ ] Deployment successful
- [ ] API endpoints working
- [ ] No errors in logs
- [ ] Caches cleared

## Post-Rollback Actions

1. Document the rollback reason
2. File a bug report with details
3. Schedule follow-up to fix properly
4. Notify team of rollback
5. Monitor system for 24 hours

## Re-Applying the Fix

After fixing the issues:

```bash
# Checkout main branch
git checkout main

# Pull latest changes
git pull origin main

# Verify fix commit
git log --oneline | grep -i "api.*fix"

# Redeploy
vercel --prod

# Verify deployment
# Run tests
# Manual testing
```

## Contact Information

For rollback issues, contact:

- Development team: dev@storyforge.ai
- On-call engineer: +1-555-0123

## Known Issues with Rollback

1. **Clearing caches**: Users may see stale data for a few minutes
2. **Session loss**: In-progress generations may be interrupted
3. **UI sync**: Frontend may need refresh to pick up changes

## Estimated Time to Rollback

- Identify commit: 5 minutes
- Create branch: 2 minutes
- Revert changes: 5 minutes
- Test: 10 minutes
- Deploy: 5 minutes
- Verify: 10 minutes
- **Total: ~37 minutes**

```

**Success Criteria:**
- Rollback steps documented
- All modified files listed
- Dependencies noted
- Configuration changes tracked
- Verification checklist provided
- Contact information included

---

## Summary

This fix plan addresses the root cause of API communication errors by:

1. **Fixing Template Rendering**: Ensuring LangChain templates properly render placeholders
2. **Improving Message Conversion**: Adding validation and logging for message conversion
3. **Standardizing Error Handling**: Creating consistent error responses across all endpoints
4. **Comprehensive Testing**: Writing unit, integration, and E2E tests with TDD approach
5. **Complete Documentation**: Providing API docs, troubleshooting guide, and rollback plan

## Success Metrics

- [ ] All API endpoints return 200 OK for valid inputs
- [ ] Test coverage > 80% overall
- [ ] No 400/500 errors for normal operations
- [ ] Error messages are helpful and actionable
- [ ] Logging provides sufficient debugging information
- [ ] Documentation is complete and accurate
- [ ] Rollback plan is documented and tested

## Timeline Estimate

- **Phase 1**: 4-6 hours
- **Phase 2**: 3-4 hours
- **Phase 3**: 4-6 hours
- **Phase 4**: 2-3 hours
- **Total**: 13-19 hours

---

**Version:** 1.0
**Created:** 2026-02-09
**Last Updated:** 2026-02-09
**Status:** Ready for execution
```

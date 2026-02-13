/**
 * LangChain 集成 - 统一导出
 *
 * 函数式设计，所有导出都是工厂函数或纯函数
 */

// ============ 模型 ============
// ZhipuAI - 使用官方 ChatZhipuAI 类
export {
  createZhipuChat,
  zhipuChat,
  zhipuFlash,
  zhipuAir,
  zhipuPlus,
  zhipuTurbo,
  ChatZhipuAI,
} from '@/lib/ai/langchain/models/zhipuai';
export type { ZhipuChatConfig, ChatZhipuAIInput } from '@/lib/ai/langchain/models/zhipuai';

// Gemini - 使用官方 ChatGoogleGenerativeAI 类
export {
  createGeminiChat,
  geminiFlash,
  geminiPro,
  gemini2Flash,
  gemini15Pro,
  gemini15Flash,
  ChatGoogleGenerativeAI,
} from '@/lib/ai/langchain/models/gemini';
export type { GeminiChatConfig, GoogleGenerativeAIChatInput } from '@/lib/ai/langchain/models/gemini';

// ============ 工具函数 ============
export {
  generateOutline,
  generateCharacters,
  generateChapter,
  polishContent,
  generateAndParseOutline,
  generateChapters,
  type GenerateOutlineInput,
  type GenerateOutlineOutput,
  type GenerateCharactersInput,
  type Character,
  type GenerateChapterInput,
  type PolishContentInput,
} from '@/lib/ai/langchain/tools/novel-tools';

// ============ 链 ============
export {
  createNovelChain,
  novelChain,
  fastNovelChain,
  qualityNovelChain,
  generateNovel,
  type NovelChainInput,
  type NovelChainOutput,
} from '@/lib/ai/langchain/chains/novel-chain';

export {
  createStoryboardChain,
  storyboardChain,
  denseStoryboardChain,
  sparseStoryboardChain,
  generateStoryboard,
  type StoryboardChainInput,
  type StoryboardChainOutput,
} from '@/lib/ai/langchain/chains/storyboard-chain';

export {
  createVideoChain,
  videoChain,
  hdVideoChain,
  uhdVideoChain,
  generateVideo,
  type VideoChainInput,
  type VideoChainOutput,
} from '@/lib/ai/langchain/chains/video-chain';

export {
  createWorkflowChain,
  workflowChain,
  executeWorkflow,
  type WorkflowConfig,
  type WorkflowResult,
  type ProgressCallback,
} from '@/lib/ai/langchain/chains/workflow-chain';

// ============ Prompt 模板 ============
export {
  novelOutlineTemplate,
  chapterGenerationTemplate,
  characterGenerationTemplate,
  polishContentTemplate,
} from '@/lib/ai/langchain/prompts/novel-prompts';

export {
  sceneAnalysisTemplate,
  shotGenerationTemplate,
  imagePromptTemplate,
} from '@/lib/ai/langchain/prompts/storyboard-prompts';

// ============ Tracers ============
export { WorkflowTracer, createWorkflowTracer, createProgressStream } from '@/lib/ai/langchain/tracers';
export type { WorkflowTrace, ProgressEvent } from '@/lib/ai/langchain/tracers';

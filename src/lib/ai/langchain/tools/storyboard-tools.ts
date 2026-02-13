/**
 * 分镜生成工具函数 (纯函数)
 *
 * 所有函数都是纯函数，无副作用，易于测试和组合
 */

import { RunnableSequence } from '@langchain/core/runnables';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { createGeminiChat } from '../models/gemini';
import {
  sceneAnalysisTemplate,
  shotGenerationTemplate,
  imagePromptTemplate,
} from '../prompts/storyboard-prompts';

/**
 * 类型定义
 */
export interface AnalyzeChapterInput {
  chapterContent: string;
  chapterNumber: number;
  visualStyle?: string;
  shotCount?: number;
}

export interface Scene {
  id: string;
  location: string;
  timeOfDay: 'day' | 'night' | 'dawn' | 'dusk';
  mood: string;
  characters: string[];
  narrative: string;
  action?: string;
  dialogue?: string[];
  suggestedShots?: number;
}

export interface AnalyzeChapterOutput {
  scenes: Scene[];
}

export interface GenerateShotsInput {
  scene: Scene;
  visualStyle?: string;
}

export interface Shot {
  id: string;
  sceneId?: string;
  shotType: 'wide' | 'medium' | 'closeup' | 'extreme-closeup';
  angle: 'eye-level' | 'low-angle' | 'high-angle' | 'dutch';
  movement: 'static' | 'pan' | 'tilt' | 'zoom' | 'tracking';
  duration: number;
  description: string;
  subject: string;
  cameraPosition: string;
  transition?: 'cut' | 'fade' | 'dissolve';
}

export interface GenerateShotsOutput {
  shots: Shot[];
}

export interface GenerateImagePromptInput {
  shot: Shot;
  scene: Scene;
  visualStyle?: string;
}

/**
 * 解析函数: 场景分析 JSON
 */
export function parseSceneAnalysis(json: string): AnalyzeChapterOutput {
  try {
    const parsed = JSON.parse(json);
    return {
      scenes: parsed.scenes || [],
    };
  } catch (error) {
    console.error('Failed to parse scene analysis JSON:', error);
    return {
      scenes: [],
    };
  }
}

/**
 * 解析函数: 镜头生成 JSON
 */
export function parseShots(json: string): GenerateShotsOutput {
  try {
    const parsed = JSON.parse(json);
    return {
      shots: parsed.shots || [],
    };
  } catch (error) {
    console.error('Failed to parse shots JSON:', error);
    return {
      shots: [],
    };
  }
}

/**
 * 纯函数: 分析章节场景
 */
export async function analyzeChapter(input: AnalyzeChapterInput): Promise<AnalyzeChapterOutput> {
  const llm = createGeminiChat({ model: 'gemini-2.5-flash' });

  const chain = RunnableSequence.from([sceneAnalysisTemplate, llm, new StringOutputParser()]);

  const result = await chain.invoke({
    chapterContent: input.chapterContent,
    visualStyle: input.visualStyle || 'cinematic',
    shotCount: input.shotCount || 5,
  });

  return parseSceneAnalysis(result);
}

/**
 * 纯函数: 为场景生成镜头
 */
export async function generateShots(input: GenerateShotsInput): Promise<GenerateShotsOutput> {
  const llm = createGeminiChat({ model: 'gemini-2.5-flash' });

  const chain = RunnableSequence.from([shotGenerationTemplate, llm, new StringOutputParser()]);

  const result = await chain.invoke({
    location: input.scene.location,
    timeOfDay: input.scene.timeOfDay,
    mood: input.scene.mood,
    characters: input.scene.characters.join(', '),
    narrative: input.scene.narrative,
    action: input.scene.action || '',
    dialogue: input.scene.dialogue?.join(', ') || '',
    visualStyle: input.visualStyle || 'cinematic',
    suggestedShots: input.scene.suggestedShots || 5,
  });

  return parseShots(result);
}

/**
 * 纯函数: 生成图像提示词
 */
export async function generateImagePrompt(input: GenerateImagePromptInput): Promise<string> {
  const llm = createGeminiChat({ model: 'gemini-2.5-flash' });

  const chain = RunnableSequence.from([imagePromptTemplate, llm, new StringOutputParser()]);

  return await chain.invoke({
    location: input.scene.location,
    timeOfDay: input.scene.timeOfDay,
    mood: input.scene.mood,
    shotType: input.shot.shotType,
    angle: input.shot.angle,
    description: input.shot.description,
    visualStyle: input.visualStyle || 'cinematic',
  });
}

/**
 * 组合函数: 分析所有章节并生成所有镜头
 */
export async function analyzeAndGenerateShots(
  chapters: Array<{
    number: number;
    title: string;
    content: string;
  }>,
  config?: {
    visualStyle?: string;
    shotDensity?: 'sparse' | 'medium' | 'dense';
  }
): Promise<{ scenes: Scene[]; shots: Shot[] }> {
  const scenes: Scene[] = [];
  const shots: Shot[] = [];

  // 分析每个章节的场景
  for (const chapter of chapters) {
    const { scenes: chapterScenes } = await analyzeChapter({
      chapterContent: chapter.content,
      chapterNumber: chapter.number,
      visualStyle: config?.visualStyle,
      shotCount: config?.shotDensity === 'dense' ? 8 : config?.shotDensity === 'sparse' ? 3 : 5,
    });

    scenes.push(...chapterScenes);
  }

  // 为每个场景生成镜头
  for (const scene of scenes) {
    const { shots: sceneShots } = await generateShots({
      scene,
      visualStyle: config?.visualStyle,
    });

    // 添加场景 ID 到镜头
    const shotsWithSceneId = sceneShots.map((shot) => ({
      ...shot,
      sceneId: scene.id,
    }));

    shots.push(...shotsWithSceneId);
  }

  return { scenes, shots };
}

/**
 * 组合函数: 为所有镜头生成图像提示词
 */
export async function generateAllImagePrompts(
  shots: Shot[],
  scenes: Scene[],
  config?: {
    visualStyle?: string;
  }
): Promise<Map<string, string>> {
  const promptMap = new Map<string, string>();

  for (const shot of shots) {
    const scene = scenes.find((s) => s.id === shot.sceneId);
    if (!scene) continue;

    const prompt = await generateImagePrompt({
      shot,
      scene,
      visualStyle: config?.visualStyle,
    });

    promptMap.set(shot.id, prompt);
  }

  return promptMap;
}

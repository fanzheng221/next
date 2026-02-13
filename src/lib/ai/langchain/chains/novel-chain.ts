/**
 * 小说生成链 (函数式组合)
 *
 * 使用 RunnableSequence 进行函数式组合
 */

import { RunnableSequence } from '@langchain/core/runnables';
import { StringOutputParser } from '@langchain/core/output_parsers';
import type { RunnableConfig } from '@langchain/core/runnables';
import { createZhipuChat } from '../models/zhipuai';
import {
  novelOutlineTemplate,
  characterGenerationTemplate,
  chapterGenerationTemplate,
} from '../prompts/novel-prompts';
import {
  generateOutline,
  generateCharacters,
  generateChapter,
  parseOutline,
  parseCharacters,
} from '../tools/novel-tools';

/**
 * 链输入类型
 */
export interface NovelChainInput {
  title: string;
  genre: string;
  theme: string;
  chapterCount: number;
}

/**
 * 链输出类型
 */
export interface NovelChainOutput {
  outline: any;
  characters: any[];
  chapters: Array<{
    number: number;
    title: string;
    content: string;
  }>;
}

/**
 * 工厂函数: 创建小说生成链
 *
 * @example
 * ```ts
 * const chain = createNovelChain({ model: 'glm-4-flash' })
 * const result = await chain.invoke({
 *   title: "我的小说",
 *   genre: "玄幻",
 *   theme: "成长",
 *   chapterCount: 5
 * })
 * ```
 */
export function createNovelChain(config?: {
  model?: 'glm-4' | 'glm-4-flash' | 'glm-4-air';
  onProgress?: (step: string, progress: number) => void;
}) {
  const llm = createZhipuChat({ model: config?.model || 'glm-4-flash' });
  const stringParser = new StringOutputParser();

  // 子链1: 生成大纲
  const outlineChain = RunnableSequence.from([novelOutlineTemplate, llm as any, stringParser]);

  // 子链2: 生成人物
  const characterChain = RunnableSequence.from([
    (input: NovelChainInput) => ({
      genre: input.genre,
      theme: input.theme,
      count: 3,
    }),
    characterGenerationTemplate,
    llm as any,
    stringParser,
  ]);

  // 主链: 组合所有步骤
  return RunnableSequence.from([
    // Step 1: 生成大纲
    async (input: NovelChainInput) => {
      config?.onProgress?.('生成大纲', 10);
      const outlineJson = await outlineChain.invoke(input);
      config?.onProgress?.('大纲生成完成', 30);

      const outline = parseOutline(outlineJson);
      return { ...input, outline };
    },

    // Step 2: 生成人物
    async (input: any) => {
      config?.onProgress?.('生成人物', 40);
      const charactersJson = await characterChain.invoke(input);
      config?.onProgress?.('人物生成完成', 50);

      const characters = parseCharacters(charactersJson);
      return { ...input, characters };
    },

    // Step 3: 逐章生成
    async (input: any) => {
      const chapters: any[] = [];
      const totalChapters = input.outline.chapters.length;

      for (let i = 0; i < totalChapters; i++) {
        const chapterInfo = input.outline.chapters[i];
        const progress = 50 + (i / totalChapters) * 50;

        config?.onProgress?.(`生成第${i + 1}章`, Math.round(progress));

        const content = await generateChapter({
          chapterTitle: chapterInfo.title,
          chapterNumber: i + 1,
          outline: JSON.stringify(chapterInfo),
          genre: input.genre,
          targetWords: 3000,
          characters: JSON.stringify(input.characters),
          previousContext: i === 0 ? '' : chapters[i - 1]?.content?.slice(-500) || '',
        });

        chapters.push({
          number: i + 1,
          title: chapterInfo.title,
          content,
        });
      }

      config?.onProgress?.('全部章节生成完成', 100);

      return {
        outline: input.outline,
        characters: input.characters,
        chapters,
      };
    },
  ]);
}

/**
 * 便捷函数: 预配置的链
 */
export const novelChain = createNovelChain();
export const fastNovelChain = createNovelChain({ model: 'glm-4-flash' });
export const qualityNovelChain = createNovelChain({ model: 'glm-4' });

/**
 * 简化函数: 直接生成小说
 *
 * @example
 * ```ts
 * const novel = await generateNovel({
 *   title: "我的小说",
 *   genre: "玄幻",
 *   theme: "成长",
 *   chapterCount: 5,
 *   onProgress: (step, progress) => console.log(`${step}: ${progress}%`)
 * })
 * ```
 */
export async function generateNovel(
  input: NovelChainInput & {
    onProgress?: (step: string, progress: number) => void;
  }
): Promise<NovelChainOutput> {
  const chain = createNovelChain({
    onProgress: input.onProgress,
  });

  return await chain.invoke(input);
}

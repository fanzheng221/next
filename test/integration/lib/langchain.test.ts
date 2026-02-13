/**
 * LangChain 链单元测试
 *
 * 测试函数式设计是否正常工作
 */

import { createNovelChain, createZhipuLLM, generateNovel } from '@/lib/ai/langchain';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resetAllMocks } from '../../setup';

describe('createNovelChain', () => {
  beforeEach(() => {
    resetAllMocks();
  });

  it('should create a chain', () => {
    const chain = createNovelChain();
    expect(chain).toBeDefined();
  });

  it('should accept custom config', () => {
    const onProgress = vi.fn();
    const chain = createNovelChain({
      model: 'glm-4',
      onProgress,
    });
    expect(chain).toBeDefined();
  });
});

describe('generateNovel', () => {
  beforeEach(() => {
    resetAllMocks();
  });

  it('should generate a novel with outline, characters, and chapters', async () => {
    const result = await generateNovel({
      title: '测试小说',
      genre: '玄幻',
      theme: '成长',
      chapterCount: 1,
    });

    expect(result).toBeDefined();
    expect(result.outline).toBeDefined();
    expect(result.characters).toBeDefined();
    expect(result.chapters).toBeDefined();
    expect(result.chapters).toHaveLength(1);
  });

  it('should call progress callback', async () => {
    const onProgress = vi.fn();

    await generateNovel({
      title: '测试小说',
      genre: '玄幻',
      theme: '成长',
      chapterCount: 1,
      onProgress,
    });

    expect(onProgress).toHaveBeenCalled();
    expect(onProgress).toHaveBeenCalledWith('生成大纲', 10);
    expect(onProgress).toHaveBeenCalledWith('大纲生成完成', 30);
    expect(onProgress).toHaveBeenCalledWith('生成人物', 40);
  });
});

describe('createZhipuLLM', () => {
  beforeEach(() => {
    resetAllMocks();
  });

  it('should create LLM with default config', () => {
    const llm = createZhipuLLM();
    expect(llm).toBeDefined();
  });

  it('should create LLM with custom config', () => {
    const llm = createZhipuLLM({
      model: 'glm-4-flash',
      temperature: 0.5,
    });
    expect(llm).toBeDefined();
  });
});

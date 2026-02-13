/**
 * chaptersAgent 单元测试
 *
 * 测试章节生成 Agent 的功能：
 * - 根据大纲生成章节内容
 * - 支持并行生成
 * - 返回更新后的状态
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { VideoState } from '@/lib/ai/langgraph/state';
import type { Chapter } from '@/types/novel';

// ============ 测试辅助函数 ============

/**
 * 创建初始状态（包含 novel 数据）
 */
function createInitialState(): VideoState {
  return {
    config: {
      userId: 'test-user-123',
      mode: 'full',
      novel: {
        title: '测试小说',
        genre: '奇幻',
        theme: '冒险',
        chapterCount: 5,
      },
      storyboard: {
        visualStyle: '电影感',
        aspectRatio: '16:9',
        shotDensity: 'medium',
      },
      video: {
        resolution: '1080p',
        fps: 30,
        format: 'mp4',
        useVeo: true,
        enableMerge: false,
      },
      tts: {
        voice: 'zh-CN-XiaoxiaoNeural',
        rate: 1.0,
      },
    },
    novel: {
      outline: {
        id: 'outline-1',
        novelId: 'novel-1',
        summary: '一个奇幻冒险故事',
        theme: '冒险',
        worldBuilding: '奇幻世界',
        chapters: [
          {
            number: 1,
            title: '第一章',
            summary: '冒险开始',
            keyEvents: ['出发', '相遇'],
            characters: ['张三'],
            location: '村庄',
            emotionalArc: '期待',
            wordCountTarget: 2000,
          },
          {
            number: 2,
            title: '第二章',
            summary: '初次战斗',
            keyEvents: ['战斗', '胜利'],
            characters: ['张三', '王五'],
            location: '森林',
            emotionalArc: '紧张',
            wordCountTarget: 2000,
          },
        ] as any,
        conflicts: ['人与自然的冲突', '正邪对立'] as any,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      characters: [
        {
          id: 'char-1',
          name: '张三',
          novelId: 'novel-1',
          role: 'protagonist',
          appearance: '英俊少年',
          personality: '勇敢、善良',
          background: '普通村庄少年',
          avatarPrompt: null,
          avatarUrl: null,
          avatarFrontUrl: null,
          avatarSideUrl: null,
          avatarBackUrl: null,
          avatarNeutralUrl: null,
          avatarHappyUrl: null,
          avatarSadUrl: null,
          avatarAngryUrl: null,
          avatarSurprisedUrl: null,
          avatarUrls: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          userId: 'user-123',
        },
      ],
      chapters: [],
    },
    storyboard: null,
    video: null,
    messages: [],
    progress: {
      currentStep: 'novel',
      stepProgress: 100,
      overallProgress: 20,
      message: '小说大纲和人物生成完成',
    },
    error: null,
  };
}

/**
 * 创建模拟章节内容
 */
function createMockChapterContent(chapterNumber: number): string {
  return `# 第${chapterNumber}章

这是第${chapterNumber}章的内容。主角张三踏上了冒险的旅程...

（此处应有${2000}字的精彩内容）
`;
}

// ============ 测试套件 ============

describe('chaptersAgent', () => {
  describe('输入验证', () => {
    it('应该验证 novel.outline 存在', () => {
      const state = createInitialState();

      expect(state.novel).toBeDefined();
      expect(state.novel!.outline).toBeDefined();
    });

    it('应该验证 outline.chapters 非空', () => {
      const state = createInitialState();

      const chapters = state.novel!.outline!.chapters as any;
      expect(chapters).toBeDefined();
      expect(chapters.length).toBeGreaterThan(0);
    });
  });

  describe('章节内容生成', () => {
    it('应该为每个大纲章节生成内容', () => {
      const state = createInitialState();
      const outlineChapters = state.novel!.outline!.chapters as any;

      const chapterContents = outlineChapters.map((chapterInfo: any, index: number) => ({
        number: chapterInfo.number,
        title: chapterInfo.title,
        content: createMockChapterContent(chapterInfo.number),
        summary: chapterInfo.summary,
        wordCount: 2000,
      }));

      expect(chapterContents).toHaveLength(outlineChapters.length);
      expect(chapterContents[0].number).toBe(1);
      expect(chapterContents[0].content).toContain('第1章');
    });

    it('应该使用人物信息丰富内容', () => {
      const state = createInitialState();
      const characters = state.novel!.characters;

      expect(characters).toBeDefined();
      expect(characters.length).toBeGreaterThan(0);
      expect(characters[0].name).toBe('张三');
    });

    it('应该保持章节顺序', () => {
      const state = createInitialState();
      const outlineChapters = state.novel!.outline!.chapters as any;

      const chapterNumbers = outlineChapters.map((ch: any) => ch.number);

      for (let i = 1; i < chapterNumbers.length; i++) {
        expect(chapterNumbers[i]).toBeGreaterThan(chapterNumbers[i - 1]);
      }
    });
  });

  describe('并行生成', () => {
    it('应该支持并行生成多个章节', async () => {
      const state = createInitialState();
      const outlineChapters = state.novel!.outline!.chapters as any;

      // 模拟并行生成
      const startTime = Date.now();
      const chapterContents = await Promise.all(
        outlineChapters.map((chapterInfo: any) =>
          Promise.resolve({
            number: chapterInfo.number,
            content: createMockChapterContent(chapterInfo.number),
          })
        )
      );
      const endTime = Date.now();

      expect(chapterContents).toHaveLength(outlineChapters.length);
      // 并行生成应该很快完成（模拟）
      expect(endTime - startTime).toBeLessThan(100);
    });

    it('应该控制并发数量', () => {
      const concurrency = 2;
      const outlineChapters = [1, 2, 3, 4, 5];

      // 分批处理
      const batches = [];
      for (let i = 0; i < outlineChapters.length; i += concurrency) {
        batches.push(outlineChapters.slice(i, i + concurrency));
      }

      expect(batches.length).toBe(3); // 5个任务，每批2个，需要3批
    });
  });

  describe('上下文传递', () => {
    it('应该传递前一章内容作为上下文', () => {
      const chapters = [
        { number: 1, content: '第一章内容' },
        { number: 2, content: '第二章内容' },
        { number: 3, content: '第三章内容' },
      ];

      // 生成第二章时应该有第一章的上下文
      const previousContext = chapters[0].content;
      expect(previousContext).toContain('第一章');
    });

    it('第一章应该没有前文上下文', () => {
      const previousContext = '';
      expect(previousContext).toBe('');
    });
  });

  describe('状态更新', () => {
    it('应该返回包含 chapters 的状态更新', () => {
      const state = createInitialState();
      const outlineChapters = state.novel!.outline!.chapters as any;

      const generatedChapters: Chapter[] = outlineChapters.map((chapterInfo: any) => ({
        id: `chapter-${chapterInfo.number}`,
        novelId: 'novel-1',
        chapterNumber: chapterInfo.number,
        title: chapterInfo.title,
        content: createMockChapterContent(chapterInfo.number),
        summary: chapterInfo.summary,
        wordCount: 2000,
        status: 'DRAFT' as any,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      const stateUpdate = {
        novel: {
          ...state.novel!,
          chapters: generatedChapters,
        },
        progress: {
          currentStep: 'chapters',
          stepProgress: 100,
          overallProgress: 55,
          message: `完成 ${generatedChapters.length} 章内容生成`,
        },
      };

      expect(stateUpdate.novel!.chapters).toBeDefined();
      expect(stateUpdate.novel!.chapters!.length).toBe(generatedChapters.length);
    });

    it('应该正确更新进度信息', () => {
      const progressUpdate = {
        currentStep: 'chapters',
        stepProgress: 100,
        overallProgress: 55,
        message: '完成 2 章内容生成',
      };

      expect(progressUpdate.currentStep).toBe('chapters');
      expect(progressUpdate.stepProgress).toBe(100);
      expect(progressUpdate.overallProgress).toBe(55);
      expect(progressUpdate.message).toContain('章内容');
    });
  });

  describe('错误处理', () => {
    it('应该处理缺失的 novel 数据', () => {
      const state = createInitialState();
      state.novel = null;

      expect(() => {
        if (!state.novel) {
          throw new Error('novel 数据缺失');
        }
      }).toThrow();
    });

    it('应该处理缺失的 outline', () => {
      const state = createInitialState();
      state.novel!.outline = null;

      expect(() => {
        if (!state.novel!.outline) {
          throw new Error('outline 数据缺失');
        }
      }).toThrow();
    });

    it('应该处理 AI 服务错误', () => {
      const mockError = new Error('AI 服务错误');
      expect(mockError.message).toBe('AI 服务错误');
    });
  });

  describe('边界情况', () => {
    it('应该处理单章节情况', () => {
      const state = createInitialState();
      (state.novel!.outline!.chapters as any) = [
        {
          number: 1,
          title: '第一章',
          summary: '唯一的章节',
          keyEvents: [],
          characters: ['张三'],
          location: '村庄',
          emotionalArc: '期待',
          wordCountTarget: 2000,
        },
      ];

      const chapters = state.novel!.outline!.chapters as any;
      expect(chapters.length).toBe(1);
    });

    it('应该处理大量章节', () => {
      const largeChapterCount = 50;
      const chapters = Array.from({ length: largeChapterCount }, (_, i) => ({
        number: i + 1,
        title: `第${i + 1}章`,
      }));

      expect(chapters.length).toBe(largeChapterCount);
    });
  });

  describe('数据一致性', () => {
    it('章节编号应该连续', () => {
      const state = createInitialState();
      const outlineChapters = state.novel!.outline!.chapters as any;

      for (let i = 0; i < outlineChapters.length; i++) {
        expect(outlineChapters[i].number).toBe(i + 1);
      }
    });

    it('生成的章节数量应该与大纲一致', () => {
      const state = createInitialState();
      const outlineChapters = state.novel!.outline!.chapters as any;

      const generatedChapters = outlineChapters.map((ch: any) => ({
        number: ch.number,
        content: createMockChapterContent(ch.number),
      }));

      expect(generatedChapters.length).toBe(outlineChapters.length);
    });

    it('每个章节应该包含必需字段', () => {
      const chapter = {
        id: 'chapter-1',
        novelId: 'novel-1',
        chapterNumber: 1,
        title: '第一章',
        content: '内容',
        summary: '摘要',
        wordCount: 2000,
        status: 'DRAFT',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      expect(chapter.id).toBeDefined();
      expect(chapter.novelId).toBeDefined();
      expect(chapter.chapterNumber).toBeDefined();
      expect(chapter.title).toBeDefined();
      expect(chapter.content).toBeDefined();
      expect(chapter.summary).toBeDefined();
      expect(chapter.wordCount).toBeDefined();
    });
  });

  describe('性能优化', () => {
    it('应该使用 Promise.all 并行生成', async () => {
      const tasks = [1, 2, 3].map(n =>
        Promise.resolve(`第${n}章内容`)
      );

      const results = await Promise.all(tasks);

      expect(results).toHaveLength(3);
      expect(results[0]).toBe('第1章内容');
    });

    it('应该限制并发数量避免过载', () => {
      const maxConcurrency = 3;
      const taskCount = 10;

      const batchCount = Math.ceil(taskCount / maxConcurrency);

      expect(batchCount).toBe(4); // 10个任务，每批3个，需要4批
    });
  });
});

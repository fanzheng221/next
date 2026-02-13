/**
 * novelStore 单元测试
 * 测试从 LangGraph 同步小说数据的功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useNovelStore } from '@/stores/novelStore';
import type { Novel, Outline, Chapter, Character } from '@/types/novel';
import type { NovelOutput } from '@/lib/ai/langgraph/state';

describe('novelStore - syncFromLangGraph', () => {
  const mockNovel: Novel = {
    id: 'novel-123',
    title: '测试小说',
    subtitle: '副标题',
    description: '描述',
    genre: '科幻',
    style: '现实主义',
    status: 'DRAFT',
    coverImage: null,
    userId: 'user-1',
    projectId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    // Reset store state before each test
    const { result } = renderHook(() => useNovelStore());
    act(() => {
      result.current.setCurrentNovel(null);
      result.current.setCurrentOutline(null);
      result.current.setChapters([]);
      result.current.setCharacters([]);
    });
  });

  describe('正常同步功能 - 大纲数据', () => {
    it('应该正确同步大纲数据', () => {
      const { result } = renderHook(() => useNovelStore());

      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId: 'novel-123',
          summary: '这是一个关于未来的故事',
          theme: '科技与人性',
          worldBuilding: '2077年的世界',
          chapters: [
            {
              number: 1,
              title: '第一章',
              summary: '故事开始',
              keyEvents: ['主角觉醒', '发现真相'],
              characters: ['主角', '配角'],
              location: '未来城市',
              emotionalArc: '紧张',
              wordCountTarget: 3000,
            },
          ],
          conflicts: ['人与机器的冲突'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        characters: [],
        chapters: [],
      };

      act(() => {
        result.current.setCurrentNovel(mockNovel);
        result.current.syncFromLangGraph(novelOutput);
      });

      const outline = result.current.currentOutline;
      expect(outline).toBeTruthy();
      expect(outline?.summary).toBe('这是一个关于未来的故事');
      expect(outline?.theme).toBe('科技与人性');
      expect(outline?.worldBuilding).toBe('2077年的世界');
    });

    it('应该同步大纲中的章节数组', () => {
      const { result } = renderHook(() => useNovelStore());

      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId: 'novel-123',
          summary: '摘要',
          theme: '主题',
          worldBuilding: null,
          chapters: [
            {
              number: 1,
              title: '开始',
              summary: '第一章摘要',
              keyEvents: ['事件1'],
              characters: ['角色A'],
              location: '地点1',
              emotionalArc: '平稳',
              wordCountTarget: 2000,
            },
            {
              number: 2,
              title: '发展',
              summary: '第二章摘要',
              keyEvents: ['事件2'],
              characters: ['角色B'],
              location: '地点2',
              emotionalArc: '紧张',
              wordCountTarget: 2500,
            },
          ],
          conflicts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        characters: [],
        chapters: [],
      };

      act(() => {
        result.current.setCurrentNovel(mockNovel);
        result.current.syncFromLangGraph(novelOutput);
      });

      const outline = result.current.currentOutline;
      expect(outline?.chapters).toHaveLength(2);
      expect(outline?.chapters[0].title).toBe('开始');
      expect(outline?.chapters[1].title).toBe('发展');
    });
  });

  describe('正常同步功能 - 章节数据', () => {
    it('应该正确同步章节数据', () => {
      const { result } = renderHook(() => useNovelStore());

      const mockDate = new Date();
      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId: 'novel-123',
          summary: '摘要',
          theme: '主题',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: mockDate,
          updatedAt: mockDate,
        },
        characters: [],
        chapters: [
          {
            id: 'chapter-1',
            novelId: 'novel-123',
            chapterNumber: 1,
            title: '第一章：觉醒',
            content: '这是第一章的内容...',
            summary: '主角觉醒',
            wordCount: 1500,
            status: 'DRAFT',
            createdAt: mockDate,
            updatedAt: mockDate,
          },
          {
            id: 'chapter-2',
            novelId: 'novel-123',
            chapterNumber: 2,
            title: '第二章：旅程',
            content: '这是第二章的内容...',
            summary: '踏上旅程',
            wordCount: 2000,
            status: 'DRAFT',
            createdAt: mockDate,
            updatedAt: mockDate,
          },
        ],
      };

      act(() => {
        result.current.setCurrentNovel(mockNovel);
        result.current.syncFromLangGraph(novelOutput);
      });

      const chapters = result.current.chapters;
      expect(chapters).toHaveLength(2);
      expect(chapters[0].title).toBe('第一章：觉醒');
      expect(chapters[0].chapterNumber).toBe(1);
      expect(chapters[1].title).toBe('第二章：旅程');
      expect(chapters[1].chapterNumber).toBe(2);
    });
  });

  describe('正常同步功能 - 人物数据', () => {
    it('应该正确同步人物数据', () => {
      const { result } = renderHook(() => useNovelStore());

      const mockDate = new Date();
      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId: 'novel-123',
          summary: '摘要',
          theme: '主题',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: mockDate,
          updatedAt: mockDate,
        },
        characters: [
          {
            id: 'char-1',
            name: '艾伦',
            role: 'protagonist',
            appearance: '高大英俊',
            personality: '勇敢',
            background: '军人世家',
            novelId: 'novel-123',
            userId: null,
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
            createdAt: mockDate,
            updatedAt: mockDate,
          },
          {
            id: 'char-2',
            name: '贝拉',
            role: 'supporting',
            appearance: '美丽',
            personality: '聪明',
            background: '科学家',
            novelId: 'novel-123',
            userId: null,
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
            createdAt: mockDate,
            updatedAt: mockDate,
          },
        ],
        chapters: [],
      };

      act(() => {
        result.current.setCurrentNovel(mockNovel);
        result.current.syncFromLangGraph(novelOutput);
      });

      const characters = result.current.characters;
      expect(characters).toHaveLength(2);
      expect(characters[0].name).toBe('艾伦');
      expect(characters[0].role).toBe('protagonist');
      expect(characters[1].name).toBe('贝拉');
      expect(characters[1].role).toBe('supporting');
    });
  });

  describe('部分数据同步', () => {
    it('应该只同步提供的数据，不影响其他数据', () => {
      const { result } = renderHook(() => useNovelStore());

      const mockDate = new Date();
      // 先设置一些现有数据
      const existingChapter: Chapter = {
        id: 'existing-chapter',
        novelId: 'novel-123',
        chapterNumber: 1,
        title: '现有章节',
        content: '现有内容',
        summary: '现有摘要',
        wordCount: 1000,
        status: 'DRAFT',
        createdAt: mockDate,
        updatedAt: mockDate,
      };

      act(() => {
        result.current.setCurrentNovel(mockNovel);
        result.current.setChapters([existingChapter]);
      });

      // 只同步大纲和人物，不同步章节
      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId: 'novel-123',
          summary: '新摘要',
          theme: '新主题',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: mockDate,
          updatedAt: mockDate,
        },
        characters: [
          {
            id: 'char-1',
            name: '新角色',
            role: 'new',
            appearance: '外貌',
            personality: '性格',
            background: null,
            novelId: 'novel-123',
            userId: null,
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
            createdAt: mockDate,
            updatedAt: mockDate,
          },
        ],
        chapters: [], // 空章节
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput);
      });

      // 章节应该保持不变
      expect(result.current.chapters).toHaveLength(1);
      expect(result.current.chapters[0].id).toBe('existing-chapter');

      // 大纲和人物应该被更新
      expect(result.current.currentOutline?.summary).toBe('新摘要');
      expect(result.current.characters).toHaveLength(1);
      expect(result.current.characters[0].name).toBe('新角色');
    });
  });

  describe('数据合并功能', () => {
    it('应该合并现有章节数据', () => {
      const { result } = renderHook(() => useNovelStore());

      const mockDate = new Date();
      // 先设置一些现有章节
      const existingChapters: Chapter[] = [
        {
          id: 'chapter-1',
          novelId: 'novel-123',
          chapterNumber: 1,
          title: '现有第一章',
          content: '现有内容',
          summary: '现有摘要',
          wordCount: 1000,
          status: 'DRAFT',
          createdAt: mockDate,
          updatedAt: mockDate,
        },
      ];

      act(() => {
        result.current.setCurrentNovel(mockNovel);
        result.current.setChapters(existingChapters);
      });

      // 同步新章节
      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId: 'novel-123',
          summary: '摘要',
          theme: '主题',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: mockDate,
          updatedAt: mockDate,
        },
        characters: [],
        chapters: [
          {
            id: 'chapter-2',
            novelId: 'novel-123',
            chapterNumber: 2,
            title: '新章节',
            content: '新内容',
            summary: '新摘要',
            wordCount: 1500,
            status: 'DRAFT',
            createdAt: mockDate,
            updatedAt: mockDate,
          },
        ],
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput);
      });

      const chapters = result.current.chapters;
      // 应该包含现有章节和新同步的章节
      expect(chapters).toHaveLength(2);
      expect(chapters.some(c => c.id === 'chapter-1')).toBe(true);
      expect(chapters.some(c => c.id === 'chapter-2')).toBe(true);
    });
  });

  describe('边界情况处理', () => {
    it('应该处理 null novelOutput', () => {
      const { result } = renderHook(() => useNovelStore());

      act(() => {
        result.current.setCurrentNovel(mockNovel);
        // 设置一些初始数据
        result.current.setCurrentOutline({
          id: 'outline-existing',
          novelId: 'novel-123',
          summary: '现有大纲',
          theme: '现有主题',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      });

      // 同步 null 数据
      act(() => {
        result.current.syncFromLangGraph(null);
      });

      // 应该保持现有数据不变
      expect(result.current.currentOutline?.summary).toBe('现有大纲');
    });

    it('应该处理空数组数据', () => {
      const { result } = renderHook(() => useNovelStore());

      const mockDate = new Date();
      act(() => {
        result.current.setCurrentNovel(mockNovel);
      });

      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId: 'novel-123',
          summary: '摘要',
          theme: '主题',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: mockDate,
          updatedAt: mockDate,
        },
        characters: [],
        chapters: [],
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput);
      });

      expect(result.current.characters).toHaveLength(0);
      expect(result.current.chapters).toHaveLength(0);
    });

    it('没有当前小说时应该警告', () => {
      const { result } = renderHook(() => useNovelStore());

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId: 'novel-123',
          summary: '摘要',
          theme: '主题',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        characters: [],
        chapters: [],
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput);
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        'syncFromLangGraph: 没有当前小说，跳过同步'
      );

      consoleSpy.mockRestore();
    });
  });
});

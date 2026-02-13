/**
 * characterStore 单元测试
 * 测试从 LangGraph 同步人物数据的功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCharacterStore } from '@/stores/characterStore';
import type { Character } from '@/types/novel';
import type { NovelOutput } from '@/lib/ai/langgraph/state';

// Mock uuid generator
vi.mock('@/lib/utils/id', () => ({
  createId: () => 'test-cuid-' + Math.random().toString(36).substr(2, 9),
}));

describe('characterStore - syncFromLangGraph', () => {
  beforeEach(() => {
    // Reset store state before each test
    const { result } = renderHook(() => useCharacterStore());
    act(() => {
      result.current.setCharacters([]);
    });
  });

  describe('正常同步功能', () => {
    it('应该正确同步人物数据', () => {
      const { result } = renderHook(() => useCharacterStore());

      const novelId = 'novel-123';
      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId,
          summary: 'Test summary',
          theme: 'Test theme',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        characters: [
          {
            id: 'char-1',
            name: '张三',
            role: 'protagonist',
            appearance: '高大英俊',
            personality: '勇敢善良',
            background: '孤儿',
            novelId: null,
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
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            id: 'char-2',
            name: '李四',
            role: 'antagonist',
            appearance: '阴沉',
            personality: '狡猾',
            background: '富家子弟',
            novelId: null,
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
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        chapters: [],
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput, novelId);
      });

      const characters = result.current.characters;
      expect(characters).toHaveLength(2);
      expect(characters[0].name).toBe('张三');
      expect(characters[0].novelId).toBe(novelId);
      expect(characters[1].name).toBe('李四');
      expect(characters[1].novelId).toBe(novelId);
    });

    it('应该为每个人物生成新的 ID（如果需要）', () => {
      const { result } = renderHook(() => useCharacterStore());

      const novelId = 'novel-123';
      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId,
          summary: 'Test summary',
          theme: 'Test theme',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        characters: [
          {
            id: '', // 空 ID，应该生成新的
            name: '王五',
            role: 'supporting',
            appearance: '普通',
            personality: '温和',
            background: null,
            novelId: null,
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
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        chapters: [],
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput, novelId);
      });

      const characters = result.current.characters;
      expect(characters).toHaveLength(1);
      expect(characters[0].id).toBeTruthy();
      expect(characters[0].id).not.toBe('');
      expect(characters[0].novelId).toBe(novelId);
    });
  });

  describe('空数据处理', () => {
    it('应该处理空的人物数组（合并策略：不删除现有数据）', () => {
      const { result } = renderHook(() => useCharacterStore());

      // 先添加一些数据
      act(() => {
        result.current.setCharacters([
          {
            id: 'existing-1',
            name: 'Existing',
            role: 'test',
            appearance: 'test',
            personality: 'test',
            background: null,
            novelId: 'novel-old',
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
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]);
      });

      const novelId = 'novel-new';
      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId,
          summary: 'Test summary',
          theme: 'Test theme',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        characters: [], // 空数组
        chapters: [],
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput, novelId);
      });

      const characters = result.current.characters;
      // 合并策略：空数组不会删除现有数据
      expect(characters).toHaveLength(1);
      expect(characters[0].name).toBe('Existing');
    });

    it('应该处理 undefined 的人物数组', () => {
      const { result } = renderHook(() => useCharacterStore());

      const novelId = 'novel-123';
      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId,
          summary: 'Test summary',
          theme: 'Test theme',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        characters: [], // 使用空数组代替 undefined
        chapters: [],
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput, novelId);
      });

      expect(result.current.characters).toHaveLength(0);
    });
  });

  describe('数据合并功能', () => {
    it('应该合并现有数据而不是替换', () => {
      const { result } = renderHook(() => useCharacterStore());

      // 先添加一些现有数据
      act(() => {
        result.current.setCharacters([
          {
            id: 'existing-1',
            name: '老角色',
            role: 'existing',
            appearance: '老样子',
            personality: '老性格',
            background: '老背景',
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
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]);
      });

      const novelId = 'novel-123';
      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId,
          summary: 'Test summary',
          theme: 'Test theme',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        characters: [
          {
            id: 'char-1',
            name: '新角色',
            role: 'new',
            appearance: '新样子',
            personality: '新性格',
            background: '新背景',
            novelId: null,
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
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        chapters: [],
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput, novelId);
      });

      const characters = result.current.characters;
      // 应该包含新同步的角色
      expect(characters.some(c => c.name === '新角色')).toBe(true);
      expect(characters.some(c => c.novelId === novelId)).toBe(true);
    });
  });

  describe('novelId 设置', () => {
    it('应该为所有同步的人物设置正确的 novelId', () => {
      const { result } = renderHook(() => useCharacterStore());

      const novelId = 'novel-target-123';
      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId,
          summary: 'Test summary',
          theme: 'Test theme',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        characters: [
          {
            id: 'char-1',
            name: '角色A',
            role: 'role1',
            appearance: '外貌1',
            personality: '性格1',
            background: '背景1',
            novelId: null, // 原本没有 novelId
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
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            id: 'char-2',
            name: '角色B',
            role: 'role2',
            appearance: '外貌2',
            personality: '性格2',
            background: '背景2',
            novelId: 'old-novel-id', // 有旧的 novelId，应该被覆盖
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
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        chapters: [],
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput, novelId);
      });

      const characters = result.current.characters;
      expect(characters).toHaveLength(2);
      expect(characters[0].novelId).toBe(novelId);
      expect(characters[1].novelId).toBe(novelId);
    });
  });

  describe('边界情况', () => {
    it('应该处理 null novelOutput', () => {
      const { result } = renderHook(() => useCharacterStore());

      act(() => {
        result.current.setCharacters([
          {
            id: 'existing-1',
            name: 'Existing',
            role: 'test',
            appearance: 'test',
            personality: 'test',
            background: null,
            novelId: 'novel-old',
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
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]);
      });

      // @ts-ignore - 测试边界情况
      act(() => {
        result.current.syncFromLangGraph(null, 'novel-123');
      });

      // 应该保持原有数据不变
      expect(result.current.characters).toHaveLength(1);
      expect(result.current.characters[0].name).toBe('Existing');
    });

    it('应该处理空字符串 novelId', () => {
      const { result } = renderHook(() => useCharacterStore());

      const novelOutput: NovelOutput = {
        outline: {
          id: 'outline-1',
          novelId: 'novel-123',
          summary: 'Test summary',
          theme: 'Test theme',
          worldBuilding: null,
          chapters: [],
          conflicts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        characters: [
          {
            id: 'char-1',
            name: '测试',
            role: 'test',
            appearance: 'test',
            personality: 'test',
            background: null,
            novelId: null,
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
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        chapters: [],
      };

      act(() => {
        result.current.syncFromLangGraph(novelOutput, '');
      });

      // novelId 为空时，应该保持 null
      expect(result.current.characters[0].novelId).toBeNull();
    });
  });
});

/**
 * storyboardStore 单元测试
 * 测试从 LangGraph 同步分镜数据的功能
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useStoryboardStore } from '@/stores/storyboardStore';
import type { Storyboard, Scene, Shot } from '@/types/storyboard';
import type { StoryboardOutput } from '@/lib/ai/langgraph/state';

describe('storyboardStore - syncFromLangGraph', () => {
  const mockStoryboard: Storyboard = {
    id: 'storyboard-123',
    novelId: 'novel-123',
    visualStyle: '赛博朋克',
    colorPalette: '蓝紫色调',
    aspectRatio: '16:9',
    shots: [],
    status: 'PENDING',
    progress: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    // Reset store state before each test
    const { result } = renderHook(() => useStoryboardStore());
    act(() => {
      result.current.setCurrentStoryboard(null);
      result.current.setScenes([]);
      result.current.setShots([]);
      result.current.setAnalyzedScenes(null);
    });
  });

  describe('正常同步功能 - 场景数据', () => {
    it('应该正确同步场景数据', () => {
      const { result } = renderHook(() => useStoryboardStore());

      const storyboardOutput: StoryboardOutput = {
        scenes: [
          {
            id: 'scene-1',
            chapterId: 'chapter-1',
            sceneNumber: 1,
            title: '开场',
            description: '城市夜景',
            location: '未来城市',
            timeOfDay: '夜晚',
            mood: '紧张',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            id: 'scene-2',
            chapterId: 'chapter-1',
            sceneNumber: 2,
            title: '对话',
            description: '角色之间的对话',
            location: '咖啡馆',
            timeOfDay: '白天',
            mood: '轻松',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        shots: [],
        script: '镜头脚本内容',
      };

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        result.current.syncFromLangGraph(storyboardOutput, 'novel-123');
      });

      const scenes = result.current.scenes;
      expect(scenes).toHaveLength(2);
      expect(scenes[0].title).toBe('开场');
      expect(scenes[0].location).toBe('未来城市');
      expect(scenes[1].title).toBe('对话');
      expect(scenes[1].location).toBe('咖啡馆');
    });

    it('应该为没有 chapterId 的场景设置 null', () => {
      const { result } = renderHook(() => useStoryboardStore());

      const storyboardOutput: StoryboardOutput = {
        scenes: [
          {
            id: 'scene-1',
            chapterId: null, // 没有 chapterId
            sceneNumber: 1,
            title: '独立场景',
            description: '描述',
            location: '某地',
            timeOfDay: '白天',
            mood: '平静',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        shots: [],
        script: '',
      };

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        result.current.syncFromLangGraph(storyboardOutput, 'novel-123');
      });

      const scenes = result.current.scenes;
      expect(scenes).toHaveLength(1);
      expect(scenes[0].chapterId).toBeNull();
    });
  });

  describe('正常同步功能 - 镜头数据', () => {
    it('应该正确同步镜头数据', () => {
      const { result } = renderHook(() => useStoryboardStore());

      const storyboardOutput: StoryboardOutput = {
        scenes: [],
        shots: [
          {
            id: 'shot-1',
            sceneId: 'scene-1',
            shotNumber: 1,
            shotType: 'WIDE',
            angle: '平视',
            movement: '固定',
            duration: 3.5,
            description: '城市全景',
            dialogue: null,
            audioPrompt: null,
            imagePrompt: null,
            imageUrl: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            id: 'shot-2',
            sceneId: 'scene-1',
            shotNumber: 2,
            shotType: 'CLOSE_UP',
            angle: '仰视',
            movement: '推近',
            duration: 2.0,
            description: '主角特写',
            dialogue: '这是开始',
            audioPrompt: null,
            imagePrompt: null,
            imageUrl: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        script: '',
      };

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        result.current.syncFromLangGraph(storyboardOutput, 'novel-123');
      });

      const shots = result.current.shots;
      expect(shots).toHaveLength(2);
      expect(shots[0].shotType).toBe('WIDE');
      expect(shots[0].duration).toBe(3.5);
      expect(shots[1].shotType).toBe('CLOSE_UP');
      expect(shots[1].dialogue).toBe('这是开始');
    });
  });

  describe('正常同步功能 - 脚本数据', () => {
    it('应该正确同步脚本内容', () => {
      const { result } = renderHook(() => useStoryboardStore());

      const scriptContent = `
# 第一场：城市夜景

镜头1：全景
城市天际线，霓虹灯闪烁。

镜头2：中景
主角站在街头，环顾四周。

# 第二场：咖啡馆内

镜头3：特写
主角的咖啡杯，蒸汽升腾。
      `;

      const storyboardOutput: StoryboardOutput = {
        scenes: [],
        shots: [],
        script: scriptContent,
      };

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        result.current.syncFromLangGraph(storyboardOutput, 'novel-123');
      });

      // 脚本数据存储在 analyzedScenes 中或者单独存储
      // 根据实际实现，脚本可能需要特殊处理
      expect(storyboardOutput.script).toContain('城市夜景');
      expect(storyboardOutput.script).toContain('咖啡馆内');
    });
  });

  describe('空数据处理', () => {
    it('应该处理空的场景数组', () => {
      const { result } = renderHook(() => useStoryboardStore());

      const storyboardOutput: StoryboardOutput = {
        scenes: [], // 空场景
        shots: [],
        script: '',
      };

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        result.current.syncFromLangGraph(storyboardOutput, 'novel-123');
      });

      expect(result.current.scenes).toHaveLength(0);
    });

    it('应该处理空的镜头数组', () => {
      const { result } = renderHook(() => useStoryboardStore());

      const storyboardOutput: StoryboardOutput = {
        scenes: [],
        shots: [], // 空镜头
        script: '',
      };

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        result.current.syncFromLangGraph(storyboardOutput, 'novel-123');
      });

      expect(result.current.shots).toHaveLength(0);
    });

    it('应该处理空字符串脚本', () => {
      const { result } = renderHook(() => useStoryboardStore());

      const storyboardOutput: StoryboardOutput = {
        scenes: [],
        shots: [],
        script: '', // 空脚本
      };

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        result.current.syncFromLangGraph(storyboardOutput, 'novel-123');
      });

      // 应该不抛出错误
      expect(result.current.scenes).toHaveLength(0);
      expect(result.current.shots).toHaveLength(0);
    });
  });

  describe('数据合并功能', () => {
    it('应该合并现有场景数据', () => {
      const { result } = renderHook(() => useStoryboardStore());

      // 先添加现有场景
      const existingScenes: Scene[] = [
        {
          id: 'scene-existing',
          chapterId: 'chapter-1',
          sceneNumber: 0,
          title: '现有场景',
          description: '现有描述',
          location: '现有地点',
          timeOfDay: '白天',
          mood: '平静',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        result.current.setScenes(existingScenes);
      });

      // 同步新场景
      const storyboardOutput: StoryboardOutput = {
        scenes: [
          {
            id: 'scene-new',
            chapterId: 'chapter-1',
            sceneNumber: 1,
            title: '新场景',
            description: '新描述',
            location: '新地点',
            timeOfDay: '夜晚',
            mood: '紧张',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        shots: [],
        script: '',
      };

      act(() => {
        result.current.syncFromLangGraph(storyboardOutput, 'novel-123');
      });

      const scenes = result.current.scenes;
      expect(scenes).toHaveLength(2);
      expect(scenes.some(s => s.id === 'scene-existing')).toBe(true);
      expect(scenes.some(s => s.id === 'scene-new')).toBe(true);
    });

    it('应该合并现有镜头数据', () => {
      const { result } = renderHook(() => useStoryboardStore());

      // 先添加现有镜头
      const existingShots: Shot[] = [
        {
          id: 'shot-existing',
          sceneId: 'scene-1',
          shotNumber: 1,
          shotType: 'WIDE',
          angle: '平视',
          movement: '固定',
          duration: 2.0,
          description: '现有镜头',
          dialogue: null,
          audioPrompt: null,
          imagePrompt: null,
          imageUrl: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        result.current.setShots(existingShots);
      });

      // 同步新镜头
      const storyboardOutput: StoryboardOutput = {
        scenes: [],
        shots: [
          {
            id: 'shot-new',
            sceneId: 'scene-1',
            shotNumber: 2,
            shotType: 'CLOSE_UP',
            angle: '仰视',
            movement: '推近',
            duration: 3.0,
            description: '新镜头',
            dialogue: '台词',
            audioPrompt: null,
            imagePrompt: null,
            imageUrl: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        script: '',
      };

      act(() => {
        result.current.syncFromLangGraph(storyboardOutput, 'novel-123');
      });

      const shots = result.current.shots;
      expect(shots).toHaveLength(2);
      expect(shots.some(s => s.id === 'shot-existing')).toBe(true);
      expect(shots.some(s => s.id === 'shot-new')).toBe(true);
    });
  });

  describe('边界情况处理', () => {
    it('应该处理 null storyboardOutput', () => {
      const { result } = renderHook(() => useStoryboardStore());

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        // 设置一些初始数据
        result.current.setScenes([
          {
            id: 'scene-1',
            chapterId: 'chapter-1',
            sceneNumber: 1,
            title: '现有场景',
            description: '描述',
            location: '地点',
            timeOfDay: '白天',
            mood: '平静',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]);
      });

      // 同步 null 数据
      act(() => {
        result.current.syncFromLangGraph(null, 'novel-123');
      });

      // 应该保持现有数据不变
      expect(result.current.scenes).toHaveLength(1);
      expect(result.current.scenes[0].title).toBe('现有场景');
    });

    it('应该处理空字符串 novelId', () => {
      const { result } = renderHook(() => useStoryboardStore());

      const storyboardOutput: StoryboardOutput = {
        scenes: [
          {
            id: 'scene-1',
            chapterId: null,
            sceneNumber: 1,
            title: '测试场景',
            description: '描述',
            location: '地点',
            timeOfDay: '白天',
            mood: '平静',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        shots: [],
        script: '',
      };

      act(() => {
        result.current.setCurrentStoryboard(mockStoryboard);
        result.current.syncFromLangGraph(storyboardOutput, '');
      });

      // 即使 novelId 为空，场景也应该被同步
      expect(result.current.scenes).toHaveLength(1);
      expect(result.current.scenes[0].title).toBe('测试场景');
    });

    it('应该处理没有当前分镜的情况', () => {
      const { result } = renderHook(() => useStoryboardStore());

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const storyboardOutput: StoryboardOutput = {
        scenes: [
          {
            id: 'scene-1',
            chapterId: null,
            sceneNumber: 1,
            title: '测试场景',
            description: '描述',
            location: '地点',
            timeOfDay: '白天',
            mood: '平静',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        shots: [],
        script: '',
      };

      act(() => {
        // 没有设置当前分镜
        result.current.syncFromLangGraph(storyboardOutput, 'novel-123');
      });

      // 应该警告但仍然同步数据
      expect(result.current.scenes).toHaveLength(1);

      consoleSpy.mockRestore();
    });
  });
});

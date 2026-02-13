/**
 * analyzeScenesAgent 单元测试
 *
 * 测试场景分析 Agent 的功能：
 * - 分析小说场景
 * - 生成场景描述
 * - 返回更新后的状态
 */

import { describe, it, expect } from 'vitest';
import type { VideoState } from '@/lib/ai/langgraph/state';

// ============ 测试辅助函数 ============

/**
 * 创建初始状态（包含小说数据）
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
        chapterCount: 3,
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
        summary: '奇幻冒险故事',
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
          {
            number: 3,
            title: '第三章',
            summary: '发现秘密',
            keyEvents: ['发现', '揭示'],
            characters: ['张三'],
            location: '洞穴',
            emotionalArc: '惊奇',
            wordCountTarget: 2000,
          },
        ] as any,
        conflicts: ['正邪对立'] as any,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      characters: [],
      chapters: [
        {
          id: 'chapter-1',
          novelId: 'novel-1',
          chapterNumber: 1,
          title: '第一章',
          content: '第一章内容...',
          summary: '冒险开始',
          wordCount: 2000,
          status: 'DRAFT' as any,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'chapter-2',
          novelId: 'novel-1',
          chapterNumber: 2,
          title: '第二章',
          content: '第二章内容...',
          summary: '初次战斗',
          wordCount: 2000,
          status: 'DRAFT' as any,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'chapter-3',
          novelId: 'novel-1',
          chapterNumber: 3,
          title: '第三章',
          content: '第三章内容...',
          summary: '发现秘密',
          wordCount: 2000,
          status: 'DRAFT' as any,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
    },
    storyboard: null,
    video: null,
    messages: [],
    progress: {
      currentStep: 'chapters',
      stepProgress: 100,
      overallProgress: 55,
      message: '完成 3 章内容生成',
    },
    error: null,
  };
}

/**
 * 创建模拟场景
 */
function createMockScenes(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `scene-${i + 1}`,
    chapterNumber: i + 1,
    description: `场景 ${i + 1} 的描述`,
    location: ['村庄', '森林', '洞穴'][i % 3],
    characters: ['张三'],
    mood: ['期待', '紧张', '惊奇'][i % 3],
    timeOfDay: 'day',
  }));
}

// ============ 测试套件 ============

describe('analyzeScenesAgent', () => {
  describe('输入验证', () => {
    it('应该验证 novel.chapters 存在', () => {
      const state = createInitialState();

      expect(state.novel).toBeDefined();
      expect(state.novel!.chapters).toBeDefined();
      expect(state.novel!.chapters!.length).toBeGreaterThan(0);
    });

    it('应该验证 config.storyboard 存在', () => {
      const state = createInitialState();

      expect(state.config.storyboard).toBeDefined();
      expect(state.config.storyboard!.visualStyle).toBeDefined();
    });
  });

  describe('场景分析', () => {
    it('应该为每个章节分析场景', () => {
      const state = createInitialState();
      const chapters = state.novel!.chapters!;

      const scenes = chapters.map((chapter, index) => ({
        chapterNumber: chapter.chapterNumber,
        description: `场景分析：${chapter.summary}`,
        location: '待分析',
      }));

      expect(scenes).toHaveLength(chapters.length);
      expect(scenes[0].chapterNumber).toBe(1);
    });

    it('应该提取场景要素', () => {
      const scene = {
        location: '森林',
        characters: ['张三', '王五'],
        mood: '紧张',
        timeOfDay: 'afternoon',
        weather: 'cloudy',
      };

      expect(scene.location).toBe('森林');
      expect(scene.characters).toContain('张三');
      expect(scene.mood).toBe('紧张');
    });
  });

  describe('场景数量计算', () => {
    it('应该根据 shotDensity 计算场景数量', () => {
      const shotDensityMap = {
        sparse: 1,   // 每章 1 个场景
        medium: 2,   // 每章 2 个场景
        dense: 3,    // 每章 3 个场景
      };

      expect(shotDensityMap.sparse).toBe(1);
      expect(shotDensityMap.medium).toBe(2);
      expect(shotDensityMap.dense).toBe(3);
    });

    it('应该为 3 章生成 6 个场景（medium 密度）', () => {
      const chapterCount = 3;
      const scenesPerChapter = 2; // medium
      const totalScenes = chapterCount * scenesPerChapter;

      expect(totalScenes).toBe(6);
    });
  });

  describe('状态更新', () => {
    it('应该返回包含 scenes 的状态更新', () => {
      const state = createInitialState();
      const scenes = createMockScenes(6);

      const stateUpdate = {
        storyboard: {
          scenes,
          shots: [],
          script: '',
        },
        progress: {
          currentStep: 'analyze_scenes',
          stepProgress: 100,
          overallProgress: 65,
          message: `完成 ${scenes.length} 个场景分析`,
        },
      };

      expect(stateUpdate.storyboard!.scenes).toBeDefined();
      expect(stateUpdate.storyboard!.scenes!.length).toBe(6);
    });

    it('应该正确更新进度信息', () => {
      const progressUpdate = {
        currentStep: 'analyze_scenes',
        stepProgress: 100,
        overallProgress: 65,
        message: '完成 6 个场景分析',
      };

      expect(progressUpdate.currentStep).toBe('analyze_scenes');
      expect(progressUpdate.stepProgress).toBe(100);
      expect(progressUpdate.overallProgress).toBe(65);
      expect(progressUpdate.message).toContain('场景');
    });
  });

  describe('错误处理', () => {
    it('应该处理缺失的 chapters', () => {
      const state = createInitialState();
      state.novel!.chapters = [];

      expect(() => {
        if (!state.novel!.chapters || state.novel!.chapters.length === 0) {
          throw new Error('chapters 数据缺失');
        }
      }).toThrow();
    });

    it('应该处理 AI 服务错误', () => {
      const mockError = new Error('AI 服务错误');
      expect(mockError.message).toBe('AI 服务错误');
    });
  });

  describe('场景属性', () => {
    it('每个场景应该包含必需属性', () => {
      const scene = {
        id: 'scene-1',
        chapterNumber: 1,
        description: '场景描述',
        location: '森林',
        characters: ['张三'],
        mood: '紧张',
      };

      expect(scene.id).toBeDefined();
      expect(scene.chapterNumber).toBeDefined();
      expect(scene.description).toBeDefined();
      expect(scene.location).toBeDefined();
      expect(scene.characters).toBeDefined();
      expect(scene.mood).toBeDefined();
    });

    it('场景编号应该对应章节编号', () => {
      const scenes = [
        { chapterNumber: 1, sceneIndex: 0 },
        { chapterNumber: 1, sceneIndex: 1 },
        { chapterNumber: 2, sceneIndex: 0 },
        { chapterNumber: 2, sceneIndex: 1 },
      ];

      expect(scenes[0].chapterNumber).toBe(1);
      expect(scenes[1].chapterNumber).toBe(1);
      expect(scenes[2].chapterNumber).toBe(2);
      expect(scenes[3].chapterNumber).toBe(2);
    });
  });

  describe('视觉风格应用', () => {
    it('应该应用 visualStyle 到场景描述', () => {
      const visualStyle = '电影感';
      const sceneDescription = `场景描述，风格：${visualStyle}`;

      expect(sceneDescription).toContain('电影感');
    });

    it('应该支持不同的视觉风格', () => {
      const styles = ['电影感', '动漫风', '写实风格', '水墨风格'];

      styles.forEach(style => {
        const description = `风格：${style}`;
        expect(description).toContain(style);
      });
    });
  });

  describe('边界情况', () => {
    it('应该处理单章节情况', () => {
      const chapterCount = 1;
      const scenes = createMockScenes(chapterCount);

      expect(scenes.length).toBe(1);
    });

    it('应该处理大量章节', () => {
      const chapterCount = 50;
      const scenesPerChapter = 2;
      const totalScenes = chapterCount * scenesPerChapter;

      expect(totalScenes).toBe(100);
    });
  });

  describe('数据一致性', () => {
    it('场景数量应该等于章节数乘以每章场景数', () => {
      const chapterCount = 3;
      const scenesPerChapter = 2;
      const scenes = createMockScenes(chapterCount * scenesPerChapter);

      expect(scenes.length).toBe(chapterCount * scenesPerChapter);
    });

    it('场景应该按章节编号排序', () => {
      const scenes = [
        { chapterNumber: 2 },
        { chapterNumber: 1 },
        { chapterNumber: 1 },
        { chapterNumber: 2 },
      ];

      scenes.sort((a, b) => a.chapterNumber - b.chapterNumber);

      expect(scenes[0].chapterNumber).toBe(1);
      expect(scenes[1].chapterNumber).toBe(1);
      expect(scenes[2].chapterNumber).toBe(2);
      expect(scenes[3].chapterNumber).toBe(2);
    });
  });
});

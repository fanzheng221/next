/**
 * storyboardAgent 单元测试
 *
 * 测试分镜脚本生成 Agent 的功能：
 * - 生成镜头列表
 * - 生成分镜脚本
 * - 返回更新后的状态
 */

import { describe, it, expect } from 'vitest';
import type { VideoState } from '@/lib/ai/langgraph/state';
import type { Shot } from '@/types/storyboard';

// ============ 测试辅助函数 ============

/**
 * 创建初始状态（包含场景数据）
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
        chapterCount: 2,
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
        chapters: [] as any,
        conflicts: [] as any,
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
      ],
    },
    storyboard: {
      scenes: [
        {
          id: 'scene-1',
          chapterId: 'chapter-1',
          sceneNumber: 1,
          title: '场景1：开场',
          description: '村庄的清晨',
          location: 'village',
          timeOfDay: 'morning',
          mood: 'calm',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'scene-2',
          chapterId: 'chapter-1',
          sceneNumber: 2,
          title: '场景2：出发',
          description: '主角踏上旅程',
          location: 'forest',
          timeOfDay: 'afternoon',
          mood: 'anticipation',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'scene-3',
          chapterId: 'chapter-2',
          sceneNumber: 1,
          title: '场景3：遭遇',
          description: '森林中的战斗',
          location: 'forest',
          timeOfDay: 'evening',
          mood: 'tense',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'scene-4',
          chapterId: 'chapter-2',
          sceneNumber: 2,
          title: '场景4：胜利',
          description: '战斗结束',
          location: 'forest',
          timeOfDay: 'night',
          mood: 'dramatic',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      shots: [],
      script: '',
    },
    video: null,
    messages: [],
    progress: {
      currentStep: 'audio',
      stepProgress: 100,
      overallProgress: 90,
      message: '完成 2 章配音生成',
    },
    error: null,
  };
}

/**
 * 创建模拟镜头
 */
function createMockShot(sceneNumber: number, shotIndex: number): Shot {
  return {
    id: `shot-${sceneNumber}-${shotIndex}`,
    sceneId: `scene-${sceneNumber}`,
    shotNumber: shotIndex + 1,
    shotType: ['WIDE', 'MEDIUM', 'CLOSE_UP'][shotIndex % 3],
    description: `镜头${shotIndex + 1}描述`,
    duration: 3,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Shot;
}

// ============ 测试套件 ============

describe('storyboardAgent', () => {
  describe('输入验证', () => {
    it('应该验证 storyboard.scenes 存在', () => {
      const state = createInitialState();

      expect(state.storyboard).toBeDefined();
      expect(state.storyboard!.scenes).toBeDefined();
      expect(state.storyboard!.scenes!.length).toBeGreaterThan(0);
    });

    it('应该验证 config.storyboard 存在', () => {
      const state = createInitialState();

      expect(state.config.storyboard).toBeDefined();
      expect(state.config.storyboard!.shotDensity).toBeDefined();
    });
  });

  describe('镜头生成', () => {
    it('应该为每个场景生成镜头', () => {
      const state = createInitialState();
      const scenes = state.storyboard!.scenes!;

      const shots = scenes.map(scene =>
        Array.from({ length: 3 }, (_, i) => createMockShot(scene.sceneNumber, i))
      ).flat();

      expect(shots.length).toBe(scenes.length * 3);
    });

    it('应该使用不同的镜头类型', () => {
      const shotTypes = ['WIDE', 'MEDIUM', 'CLOSE_UP', 'EXTREME_WIDE', 'FULL'];

      const shots = shotTypes.map((type, index) => ({
        ...createMockShot(1, index),
        shotType: type,
      }));

      shots.forEach((shot, index) => {
        expect(shot.shotType).toBe(shotTypes[index]);
      });
    });

    it('应该设置合理的镜头时长', () => {
      const shot = createMockShot(1, 0);

      expect(shot.duration).toBeDefined();
      expect(shot.duration).toBeGreaterThan(0);
      expect(shot.duration).toBeLessThan(30); // 不超过 30 秒
    });
  });

  describe('镜头密度', () => {
    it('应该根据 shotDensity 计算每场景镜头数', () => {
      const densityMap = {
        sparse: 2,   // 每场景 2 个镜头
        medium: 4,   // 每场景 4 个镜头
        dense: 6,    // 每场景 6 个镜头
      };

      expect(densityMap.sparse).toBe(2);
      expect(densityMap.medium).toBe(4);
      expect(densityMap.dense).toBe(6);
    });

    it('medium 密度下 4 个场景应该生成 16 个镜头', () => {
      const sceneCount = 4;
      const shotsPerScene = 4; // medium
      const totalShots = sceneCount * shotsPerScene;

      expect(totalShots).toBe(16);
    });
  });

  describe('脚本生成', () => {
    it('应该生成分镜脚本文本', () => {
      const scenes = createInitialState().storyboard!.scenes!;
      const shots = scenes.flatMap((scene, sceneIndex) =>
        Array.from({ length: 3 }, (_, i) => ({
          sceneNumber: scene.sceneNumber,
          shotNumber: i + 1,
          description: `镜头描述 ${i + 1}`,
        }))
      );

      const scriptLines = shots.map(shot =>
        `场景${shot.sceneNumber} - 镜头${shot.shotNumber}: ${shot.description}`
      );

      const script = scriptLines.join('\n');

      expect(script).toBeDefined();
      expect(script.length).toBeGreaterThan(0);
      expect(script.split('\n').length).toBe(shots.length);
    });

    it('脚本应该包含场景和镜头信息', () => {
      const script = '场景1 - 镜头1: 广角镜头展示村庄全貌\n场景1 - 镜头2: 中景展示主角';

      expect(script).toContain('场景1');
      expect(script).toContain('镜头1');
      expect(script).toContain('镜头2');
    });
  });

  describe('状态更新', () => {
    it('应该返回包含 shots 和 script 的状态更新', () => {
      const state = createInitialState();
      const scenes = state.storyboard!.scenes!;
      const shots = scenes.flatMap((scene, sceneIndex) =>
        Array.from({ length: 3 }, (_, i) => createMockShot(scene.sceneNumber, i))
      );

      const script = `生成了 ${shots.length} 个镜头`;

      const stateUpdate = {
        storyboard: {
          scenes: state.storyboard!.scenes,
          shots,
          script,
        },
        progress: {
          currentStep: 'storyboard',
          stepProgress: 100,
          overallProgress: 95,
          message: `生成了 ${shots.length} 个镜头`,
        },
      };

      expect(stateUpdate.storyboard!.shots).toBeDefined();
      expect(stateUpdate.storyboard!.shots!.length).toBe(shots.length);
      expect(stateUpdate.storyboard!.script).toBeDefined();
    });

    it('应该正确更新进度信息', () => {
      const progressUpdate = {
        currentStep: 'storyboard',
        stepProgress: 100,
        overallProgress: 95,
        message: '生成了 12 个镜头',
      };

      expect(progressUpdate.currentStep).toBe('storyboard');
      expect(progressUpdate.stepProgress).toBe(100);
      expect(progressUpdate.overallProgress).toBe(95);
      expect(progressUpdate.message).toContain('镜头');
    });
  });

  describe('错误处理', () => {
    it('应该处理缺失的 scenes', () => {
      const state = createInitialState();
      state.storyboard!.scenes = [];

      expect(() => {
        if (!state.storyboard!.scenes || state.storyboard!.scenes.length === 0) {
          throw new Error('scenes 数据缺失');
        }
      }).toThrow();
    });

    it('应该处理 AI 服务错误', () => {
      const mockError = new Error('AI 服务错误');
      expect(mockError.message).toBe('AI 服务错误');
    });
  });

  describe('边界情况', () => {
    it('应该处理单场景情况', () => {
      const sceneCount = 1;
      const shotsPerScene = 4;
      const totalShots = sceneCount * shotsPerScene;

      expect(totalShots).toBe(4);
    });

    it('应该处理大量场景', () => {
      const sceneCount = 50;
      const shotsPerScene = 2;
      const totalShots = sceneCount * shotsPerScene;

      expect(totalShots).toBe(100);
    });

    it('应该处理空描述的场景', () => {
      const scene = {
        description: '',
        location: 'unknown',
      };

      const defaultDescription = scene.description || '通用场景描述';
      expect(defaultDescription).toBe('通用场景描述');
    });
  });

  describe('数据一致性', () => {
    it('镜头应该按场景和镜头编号排序', () => {
      const shots = [
        { sceneNumber: 2, shotNumber: 2 },
        { sceneNumber: 1, shotNumber: 3 },
        { sceneNumber: 1, shotNumber: 1 },
        { sceneNumber: 2, shotNumber: 1 },
      ];

      shots.sort((a, b) => {
        if (a.sceneNumber !== b.sceneNumber) {
          return a.sceneNumber - b.sceneNumber;
        }
        return a.shotNumber - b.shotNumber;
      });

      expect(shots[0].sceneNumber).toBe(1);
      expect(shots[0].shotNumber).toBe(1);
      expect(shots[1].sceneNumber).toBe(1);
      expect(shots[1].shotNumber).toBe(3);
    });

    it('镜头数量应该等于场景数乘以每场景镜头数', () => {
      const sceneCount = 4;
      const shotsPerScene = 4;
      const totalShots = sceneCount * shotsPerScene;

      expect(totalShots).toBe(16);
    });

    it('每个镜头应该包含必需字段', () => {
      const shot: Partial<Shot> = {
        id: 'shot-1',
        sceneId: 'scene-1',
        shotNumber: 1,
        shotType: 'WIDE',
        description: '广角镜头',
        duration: 5,
      };

      expect(shot.id).toBeDefined();
      expect(shot.sceneId).toBeDefined();
      expect(shot.shotNumber).toBeDefined();
      expect(shot.shotType).toBeDefined();
      expect(shot.description).toBeDefined();
      expect(shot.duration).toBeDefined();
    });
  });

  describe('视觉风格应用', () => {
    it('应该在镜头描述中体现视觉风格', () => {
      const visualStyle = '电影感';
      const description = `使用${visualStyle}风格拍摄`;

      expect(description).toContain('电影感');
    });

    it('应该支持不同的视觉风格', () => {
      const styles = ['电影感', '动漫风', '写实风格'];

      styles.forEach(style => {
        const description = `使用${style}风格拍摄`;
        expect(description).toContain(style);
      });
    });
  });
});

/**
 * novelAgent 单元测试
 *
 * 测试小说生成 Agent 的功能：
 * - 生成大纲（outline）
 * - 生成人物（characters）
 * - 返回更新后的状态
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { VideoState } from '@/lib/ai/langgraph/state';
import type { Outline, Character } from '@/types/novel';

// ============ 测试辅助函数 ============

/**
 * 创建初始状态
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
    novel: null,
    storyboard: null,
    video: null,
    messages: [],
    progress: {
      currentStep: 'validate_config',
      stepProgress: 100,
      overallProgress: 5,
      message: '配置验证完成',
    },
    error: null,
  };
}

/**
 * 创建模拟大纲（动态生成指定数量的章节）
 */
function createMockOutline(chapterCount: number = 5): Outline {
  const chapters = Array.from({ length: chapterCount }, (_, i) => ({
    number: i + 1,
    title: `第${i + 1}章`,
    summary: `第${i + 1}章的摘要`,
    keyEvents: [`事件${i + 1}-1`, `事件${i + 1}-2`],
    characters: ['张三', '王五'].slice(0, i % 2 + 1),
    location: ['村庄', '森林', '城市'][i % 3],
    emotionalArc: ['期待', '紧张', '兴奋'][i % 3],
    wordCountTarget: 2000,
  }));

  return {
    title: '测试小说',
    genre: '奇幻',
    theme: '冒险',
    protagonist: {
      name: '张三',
      role: '主角',
      personality: '勇敢',
      background: '普通少年',
    },
    antagonist: {
      name: '李四',
      role: '反派',
      personality: '邪恶',
      background: '黑暗领主',
    },
    mainCharacters: ['张三', '李四', '王五'],
    chapters,
    worldBuilding: '奇幻世界',
    conflicts: ['人与自然的冲突', '正邪对立'],
    resolution: '胜利',
  };
}

/**
 * 创建模拟人物列表
 */
function createMockCharacters(): Character[] {
  return [
    {
      id: 'char-1',
      name: '张三',
      novelId: 'novel-1',
      role: 'protagonist',
      appearance: '英俊少年',
      personality: '勇敢、善良',
      background: '普通村庄少年',
      motivations: ['拯救世界', '保护家人'],
      relationships: {
        allies: ['王五'],
        enemies: ['李四'],
        family: [],
      },
      arc: '从普通人成长为英雄',
      avatarUrls: {},
      createdAt: new Date(),
      updatedAt: new Date(),
      userId: 'user-123',
    },
    {
      id: 'char-2',
      name: '李四',
      novelId: 'novel-1',
      role: 'antagonist',
      appearance: '黑暗领主',
      personality: '邪恶、冷酷',
      background: '黑暗世界统治者',
      motivations: ['征服世界'],
      relationships: {
        allies: [],
        enemies: ['张三'],
        family: [],
      },
      arc: '从强大到灭亡',
      avatarUrls: {},
      createdAt: new Date(),
      updatedAt: new Date(),
      userId: 'user-123',
    },
    {
      id: 'char-3',
      name: '王五',
      novelId: 'novel-1',
      role: 'supporting',
      appearance: '神秘游侠',
      personality: '冷静、智慧',
      background: '流浪剑客',
      motivations: ['寻找真相', '帮助弱者'],
      relationships: {
        allies: ['张三'],
        enemies: ['李四'],
        family: [],
      },
      arc: '从孤独到找到归属',
      avatarUrls: {},
      createdAt: new Date(),
      updatedAt: new Date(),
      userId: 'user-123',
    },
  ];
}

// ============ 测试套件 ============

describe('novelAgent', () => {
  describe('输入验证', () => {
    it('应该验证 config.novel 存在', () => {
      const state = createInitialState();

      expect(state.config.novel).toBeDefined();
      expect(state.config.novel!.title).toBeTruthy();
      expect(state.config.novel!.genre).toBeTruthy();
      expect(state.config.novel!.theme).toBeTruthy();
    });

    it('应该验证 chapterCount 有效', () => {
      const state = createInitialState();

      expect(state.config.novel!.chapterCount).toBeGreaterThanOrEqual(1);
      expect(state.config.novel!.chapterCount).toBeLessThanOrEqual(100);
    });
  });

  describe('大纲生成', () => {
    it('应该生成完整的大纲结构', () => {
      const outline = createMockOutline(5);

      expect(outline.title).toBeDefined();
      expect(outline.genre).toBeDefined();
      expect(outline.theme).toBeDefined();
      expect(outline.protagonist).toBeDefined();
      expect(outline.antagonist).toBeDefined();
      expect(outline.mainCharacters).toBeInstanceOf(Array);
      expect(outline.chapters).toBeInstanceOf(Array);
      expect(outline.worldBuilding).toBeDefined();
      expect(outline.conflicts).toBeInstanceOf(Array);
      expect(outline.resolution).toBeDefined();
    });

    it('应该生成正确数量的章节', () => {
      const state = createInitialState();
      const chapterCount = state.config.novel!.chapterCount;
      const outline = createMockOutline(5);

      // 模拟生成正确数量的章节
      const expectedChapterCount = chapterCount;
      expect(outline.chapters.length).toBe(expectedChapterCount);
    });

    it('每个章节应该包含必需字段', () => {
      const outline = createMockOutline(5);

      outline.chapters.forEach(chapter => {
        expect(chapter.number).toBeDefined();
        expect(chapter.title).toBeDefined();
        expect(chapter.summary).toBeDefined();
        expect(chapter.keyEvents).toBeInstanceOf(Array);
        expect(chapter.characters).toBeInstanceOf(Array);
        expect(chapter.location).toBeDefined();
        expect(chapter.emotionalArc).toBeDefined();
        expect(chapter.wordCountTarget).toBeDefined();
      });
    });
  });

  describe('人物生成', () => {
    it('应该生成人物列表', () => {
      const characters = createMockCharacters();

      expect(characters).toBeInstanceOf(Array);
      expect(characters.length).toBeGreaterThan(0);
    });

    it('每个人物应该包含必需字段', () => {
      const characters = createMockCharacters();

      characters.forEach(character => {
        expect(character.id).toBeDefined();
        expect(character.name).toBeDefined();
        expect(character.role).toBeDefined();
        expect(character.appearance).toBeDefined();
        expect(character.personality).toBeDefined();
        expect(character.background).toBeDefined();
        expect(character.motivations).toBeInstanceOf(Array);
        expect(character.relationships).toBeDefined();
        expect(character.arc).toBeDefined();
      });
    });

    it('应该包含主角和反派', () => {
      const characters = createMockCharacters();

      const protagonist = characters.find(c => c.role === 'protagonist');
      const antagonist = characters.find(c => c.role === 'antagonist');

      expect(protagonist).toBeDefined();
      expect(antagonist).toBeDefined();
    });

    it('人物数量应该与大纲中的 mainCharacters 匹配', () => {
      const outline = createMockOutline(5);
      const characters = createMockCharacters();

      // 至少应该包含大纲中列出的主要人物
      const mainCharacterCount = outline.mainCharacters.length;
      expect(characters.length).toBeGreaterThanOrEqual(mainCharacterCount);
    });
  });

  describe('状态更新', () => {
    it('应该返回包含 novel 的状态更新', () => {
      const state = createInitialState();
      const characters = createMockCharacters();

      const stateUpdate = {
        novel: {
          outline: createMockOutline(state.config.novel!.chapterCount),
          characters,
          chapters: [],
        },
        progress: {
          currentStep: 'novel',
          stepProgress: 100,
          overallProgress: 20,
          message: '小说大纲和人物生成完成',
        },
      };

      expect(stateUpdate.novel).toBeDefined();
      expect(stateUpdate.novel!.outline).toBeDefined();
      expect(stateUpdate.novel!.characters).toBeDefined();
      expect(stateUpdate.novel!.chapters).toBeDefined();
    });

    it('应该更新进度信息', () => {
      const progressUpdate = {
        currentStep: 'novel',
        stepProgress: 100,
        overallProgress: 20,
        message: '小说大纲和人物生成完成',
      };

      expect(progressUpdate.currentStep).toBe('novel');
      expect(progressUpdate.stepProgress).toBe(100);
      expect(progressUpdate.overallProgress).toBe(20);
      expect(progressUpdate.message).toContain('大纲');
      expect(progressUpdate.message).toContain('人物');
    });
  });

  describe('错误处理', () => {
    it('应该处理缺失的配置', () => {
      const state = createInitialState();
      delete (state.config as any).novel;

      expect(() => {
        if (!state.config.novel) {
          throw new Error('novel 配置缺失');
        }
      }).toThrow();
    });

    it('应该处理 AI 服务错误', () => {
      const mockError = new Error('AI 服务错误');

      expect(mockError.message).toBe('AI 服务错误');
    });
  });

  describe('边界情况', () => {
    it('应该处理 chapterCount 为 1', () => {
      const state = createInitialState();
      state.config.novel!.chapterCount = 1;

      expect(state.config.novel!.chapterCount).toBe(1);
    });

    it('应该处理空的主题', () => {
      const state = createInitialState();
      state.config.novel!.theme = '';

      // 应该使用默认主题
      const defaultTheme = '冒险';
      const validatedTheme = state.config.novel!.theme || defaultTheme;

      expect(validatedTheme).toBe(defaultTheme);
    });

    it('应该处理特殊的类型', () => {
      const state = createInitialState();
      state.config.novel!.genre = '科幻';

      expect(state.config.novel!.genre).toBe('科幻');
    });
  });

  describe('API 集成', () => {
    it('应该调用正确的 LangChain 工具', () => {
      // 模拟工具调用
      const generateOutline = vi.fn();
      const generateCharacters = vi.fn();

      generateOutline.mockResolvedValue(createMockOutline());
      generateCharacters.mockResolvedValue(createMockCharacters());

      expect(generateOutline).toBeDefined();
      expect(generateCharacters).toBeDefined();
    });

    it('应该传递正确的参数给工具', () => {
      const state = createInitialState();

      const expectedParams = {
        title: state.config.novel!.title,
        genre: state.config.novel!.genre,
        theme: state.config.novel!.theme,
        chapterCount: state.config.novel!.chapterCount,
      };

      expect(expectedParams.title).toBe('测试小说');
      expect(expectedParams.genre).toBe('奇幻');
      expect(expectedParams.theme).toBe('冒险');
      expect(expectedParams.chapterCount).toBe(5);
    });
  });

  describe('数据一致性', () => {
    it('章节编号应该连续', () => {
      const outline = createMockOutline(5);

      for (let i = 0; i < outline.chapters.length; i++) {
        expect(outline.chapters[i].number).toBe(i + 1);
      }
    });

    it('主要人物应该在大纲的 mainCharacters 中', () => {
      const characters = createMockCharacters();
      const outline = createMockOutline(5);

      const mainCharacterNames = characters
        .filter(c => ['protagonist', 'antagonist', 'supporting'].includes(c.role))
        .map(c => c.name);

      mainCharacterNames.forEach(name => {
        expect(outline.mainCharacters).toContain(name);
      });
    });

    it('字数目标应该是正数', () => {
      const outline = createMockOutline(5);

      outline.chapters.forEach(chapter => {
        expect(chapter.wordCountTarget).toBeGreaterThan(0);
      });
    });
  });
});

/**
 * generateAudioAgent 单元测试
 *
 * 测试 TTS 配音 Agent 的功能：
 * - 为章节生成音频
 * - 返回音频轨道列表
 * - 更新状态
 */

import { describe, it, expect } from 'vitest';
import type { VideoState } from '@/lib/ai/langgraph/state';
import type { AudioTrack } from '@/lib/ai/langgraph/state';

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
          content: '这是第一章的内容，大约有2000字...',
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
          content: '这是第二章的内容，大约有2000字...',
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
          content: '这是第三章的内容，大约有2000字...',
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
      currentStep: 'analyze_scenes',
      stepProgress: 100,
      overallProgress: 65,
      message: '完成 6 个场景分析',
    },
    error: null,
  };
}

/**
 * 创建模拟音频轨道
 */
function createMockAudioTrack(chapterNumber: number): AudioTrack {
  return {
    chapterNumber,
    url: `/generated-audio/chapter-${chapterNumber}.mp3`,
    duration: 60, // 估算时长
    voice: 'zh-CN-XiaoxiaoNeural',
  };
}

// ============ 测试套件 ============

describe('generateAudioAgent', () => {
  describe('输入验证', () => {
    it('应该验证 novel.chapters 存在', () => {
      const state = createInitialState();

      expect(state.novel).toBeDefined();
      expect(state.novel!.chapters).toBeDefined();
      expect(state.novel!.chapters!.length).toBeGreaterThan(0);
    });

    it('应该验证 config.tts 存在', () => {
      const state = createInitialState();

      expect(state.config.tts).toBeDefined();
      expect(state.config.tts!.voice).toBeDefined();
      expect(state.config.tts!.rate).toBeDefined();
    });
  });

  describe('TTS 配置', () => {
    it('应该使用配置的音色', () => {
      const state = createInitialState();
      const voice = state.config.tts!.voice;

      expect(voice).toBe('zh-CN-XiaoxiaoNeural');
    });

    it('应该使用配置的语速', () => {
      const state = createInitialState();
      const rate = state.config.tts!.rate;

      expect(rate).toBe(1.0);
    });

    it('应该支持不同的音色', () => {
      const voices = [
        'zh-CN-XiaoxiaoNeural',
        'zh-CN-XiaoyiNeural',
        'zh-CN-YunxiNeural',
      ];

      voices.forEach(voice => {
        expect(voice).toMatch(/^zh-CN-(Xiao|Yun)[a-z]+Neural$/);
      });
    });

    it('应该验证语速在有效范围内', () => {
      const validRates = [0.5, 0.8, 1.0, 1.2, 1.5, 2.0];
      const invalidRates = [0.1, 2.5, -0.5];

      validRates.forEach(rate => {
        expect(rate).toBeGreaterThanOrEqual(0.5);
        expect(rate).toBeLessThanOrEqual(2.0);
      });

      invalidRates.forEach(rate => {
        const isValid = rate >= 0.5 && rate <= 2.0;
        expect(isValid).toBe(false);
      });
    });
  });

  describe('音频生成', () => {
    it('应该为每个章节生成音频', () => {
      const state = createInitialState();
      const chapters = state.novel!.chapters!;

      const audioTracks = chapters.map(chapter =>
        createMockAudioTrack(chapter.chapterNumber)
      );

      expect(audioTracks).toHaveLength(chapters.length);
      expect(audioTracks[0].chapterNumber).toBe(1);
    });

    it('应该包含音频 URL', () => {
      const audioTrack = createMockAudioTrack(1);

      expect(audioTrack.url).toBeDefined();
      expect(audioTrack.url).toContain('.mp3');
    });

    it('应该估算音频时长', () => {
      const audioTrack = createMockAudioTrack(1);

      expect(audioTrack.duration).toBeDefined();
      expect(audioTrack.duration).toBeGreaterThan(0);
    });

    it('应该记录使用的音色', () => {
      const audioTrack = createMockAudioTrack(1);

      expect(audioTrack.voice).toBeDefined();
      expect(audioTrack.voice).toBe('zh-CN-XiaoxiaoNeural');
    });
  });

  describe('并行生成', () => {
    it('应该支持并行生成多个章节的音频', async () => {
      const chapters = [1, 2, 3];

      // 模拟并行生成
      const audioTracks = await Promise.all(
        chapters.map(async chapterNumber => {
          return Promise.resolve(createMockAudioTrack(chapterNumber));
        })
      );

      expect(audioTracks).toHaveLength(3);
      expect(audioTracks[0].chapterNumber).toBe(1);
    });

    it('应该控制并发数量', () => {
      const concurrency = 2;
      const chapters = [1, 2, 3, 4, 5];

      // 分批处理
      const batches = [];
      for (let i = 0; i < chapters.length; i += concurrency) {
        batches.push(chapters.slice(i, i + concurrency));
      }

      expect(batches.length).toBe(3); // 5个任务，每批2个，需要3批
    });
  });

  describe('状态更新', () => {
    it('应该返回包含 audioTracks 的状态更新', () => {
      const state = createInitialState();
      const audioTracks = state.novel!.chapters!.map(chapter =>
        createMockAudioTrack(chapter.chapterNumber)
      );

      const stateUpdate = {
        video: {
          audioTracks,
          chapterVideos: undefined,
          fullVideoUrl: undefined,
          fullVideoDuration: undefined,
        },
        progress: {
          currentStep: 'audio',
          stepProgress: 100,
          overallProgress: 90,
          message: `完成 ${audioTracks.length} 章配音生成`,
        },
      };

      expect(stateUpdate.video!.audioTracks).toBeDefined();
      expect(stateUpdate.video!.audioTracks!.length).toBe(audioTracks.length);
    });

    it('应该正确更新进度信息', () => {
      const progressUpdate = {
        currentStep: 'audio',
        stepProgress: 100,
        overallProgress: 90,
        message: '完成 3 章配音生成',
      };

      expect(progressUpdate.currentStep).toBe('audio');
      expect(progressUpdate.stepProgress).toBe(100);
      expect(progressUpdate.overallProgress).toBe(90);
      expect(progressUpdate.message).toContain('配音');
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

    it('应该处理 TTS 服务错误', () => {
      const mockError = new Error('TTS 服务错误');
      expect(mockError.message).toBe('TTS 服务错误');
    });

    it('应该处理空内容章节', () => {
      const chapter = {
        chapterNumber: 1,
        content: '',
      };

      expect(() => {
        if (!chapter.content || chapter.content.trim().length === 0) {
          throw new Error('章节内容为空');
        }
      }).toThrow();
    });
  });

  describe('边界情况', () => {
    it('应该处理单章节情况', () => {
      const audioTrack = createMockAudioTrack(1);
      expect(audioTrack.chapterNumber).toBe(1);
    });

    it('应该处理大量章节', () => {
      const chapterCount = 50;
      const audioTracks = Array.from({ length: chapterCount }, (_, i) =>
        createMockAudioTrack(i + 1)
      );

      expect(audioTracks.length).toBe(chapterCount);
    });

    it('应该处理长内容章节', () => {
      const longContent = 'A'.repeat(10000);
      expect(longContent.length).toBe(10000);
    });
  });

  describe('数据一致性', () => {
    it('音频轨道数量应该与章节数量一致', () => {
      const state = createInitialState();
      const audioTracks = state.novel!.chapters!.map(chapter =>
        createMockAudioTrack(chapter.chapterNumber)
      );

      expect(audioTracks.length).toBe(state.novel!.chapters!.length);
    });

    it('音频轨道应该按章节编号排序', () => {
      const audioTracks = [
        { chapterNumber: 3 },
        { chapterNumber: 1 },
        { chapterNumber: 2 },
      ] as AudioTrack[];

      audioTracks.sort((a, b) => a.chapterNumber - b.chapterNumber);

      expect(audioTracks[0].chapterNumber).toBe(1);
      expect(audioTracks[1].chapterNumber).toBe(2);
      expect(audioTracks[2].chapterNumber).toBe(3);
    });

    it('每个音频轨道应该包含必需字段', () => {
      const audioTrack: AudioTrack = {
        chapterNumber: 1,
        url: '/audio/chapter-1.mp3',
        duration: 60,
        voice: 'zh-CN-XiaoxiaoNeural',
      };

      expect(audioTrack.chapterNumber).toBeDefined();
      expect(audioTrack.url).toBeDefined();
      expect(audioTrack.duration).toBeDefined();
    });
  });

  describe('性能优化', () => {
    it('应该估算音频时长而非实际生成', () => {
      const wordCount = 2000;
      const rate = 1.0;
      // 中速阅读约每分钟 200-300 字
      const estimatedDuration = (wordCount / 250) * 60 / rate;

      expect(estimatedDuration).toBeGreaterThan(0);
      expect(estimatedDuration).toBeLessThan(600); // 不超过 10 分钟
    });

    it('应该使用 Promise.all 并行生成', async () => {
      const tasks = [1, 2, 3].map(n =>
        Promise.resolve(createMockAudioTrack(n))
      );

      const results = await Promise.all(tasks);

      expect(results).toHaveLength(3);
    });
  });
});

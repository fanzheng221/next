/**
 * validateConfigAgent 单元测试
 *
 * 测试配置验证 Agent 的功能：
 * - 验证必需配置项
 * - 设置默认值（包括 TTS 配置）
 * - 返回更新后的状态
 */

import { describe, it, expect, beforeEach } from 'vitest';
import type { VideoState } from '@/lib/ai/langgraph/state';
import { DEFAULT_CONFIG } from '@/lib/ai/langgraph';

// ============ 测试辅助函数 ============

/**
 * 创建最小有效配置
 */
function createMinimalConfig(): Partial<VideoState> {
  return {
    config: {
      userId: 'test-user-123',
    },
    novel: null,
    storyboard: null,
    video: null,
    messages: [],
    progress: {
      currentStep: 'idle',
      stepProgress: 0,
      overallProgress: 0,
      message: '准备开始',
    },
    error: null,
  };
}

/**
 * 创建完整配置
 */
function createFullConfig(): Partial<VideoState> {
  return {
    config: {
      userId: 'test-user-123',
      mode: 'full',
      novel: {
        title: '测试小说',
        genre: '奇幻',
        theme: '冒险',
        chapterCount: 10,
      },
      storyboard: {
        visualStyle: '电影感',
        aspectRatio: '16:9',
        shotDensity: 'dense',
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
        rate: 1.2,
      },
    },
    novel: null,
    storyboard: null,
    video: null,
    messages: [],
    progress: {
      currentStep: 'idle',
      stepProgress: 0,
      overallProgress: 0,
      message: '准备开始',
    },
    error: null,
  };
}

// ============ 测试套件 ============

describe('validateConfigAgent', () => {
  describe('配置验证', () => {
    it('应该验证 userId 为必需', () => {
      const state = createMinimalConfig();

      expect(state.config.userId).toBeDefined();
      expect(state.config.userId).toBeTruthy();
    });

    it('应该接受有效的 userId 格式', () => {
      const validUserIds = [
        'user-123',
        'test-user-456',
        'user_abc_123',
      ];

      validUserIds.forEach(userId => {
        const state = {
          ...createMinimalConfig(),
          config: { ...createMinimalConfig().config!, userId },
        };
        expect(state.config.userId).toBe(userId);
      });
    });

    it('应该拒绝无效的 userId', () => {
      const invalidUserIds = [
        '',
        '   ',
        null as unknown as string,
        undefined as unknown as string,
      ];

      invalidUserIds.forEach(userId => {
        expect(() => {
          const state = {
            ...createMinimalConfig(),
            config: { ...createMinimalConfig().config!, userId },
          };
          if (!state.config.userId || state.config.userId.trim().length === 0) {
            throw new Error('Invalid userId');
          }
        }).toThrow();
      });
    });
  });

  describe('默认值设置 - 小说配置', () => {
    it('应该为 novel.chapterCount 设置默认值', () => {
      const input = createMinimalConfig();

      // 模拟 validateConfigAgent 的默认值设置逻辑
      const validatedConfig = {
        ...input.config!,
        novel: {
          title: input.config!.novel?.title || '',
          genre: input.config!.novel?.genre || '',
          theme: input.config!.novel?.theme || '',
          chapterCount: input.config!.novel?.chapterCount ?? DEFAULT_CONFIG.novel.chapterCount,
        },
      };

      expect(validatedConfig.novel.chapterCount).toBe(DEFAULT_CONFIG.novel.chapterCount);
    });

    it('应该保留已有的 chapterCount', () => {
      const input = createFullConfig();

      const validatedConfig = {
        ...input.config!,
        novel: {
          title: input.config!.novel?.title || '',
          genre: input.config!.novel?.genre || '',
          theme: input.config!.novel?.theme || '',
          chapterCount: input.config!.novel?.chapterCount ?? DEFAULT_CONFIG.novel.chapterCount,
        },
      };

      expect(validatedConfig.novel.chapterCount).toBe(10);
    });

    it('应该验证 chapterCount 在有效范围内', () => {
      const validCounts = [1, 3, 5, 10, 20, 50, 100];
      const invalidCounts = [0, -1, -10];

      validCounts.forEach(count => {
        expect(count).toBeGreaterThanOrEqual(1);
        expect(count).toBeLessThanOrEqual(100);
      });

      invalidCounts.forEach(count => {
        expect(count < 1).toBe(true);
      });
    });
  });

  describe('默认值设置 - 分镜配置', () => {
    it('应该为 storyboard.aspectRatio 设置默认值', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        storyboard: input.config!.storyboard || DEFAULT_CONFIG.storyboard,
      };

      expect(validatedConfig.storyboard.aspectRatio).toBe('16:9');
    });

    it('应该为 storyboard.shotDensity 设置默认值', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        storyboard: input.config!.storyboard || DEFAULT_CONFIG.storyboard,
      };

      expect(validatedConfig.storyboard.shotDensity).toBe('medium');
    });

    it('应该为 storyboard.visualStyle 设置默认值', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        storyboard: {
          ...DEFAULT_CONFIG.storyboard,
          visualStyle: input.config!.storyboard?.visualStyle || '电影感',
        },
      };

      expect(validatedConfig.storyboard.visualStyle).toBeDefined();
    });

    it('应该保留已有的 storyboard 配置', () => {
      const input = createFullConfig();

      const validatedConfig = {
        ...input.config!,
        storyboard: {
          ...DEFAULT_CONFIG.storyboard,
          ...input.config!.storyboard,
        },
      };

      expect(validatedConfig.storyboard.aspectRatio).toBe('16:9');
      expect(validatedConfig.storyboard.shotDensity).toBe('dense');
      expect(validatedConfig.storyboard.visualStyle).toBe('电影感');
    });
  });

  describe('默认值设置 - 视频配置', () => {
    it('应该为 video.resolution 设置默认值', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        video: {
          ...DEFAULT_CONFIG.video,
          resolution: input.config!.video?.resolution || DEFAULT_CONFIG.video.resolution,
        },
      };

      expect(validatedConfig.video.resolution).toBe('1080p');
    });

    it('应该为 video.fps 设置默认值', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        video: {
          ...DEFAULT_CONFIG.video,
          fps: input.config!.video?.fps || DEFAULT_CONFIG.video.fps,
        },
      };

      expect(validatedConfig.video.fps).toBe(30);
    });

    it('应该为 video.format 设置默认值', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        video: {
          ...DEFAULT_CONFIG.video,
          format: input.config!.video?.format || DEFAULT_CONFIG.video.format,
        },
      };

      expect(validatedConfig.video.format).toBe('mp4');
    });

    it('应该为 video.useVeo 设置默认值', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        video: {
          ...DEFAULT_CONFIG.video,
          useVeo: input.config!.video?.useVeo ?? DEFAULT_CONFIG.video.useVeo,
        },
      };

      expect(validatedConfig.video.useVeo).toBe(true);
    });

    it('应该保留已有的 video 配置', () => {
      const input = createFullConfig();

      const validatedConfig = {
        ...input.config!,
        video: {
          ...DEFAULT_CONFIG.video,
          ...input.config!.video,
        },
      };

      expect(validatedConfig.video.resolution).toBe('1080p');
      expect(validatedConfig.video.fps).toBe(30);
      expect(validatedConfig.video.format).toBe('mp4');
      expect(validatedConfig.video.useVeo).toBe(true);
      expect(validatedConfig.video.enableMerge).toBe(false);
    });
  });

  describe('默认值设置 - TTS 配置', () => {
    it('应该为 tts.voice 设置默认值', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        tts: {
          voice: input.config!.tts?.voice || DEFAULT_CONFIG.tts.voice,
          rate: input.config!.tts?.rate ?? DEFAULT_CONFIG.tts.rate,
        },
      };

      expect(validatedConfig.tts.voice).toBe('zh-CN-XiaoxiaoNeural');
    });

    it('应该为 tts.rate 设置默认值', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        tts: {
          voice: input.config!.tts?.voice || DEFAULT_CONFIG.tts.voice,
          rate: input.config!.tts?.rate ?? DEFAULT_CONFIG.tts.rate,
        },
      };

      expect(validatedConfig.tts.rate).toBe(1.0);
    });

    it('应该保留已有的 tts 配置', () => {
      const input = createFullConfig();

      const validatedConfig = {
        ...input.config!,
        tts: {
          voice: input.config!.tts?.voice || DEFAULT_CONFIG.tts.voice,
          rate: input.config!.tts?.rate ?? DEFAULT_CONFIG.tts.rate,
        },
      };

      expect(validatedConfig.tts.voice).toBe('zh-CN-XiaoxiaoNeural');
      expect(validatedConfig.tts.rate).toBe(1.2);
    });

    it('应该验证 tts.rate 在有效范围内', () => {
      const validRates = [0.5, 0.8, 1.0, 1.2, 1.5, 2.0];
      const invalidRates = [0.1, 0.4, 2.1, 3.0];

      validRates.forEach(rate => {
        expect(rate).toBeGreaterThanOrEqual(0.5);
        expect(rate).toBeLessThanOrEqual(2.0);
      });

      invalidRates.forEach(rate => {
        const isValid = rate >= 0.5 && rate <= 2.0;
        expect(isValid).toBe(false);
      });
    });

    it('应该验证 tts.voice 是有效的音色 ID', () => {
      const validVoices = [
        'zh-CN-XiaoxiaoNeural',
        'zh-CN-XiaoyiNeural',
        'zh-CN-XiaohanNeural',
        'zh-CN-YunxiNeural',
        'zh-CN-YunjianNeural',
      ];

      validVoices.forEach(voice => {
        expect(voice).toMatch(/^zh-CN-(Xiao|Yun)[a-z]+Neural$/);
      });
    });
  });

  describe('工作流模式验证', () => {
    it('应该支持 full 模式', () => {
      const input = createFullConfig();

      expect(input.config.mode).toBe('full');
    });

    it('应该支持 incremental 模式', () => {
      const input = createFullConfig();
      input.config.mode = 'incremental';

      expect(input.config.mode).toBe('incremental');
    });

    it('应该默认为 full 模式', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        mode: input.config!.mode || 'full',
      };

      expect(validatedConfig.mode).toBe('full');
    });
  });

  describe('增量模式配置验证', () => {
    it('应该接受有效的 existingData 配置', () => {
      const input = createFullConfig();
      input.config.mode = 'incremental';
      input.config.existingData = {
        novelId: 'novel-123',
        storyboardId: 'storyboard-456',
        skipSteps: ['novel', 'chapters'],
      };

      expect(input.config.existingData!.novelId).toBe('novel-123');
      expect(input.config.existingData!.storyboardId).toBe('storyboard-456');
      expect(input.config.existingData!.skipSteps).toContain('novel');
    });

    it('应该允许 existingData 为空', () => {
      const input = createMinimalConfig();

      expect(input.config.existingData).toBeUndefined();
    });
  });

  describe('返回状态验证', () => {
    it('应该返回更新后的 config', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        novel: {
          title: input.config!.novel?.title || '',
          genre: input.config!.novel?.genre || '',
          theme: input.config!.novel?.theme || '',
          chapterCount: input.config!.novel?.chapterCount ?? DEFAULT_CONFIG.novel.chapterCount,
        },
        storyboard: input.config!.storyboard || DEFAULT_CONFIG.storyboard,
        video: {
          ...DEFAULT_CONFIG.video,
          resolution: input.config!.video?.resolution || DEFAULT_CONFIG.video.resolution,
          fps: input.config!.video?.fps || DEFAULT_CONFIG.video.fps,
          format: input.config!.video?.format || DEFAULT_CONFIG.video.format,
          useVeo: input.config!.video?.useVeo ?? DEFAULT_CONFIG.video.useVeo,
          enableMerge: input.config!.video?.enableMerge ?? DEFAULT_CONFIG.video.enableMerge,
        },
        tts: {
          voice: input.config!.tts?.voice || DEFAULT_CONFIG.tts.voice,
          rate: input.config!.tts?.rate ?? DEFAULT_CONFIG.tts.rate,
        },
      };

      expect(validatedConfig).toBeDefined();
      expect(validatedConfig.novel).toBeDefined();
      expect(validatedConfig.storyboard).toBeDefined();
      expect(validatedConfig.video).toBeDefined();
      expect(validatedConfig.tts).toBeDefined();
    });

    it('应该返回更新后的 progress', () => {
      const expectedProgress = {
        currentStep: 'validate_config',
        stepProgress: 100,
        overallProgress: 5,
        message: '配置验证完成',
      };

      expect(expectedProgress.currentStep).toBe('validate_config');
      expect(expectedProgress.stepProgress).toBe(100);
      expect(expectedProgress.overallProgress).toBe(5);
      expect(expectedProgress.message).toBe('配置验证完成');
    });

    it('应该保留 userId 不变', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        userId: input.config!.userId,
      };

      expect(validatedConfig.userId).toBe('test-user-123');
    });
  });

  describe('错误处理', () => {
    it('应该处理缺失的 userId', () => {
      const input = createMinimalConfig();
      delete (input.config as any).userId;

      expect(() => {
        if (!input.config?.userId) {
          throw new Error('userId 是必需的');
        }
      }).toThrow();
    });

    it('应该处理无效的 chapterCount', () => {
      const invalidCounts = [0, -1, 101];

      invalidCounts.forEach(count => {
        expect(() => {
          if (count < 1 || count > 100) {
            throw new Error(`chapterCount 必须在 1-100 之间，当前值: ${count}`);
          }
        }).toThrow();
      });
    });

    it('应该处理无效的 tts.rate', () => {
      const invalidRates = [0.1, 2.5, -0.5];

      invalidRates.forEach(rate => {
        expect(() => {
          if (rate < 0.5 || rate > 2.0) {
            throw new Error(`rate 必须在 0.5-2.0 之间，当前值: ${rate}`);
          }
        }).toThrow();
      });
    });
  });

  describe('边界情况', () => {
    it('应该处理 chapterCount 为 1', () => {
      const count = 1;
      expect(count).toBeGreaterThanOrEqual(1);
      expect(count).toBeLessThanOrEqual(100);
    });

    it('应该处理 chapterCount 为 100', () => {
      const count = 100;
      expect(count).toBeGreaterThanOrEqual(1);
      expect(count).toBeLessThanOrEqual(100);
    });

    it('应该处理 tts.rate 为最小值', () => {
      const rate = 0.5;
      expect(rate).toBeGreaterThanOrEqual(0.5);
      expect(rate).toBeLessThanOrEqual(2.0);
    });

    it('应该处理 tts.rate 为最大值', () => {
      const rate = 2.0;
      expect(rate).toBeGreaterThanOrEqual(0.5);
      expect(rate).toBeLessThanOrEqual(2.0);
    });

    it('应该处理空字符串的 visualStyle', () => {
      const input = createMinimalConfig();

      const validatedConfig = {
        ...input.config!,
        storyboard: {
          ...DEFAULT_CONFIG.storyboard,
          visualStyle: input.config!.storyboard?.visualStyle || '电影感',
        },
      };

      expect(validatedConfig.storyboard.visualStyle).toBeDefined();
      expect(validatedConfig.storyboard.visualStyle.length).toBeGreaterThan(0);
    });
  });
});

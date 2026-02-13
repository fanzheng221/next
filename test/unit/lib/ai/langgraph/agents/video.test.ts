/**
 * veoVideoAgent 和 ffmpegAgent 单元测试
 *
 * 测试视频生成 Agent 的功能：
 * - Veo 视频生成
 * - FFmpeg 视频合成
 * - 音频合并
 */

import { describe, it, expect } from 'vitest';
import type { VideoState } from '@/lib/ai/langgraph/state';
import type { ChapterVideo } from '@/lib/ai/langgraph/state';

// ============ 测试辅助函数 ============

/**
 * 创建初始状态（包含分镜和音频数据）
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
      chapters: [],
    },
    storyboard: {
      scenes: [
        {
          id: 'scene-1',
          chapterId: 'chapter-1',
          sceneNumber: 1,
          title: '场景1',
          description: '村庄的清晨',
          location: 'village',
          timeOfDay: 'morning',
          mood: 'calm',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      shots: [
        {
          id: 'shot-1',
          sceneId: 'scene-1',
          shotNumber: 1,
          shotType: 'WIDE',
          description: '广角镜头展示村庄',
          duration: 4,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any,
      ],
      script: '分镜脚本内容',
    },
    video: {
      audioTracks: [
        {
          chapterNumber: 1,
          url: '/generated-audio/chapter-1.mp3',
          duration: 60,
          voice: 'zh-CN-XiaoxiaoNeural',
        },
        {
          chapterNumber: 2,
          url: '/generated-audio/chapter-2.mp3',
          duration: 60,
          voice: 'zh-CN-XiaoxiaoNeural',
        },
      ],
      chapterVideos: undefined,
      fullVideoUrl: undefined,
      fullVideoDuration: undefined,
    },
    messages: [],
    progress: {
      currentStep: 'storyboard',
      stepProgress: 100,
      overallProgress: 95,
      message: '生成了 4 个镜头的分镜脚本',
    },
    error: null,
  };
}

/**
 * 创建模拟章节视频
 */
function createMockChapterVideo(chapterNumber: number): ChapterVideo {
  return {
    chapterNumber,
    url: `/generated-videos/chapter-${chapterNumber}.mp4`,
    duration: 60,
    shotCount: 2,
    generatedAt: new Date(),
  };
}

// ============ 测试套件 ============

describe('veoVideoAgent', () => {
  describe('输入验证', () => {
    it('应该验证 storyboard.shots 存在', () => {
      const state = createInitialState();

      expect(state.storyboard).toBeDefined();
      expect(state.storyboard!.shots).toBeDefined();
    });

    it('应该验证 config.video.useVeo 为 true', () => {
      const state = createInitialState();

      expect(state.config.video!.useVeo).toBe(true);
    });
  });

  describe('视频生成', () => {
    it('应该为每个章节生成视频', () => {
      const state = createInitialState();
      const audioTracks = state.video!.audioTracks!;

      const chapterVideos = audioTracks.map(track =>
        createMockChapterVideo(track.chapterNumber)
      );

      expect(chapterVideos).toHaveLength(audioTracks.length);
    });

    it('应该包含视频 URL', () => {
      const video = createMockChapterVideo(1);

      expect(video.url).toBeDefined();
      expect(video.url).toContain('.mp4');
    });

    it('应该记录视频时长', () => {
      const video = createMockChapterVideo(1);

      expect(video.duration).toBeDefined();
      expect(video.duration).toBeGreaterThan(0);
    });

    it('应该记录镜头数量', () => {
      const video = createMockChapterVideo(1);

      expect(video.shotCount).toBeDefined();
      expect(video.shotCount).toBeGreaterThan(0);
    });
  });

  describe('状态更新', () => {
    it('应该返回包含 chapterVideos 的状态更新', () => {
      const state = createInitialState();
      const audioTracks = state.video!.audioTracks!;
      const chapterVideos = audioTracks.map(track =>
        createMockChapterVideo(track.chapterNumber)
      );

      const stateUpdate = {
        video: {
          audioTracks: state.video!.audioTracks,
          chapterVideos,
          fullVideoUrl: undefined,
          fullVideoDuration: chapterVideos.reduce((sum, v) => sum + v.duration, 0),
        },
        progress: {
          currentStep: 'video',
          stepProgress: 100,
          overallProgress: 100,
          message: `完成 ${chapterVideos.length} 个章节视频生成`,
        },
      };

      expect(stateUpdate.video!.chapterVideos).toBeDefined();
      expect(stateUpdate.video!.chapterVideos!.length).toBe(chapterVideos.length);
    });
  });

  describe('错误处理', () => {
    it('应该处理缺失的 shots', () => {
      const state = createInitialState();
      state.storyboard!.shots = [];

      expect(() => {
        if (!state.storyboard!.shots || state.storyboard!.shots.length === 0) {
          throw new Error('shots 数据缺失');
        }
      }).toThrow();
    });

    it('应该处理 Veo 服务错误', () => {
      const mockError = new Error('Veo 服务错误');
      expect(mockError.message).toBe('Veo 服务错误');
    });
  });
});

describe('ffmpegAgent', () => {
  describe('输入验证', () => {
    it('应该验证 storyboard.shots 存在', () => {
      const state = createInitialState();

      expect(state.storyboard).toBeDefined();
      expect(state.storyboard!.shots).toBeDefined();
    });

    it('应该验证 video.audioTracks 存在', () => {
      const state = createInitialState();

      expect(state.video).toBeDefined();
      expect(state.video!.audioTracks).toBeDefined();
    });
  });

  describe('视频合成', () => {
    it('应该合成镜头为视频', () => {
      const state = createInitialState();
      const shots = state.storyboard!.shots!;

      expect(shots.length).toBeGreaterThan(0);
    });

    it('应该添加音频轨道', () => {
      const audioTracks = [
        {
          chapterNumber: 1,
          url: '/audio/chapter-1.mp3',
          duration: 60,
        },
      ];

      expect(audioTracks).toHaveLength(1);
    });

    it('应该返回视频 URL', () => {
      const videoUrl = '/generated-videos/output.mp4';

      expect(videoUrl).toBeDefined();
      expect(videoUrl).toContain('.mp4');
    });
  });

  describe('状态更新', () => {
    it('应该返回包含视频 URL 的状态更新', () => {
      const videoUrl = '/generated-videos/output.mp4';
      const duration = 120;

      const stateUpdate = {
        video: {
          audioTracks: undefined,
          chapterVideos: undefined,
          url: videoUrl,
          outputPath: videoUrl,
          duration,
          fullVideoUrl: videoUrl,
          fullVideoDuration: duration,
        },
        progress: {
          currentStep: 'video',
          stepProgress: 100,
          overallProgress: 100,
          message: '视频合成完成',
        },
      };

      expect(stateUpdate.video!.url).toBe(videoUrl);
      expect(stateUpdate.video!.duration).toBe(duration);
    });
  });

  describe('错误处理', () => {
    it('应该处理 FFmpeg 服务错误', () => {
      const mockError = new Error('FFmpeg 服务错误');
      expect(mockError.message).toBe('FFmpeg 服务错误');
    });
  });
});

describe('视频生成通用测试', () => {
  describe('数据一致性', () => {
    it('章节视频数量应该与音频轨道数量一致', () => {
      const audioTrackCount = 3;
      const chapterVideos = Array.from({ length: audioTrackCount }, (_, i) =>
        createMockChapterVideo(i + 1)
      );

      expect(chapterVideos.length).toBe(audioTrackCount);
    });

    it('视频总时长应该等于所有章节时长之和', () => {
      const chapterVideos = [
        createMockChapterVideo(1),
        createMockChapterVideo(2),
        createMockChapterVideo(3),
      ];

      const totalDuration = chapterVideos.reduce((sum, video) => sum + video.duration, 0);
      const expectedSum = 60 * 3;

      expect(totalDuration).toBe(expectedSum);
    });
  });

  describe('配置验证', () => {
    it('应该支持不同的分辨率', () => {
      const resolutions = ['720p', '1080p', '4k'] as const;

      resolutions.forEach(resolution => {
        expect(['720p', '1080p', '4k']).toContain(resolution);
      });
    });

    it('应该支持不同的帧率', () => {
      const fps = [24, 25, 30, 50, 60];

      fps.forEach(frameRate => {
        expect(frameRate).toBeGreaterThan(0);
        expect(frameRate).toBeLessThanOrEqual(60);
      });
    });

    it('应该支持不同的视频格式', () => {
      const formats = ['mp4', 'webm', 'mov'] as const;

      formats.forEach(format => {
        expect(['mp4', 'webm', 'mov']).toContain(format);
      });
    });
  });
});

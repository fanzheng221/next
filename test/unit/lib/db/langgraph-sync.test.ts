/**
 * langgraph-sync 单元测试
 *
 * 测试 LangGraph 数据同步服务：
 * - 同步小说输出到数据库
 * - 同步分镜输出到数据库
 * - 同步视频输出到数据库
 * - 完整工作流结果同步
 * - 错误处理和事务回滚
 * - 边界情况处理
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import type { VideoState } from '@/lib/ai/langgraph/state';
import type { Outline, Character, Chapter } from '@/types/novel';
import type { Scene, Shot } from '@/types/storyboard';

// ============ Mocks ============

const mockPrisma = {
  $transaction: vi.fn(),
  novel: {
    create: vi.fn(),
    findUnique: vi.fn(),
  },
  outline: {
    create: vi.fn(),
    update: vi.fn(),
  },
  character: {
    createMany: vi.fn(),
  },
  chapter: {
    createMany: vi.fn(),
  },
  storyboard: {
    create: vi.fn(),
    findUnique: vi.fn(),
  },
  scene: {
    createMany: vi.fn(),
  },
  shot: {
    createMany: vi.fn(),
  },
  video: {
    create: vi.fn(),
    update: vi.fn(),
  },
};

vi.mock('@/lib/db/prisma', () => ({
  prisma: mockPrisma,
}));

// ============ 测试辅助函数 ============

/**
 * 创建模拟小说输出
 */
function createMockNovelOutput(): VideoState['novel'] {
  const outline: Outline = {
    id: 'outline-1',
    novelId: 'novel-1',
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
    chapters: [
      {
        number: 1,
        title: '第一章',
        summary: '第一章摘要',
        keyEvents: ['事件1'],
        characters: ['张三'],
        location: '村庄',
        emotionalArc: '期待',
        wordCountTarget: 2000,
      },
      {
        number: 2,
        title: '第二章',
        summary: '第二章摘要',
        keyEvents: ['事件2'],
        characters: ['李四'],
        location: '森林',
        emotionalArc: '紧张',
        wordCountTarget: 2000,
      },
    ],
    worldBuilding: '奇幻世界',
    conflicts: ['正邪对立'],
    resolution: '胜利',
    summary: '这是一个测试大纲',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const characters: Character[] = [
    {
      id: 'char-1',
      name: '张三',
      novelId: 'novel-1',
      userId: 'user-123',
      role: 'protagonist',
      appearance: '英俊少年',
      personality: '勇敢、善良',
      background: '普通村庄少年',
      avatarUrls: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'char-2',
      name: '李四',
      novelId: 'novel-1',
      userId: 'user-123',
      role: 'antagonist',
      appearance: '黑暗领主',
      personality: '邪恶、冷酷',
      background: '黑暗世界统治者',
      avatarUrls: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const chapters: Chapter[] = [
    {
      id: 'chapter-1',
      novelId: 'novel-1',
      chapterNumber: 1,
      title: '第一章',
      content: '第一章内容',
      summary: '第一章摘要',
      wordCount: 100,
      status: 'COMPLETED',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'chapter-2',
      novelId: 'novel-1',
      chapterNumber: 2,
      title: '第二章',
      content: '第二章内容',
      summary: '第二章摘要',
      wordCount: 100,
      status: 'COMPLETED',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  return { outline, characters, chapters };
}

/**
 * 创建模拟分镜输出
 */
function createMockStoryboardOutput(): VideoState['storyboard'] {
  const scenes: Scene[] = [
    {
      id: 'scene-1',
      chapterId: 'chapter-1',
      sceneNumber: 1,
      title: '场景1',
      description: '场景1描述',
      location: '村庄',
      timeOfDay: '早晨',
      mood: '平静',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'scene-2',
      chapterId: 'chapter-1',
      sceneNumber: 2,
      title: '场景2',
      description: '场景2描述',
      location: '森林',
      timeOfDay: '中午',
      mood: '紧张',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const shots: Shot[] = [
    {
      id: 'shot-1',
      sceneId: 'scene-1',
      shotNumber: 1,
      shotType: 'WIDE',
      angle: 'eye-level',
      movement: 'static',
      duration: 3,
      description: '全景镜头',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'shot-2',
      sceneId: 'scene-1',
      shotNumber: 2,
      shotType: 'CLOSE_UP',
      angle: 'low-angle',
      movement: 'push-in',
      duration: 2,
      description: '特写镜头',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  return {
    scenes,
    shots,
    script: '这是分镜脚本',
  };
}

/**
 * 创建模拟视频输出
 */
function createMockVideoOutput(): VideoState['video'] {
  return {
    audioTracks: [
      {
        chapterNumber: 1,
        url: '/audio/chapter1.mp3',
        duration: 120,
        voice: 'zh-CN-XiaoxiaoNeural',
      },
      {
        chapterNumber: 2,
        url: '/audio/chapter2.mp3',
        duration: 90,
        voice: 'zh-CN-XiaoxiaoNeural',
      },
    ],
    chapterVideos: [
      {
        chapterNumber: 1,
        url: '/videos/chapter1.mp4',
        duration: 120,
        shotCount: 10,
        generatedAt: new Date(),
      },
      {
        chapterNumber: 2,
        url: '/videos/chapter2.mp4',
        duration: 90,
        shotCount: 8,
        generatedAt: new Date(),
      },
    ],
    fullVideoUrl: '/videos/full.mp4',
    fullVideoDuration: 210,
    config: {
      useVeo: true,
      resolution: '1080p',
      aspectRatio: '16:9',
      enableMerge: true,
    },
  };
}

/**
 * 创建模拟完整状态
 */
function createMockFullState(): VideoState {
  return {
    config: {
      userId: 'user-123',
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
        enableMerge: true,
      },
      tts: {
        voice: 'zh-CN-XiaoxiaoNeural',
        rate: 1.0,
      },
    },
    novel: createMockNovelOutput(),
    storyboard: createMockStoryboardOutput(),
    video: createMockVideoOutput(),
    messages: [],
    progress: {
      currentStep: 'ffmpeg_video',
      stepProgress: 100,
      overallProgress: 100,
      message: '工作流完成',
    },
    error: null,
  };
}

// ============ 测试套件 ============

describe('langgraph-sync', () => {
  let langgraphSync: {
    syncNovelOutput: (novelOutput: VideoState['novel'], userId: string) => Promise<string>;
    syncStoryboardOutput: (storyboardOutput: VideoState['storyboard'], novelId: string) => Promise<string>;
    syncVideoOutput: (videoOutput: VideoState['video'], novelId: string, storyboardId: string) => Promise<string>;
    syncFullLangGraphResult: (finalState: VideoState, userId: string) => Promise<{
      novelId?: string;
      storyboardId?: string;
      videoId?: string;
    }>;
  };

  beforeEach(async () => {
    // 重新加载模块以获取新的 mock 实例
    vi.clearAllMocks();
    vi.resetModules();

    // 动态导入模块
    langgraphSync = await import('@/lib/db/langgraph-sync');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('syncNovelOutput', () => {
    it('应该创建 Novel 记录', async () => {
      const novelOutput = createMockNovelOutput();
      const userId = 'user-123';
      const title = '测试小说';
      const genre = '奇幻';
      const expectedNovelId = 'novel-1';

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.novel.create.mockResolvedValue({
        id: expectedNovelId,
        title,
        genre,
        style: novelOutput.outline.theme,
        userId,
      });

      mockPrisma.outline.create.mockResolvedValue({ id: 'outline-1' });
      mockPrisma.character.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.chapter.createMany.mockResolvedValue({ count: 2 });

      const novelId = await langgraphSync.syncNovelOutput(novelOutput, userId, title, genre);

      expect(novelId).toBe(expectedNovelId);
      expect(mockPrisma.novel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            title,
            genre,
            style: novelOutput.outline.theme,
            userId,
          }),
        })
      );
    });

    it('应该创建 Outline 记录', async () => {
      const novelOutput = createMockNovelOutput();
      const userId = 'user-123';
      const novelId = 'novel-1';

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.novel.create.mockResolvedValue({ id: novelId });
      mockPrisma.outline.create.mockResolvedValue({ id: 'outline-1' });
      mockPrisma.character.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.chapter.createMany.mockResolvedValue({ count: 2 });

      await langgraphSync.syncNovelOutput(novelOutput, userId);

      expect(mockPrisma.outline.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            novelId,
            summary: novelOutput.outline.summary,
            theme: novelOutput.outline.theme,
            worldBuilding: novelOutput.outline.worldBuilding,
            chapters: expect.any(Array),
            conflicts: expect.any(Array),
          }),
        })
      );
    });

    it('应该批量创建 Character 记录', async () => {
      const novelOutput = createMockNovelOutput();
      const userId = 'user-123';
      const novelId = 'novel-1';

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.novel.create.mockResolvedValue({ id: novelId });
      mockPrisma.outline.create.mockResolvedValue({ id: 'outline-1' });
      mockPrisma.character.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.chapter.createMany.mockResolvedValue({ count: 2 });

      await langgraphSync.syncNovelOutput(novelOutput, userId);

      expect(mockPrisma.character.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({
              name: novelOutput.characters[0].name,
              role: novelOutput.characters[0].role,
              novelId,
            }),
          ]),
        })
      );
    });

    it('应该批量创建 Chapter 记录', async () => {
      const novelOutput = createMockNovelOutput();
      const userId = 'user-123';
      const novelId = 'novel-1';

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.novel.create.mockResolvedValue({ id: novelId });
      mockPrisma.outline.create.mockResolvedValue({ id: 'outline-1' });
      mockPrisma.character.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.chapter.createMany.mockResolvedValue({ count: 2 });

      await langgraphSync.syncNovelOutput(novelOutput, userId);

      expect(mockPrisma.chapter.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({
              novelId,
              chapterNumber: novelOutput.chapters[0].chapterNumber,
              title: novelOutput.chapters[0].title,
              content: novelOutput.chapters[0].content,
            }),
          ]),
        })
      );
    });

    it('应该在事务中执行所有操作', async () => {
      const novelOutput = createMockNovelOutput();
      const userId = 'user-123';

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.novel.create.mockResolvedValue({ id: 'novel-1' });
      mockPrisma.outline.create.mockResolvedValue({ id: 'outline-1' });
      mockPrisma.character.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.chapter.createMany.mockResolvedValue({ count: 2 });

      await langgraphSync.syncNovelOutput(novelOutput, userId);

      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('应该处理 null novelOutput', async () => {
      await expect(
        langgraphSync.syncNovelOutput(null, 'user-123')
      ).rejects.toThrow();
    });
  });

  describe('syncStoryboardOutput', () => {
    it('应该创建 Storyboard 记录', async () => {
      const storyboardOutput = createMockStoryboardOutput();
      const novelId = 'novel-1';
      const expectedStoryboardId = 'storyboard-1';

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.storyboard.create.mockResolvedValue({
        id: expectedStoryboardId,
        novelId,
      });

      mockPrisma.scene.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.shot.createMany.mockResolvedValue({ count: 2 });

      const storyboardId = await langgraphSync.syncStoryboardOutput(storyboardOutput, novelId);

      expect(storyboardId).toBe(expectedStoryboardId);
      expect(mockPrisma.storyboard.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            novelId,
          }),
        })
      );
    });

    it('应该批量创建 Scene 记录', async () => {
      const storyboardOutput = createMockStoryboardOutput();
      const novelId = 'novel-1';
      const storyboardId = 'storyboard-1';

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.storyboard.create.mockResolvedValue({ id: storyboardId, novelId });
      mockPrisma.scene.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.shot.createMany.mockResolvedValue({ count: 2 });

      await langgraphSync.syncStoryboardOutput(storyboardOutput, novelId);

      expect(mockPrisma.scene.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({
              title: storyboardOutput.scenes[0].title,
              description: storyboardOutput.scenes[0].description,
            }),
          ]),
        })
      );
    });

    it('应该批量创建 Shot 记录', async () => {
      const storyboardOutput = createMockStoryboardOutput();
      const novelId = 'novel-1';
      const storyboardId = 'storyboard-1';

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.storyboard.create.mockResolvedValue({ id: storyboardId, novelId });
      mockPrisma.scene.createMany.mockResolvedValue({ count: 2 });

      // Mock scene 创建后返回的 ID
      const mockSceneIds = ['scene-1', 'scene-2'];
      let sceneIndex = 0;
      mockPrisma.scene.createMany.mockImplementation(async ({ data }: any) => {
        const createdScenes = data.map((_: any, i: number) => ({
          id: mockSceneIds[i],
          sceneNumber: (data as any)[i].sceneNumber,
        }));
        return { count: createdScenes.length };
      });

      mockPrisma.shot.createMany.mockResolvedValue({ count: 2 });

      await langgraphSync.syncStoryboardOutput(storyboardOutput, novelId);

      expect(mockPrisma.shot.createMany).toHaveBeenCalled();
    });

    it('应该在事务中执行所有操作', async () => {
      const storyboardOutput = createMockStoryboardOutput();
      const novelId = 'novel-1';

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.storyboard.create.mockResolvedValue({ id: 'storyboard-1', novelId });
      mockPrisma.scene.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.shot.createMany.mockResolvedValue({ count: 2 });

      await langgraphSync.syncStoryboardOutput(storyboardOutput, novelId);

      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('应该处理 null storyboardOutput', async () => {
      await expect(
        langgraphSync.syncStoryboardOutput(null, 'novel-1')
      ).rejects.toThrow();
    });

    it('应该处理空的 scenes 和 shots', async () => {
      const emptyStoryboard: VideoState['storyboard'] = {
        scenes: [],
        shots: [],
        script: '',
      };

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.storyboard.create.mockResolvedValue({ id: 'storyboard-1', novelId: 'novel-1' });
      mockPrisma.scene.createMany.mockResolvedValue({ count: 0 });
      mockPrisma.shot.createMany.mockResolvedValue({ count: 0 });

      const result = await langgraphSync.syncStoryboardOutput(emptyStoryboard, 'novel-1');

      expect(result).toBeDefined();
    });
  });

  describe('syncVideoOutput', () => {
    it('应该创建 Video 记录', async () => {
      const videoOutput = createMockVideoOutput();
      const novelId = 'novel-1';
      const storyboardId = 'storyboard-1';
      const expectedVideoId = 'video-1';

      mockPrisma.video.create.mockResolvedValue({
        id: expectedVideoId,
        novelId,
      });

      const videoId = await langgraphSync.syncVideoOutput(videoOutput, novelId, storyboardId);

      expect(videoId).toBe(expectedVideoId);
      expect(mockPrisma.video.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            novelId,
          }),
        })
      );
    });

    it('应该存储 AudioTrack 信息', async () => {
      const videoOutput = createMockVideoOutput();
      const novelId = 'novel-1';
      const storyboardId = 'storyboard-1';

      mockPrisma.video.create.mockResolvedValue({
        id: 'video-1',
        novelId,
      });

      await langgraphSync.syncVideoOutput(videoOutput, novelId, storyboardId);

      expect(mockPrisma.video.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            audioUrl: expect.any(String),
          }),
        })
      );
    });

    it('应该存储 ChapterVideo 信息', async () => {
      const videoOutput = createMockVideoOutput();
      const novelId = 'novel-1';
      const storyboardId = 'storyboard-1';

      mockPrisma.video.create.mockResolvedValue({
        id: 'video-1',
        novelId,
      });

      await langgraphSync.syncVideoOutput(videoOutput, novelId, storyboardId);

      expect(mockPrisma.video.create).toHaveBeenCalled();
    });

    it('应该处理 null videoOutput', async () => {
      await expect(
        langgraphSync.syncVideoOutput(null, 'novel-1', 'storyboard-1')
      ).rejects.toThrow();
    });

    it('应该处理空的视频输出', async () => {
      const emptyVideo: VideoState['video'] = {
        audioTracks: [],
        chapterVideos: [],
      };

      mockPrisma.video.create.mockResolvedValue({
        id: 'video-1',
        novelId: 'novel-1',
      });

      const result = await langgraphSync.syncVideoOutput(emptyVideo, 'novel-1', 'storyboard-1');

      expect(result).toBeDefined();
    });
  });

  describe('syncFullLangGraphResult', () => {
    it('应该同步完整的 LangGraph 结果', async () => {
      const fullState = createMockFullState();
      const userId = 'user-123';

      const novelId = 'novel-1';
      const storyboardId = 'storyboard-1';
      const videoId = 'video-1';

      // Mock syncNovelOutput
      vi.spyOn(langgraphSync, 'syncNovelOutput').mockResolvedValue(novelId);
      // Mock syncStoryboardOutput
      vi.spyOn(langgraphSync, 'syncStoryboardOutput').mockResolvedValue(storyboardId);
      // Mock syncVideoOutput
      vi.spyOn(langgraphSync, 'syncVideoOutput').mockResolvedValue(videoId);

      const result = await langgraphSync.syncFullLangGraphResult(fullState, userId);

      expect(result).toEqual({
        novelId,
        storyboardId,
        videoId,
      });
    });

    it('应该只同步存在的数据', async () => {
      const partialState: VideoState = {
        config: {
          userId: 'user-123',
          mode: 'full',
          novel: {
            title: '测试',
            genre: '测试',
            theme: '测试',
            chapterCount: 1,
          },
        },
        novel: createMockNovelOutput(),
        storyboard: null,
        video: null,
        messages: [],
        progress: {
          currentStep: 'novel',
          stepProgress: 100,
          overallProgress: 20,
          message: '小说完成',
        },
        error: null,
      };

      const novelId = 'novel-1';

      vi.spyOn(langgraphSync, 'syncNovelOutput').mockResolvedValue(novelId);

      const result = await langgraphSync.syncFullLangGraphResult(partialState, 'user-123');

      expect(result.novelId).toBe(novelId);
      expect(result.storyboardId).toBeUndefined();
      expect(result.videoId).toBeUndefined();
    });

    it('应该处理同步错误', async () => {
      const fullState = createMockFullState();

      // Mock prisma transaction to throw error
      mockPrisma.$transaction.mockRejectedValue(new Error('同步失败'));

      await expect(
        langgraphSync.syncFullLangGraphResult(fullState, 'user-123')
      ).rejects.toThrow();
    });
  });

  describe('错误处理', () => {
    it('应该在事务失败时回滚', async () => {
      const novelOutput = createMockNovelOutput();
      const userId = 'user-123';

      mockPrisma.$transaction.mockRejectedValue(new Error('数据库错误'));

      await expect(
        langgraphSync.syncNovelOutput(novelOutput, userId)
      ).rejects.toThrow('数据库错误');
    });

    it('应该处理 Prisma 连接错误', async () => {
      const novelOutput = createMockNovelOutput();
      const userId = 'user-123';

      mockPrisma.$transaction.mockRejectedValue(new Error('连接超时'));

      await expect(
        langgraphSync.syncNovelOutput(novelOutput, userId)
      ).rejects.toThrow('连接超时');
    });
  });

  describe('边界情况', () => {
    it('应该处理空的用户 ID', async () => {
      const novelOutput = createMockNovelOutput();

      await expect(
        langgraphSync.syncNovelOutput(novelOutput, '')
      ).rejects.toThrow();
    });

    it('应该处理空的小说 ID', async () => {
      const storyboardOutput = createMockStoryboardOutput();

      await expect(
        langgraphSync.syncStoryboardOutput(storyboardOutput, '')
      ).rejects.toThrow();
    });

    it('应该处理单个章节', async () => {
      const singleChapterOutput = createMockNovelOutput();
      singleChapterOutput.chapters = [singleChapterOutput.chapters[0]];
      singleChapterOutput.outline.chapters = [singleChapterOutput.outline.chapters[0]];

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.novel.create.mockResolvedValue({ id: 'novel-1' });
      mockPrisma.outline.create.mockResolvedValue({ id: 'outline-1' });
      mockPrisma.character.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.chapter.createMany.mockResolvedValue({ count: 1 });

      const result = await langgraphSync.syncNovelOutput(singleChapterOutput, 'user-123');

      expect(result).toBeDefined();
    });

    it('应该处理大量章节', async () => {
      const largeNovelOutput = createMockNovelOutput();
      const largeChapterCount = 50;
      largeNovelOutput.chapters = Array.from({ length: largeChapterCount }, (_, i) => ({
        ...largeNovelOutput.chapters[0],
        id: `chapter-${i}`,
        chapterNumber: i + 1,
      }));

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockPrisma);
      });

      mockPrisma.novel.create.mockResolvedValue({ id: 'novel-1' });
      mockPrisma.outline.create.mockResolvedValue({ id: 'outline-1' });
      mockPrisma.character.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.chapter.createMany.mockResolvedValue({ count: largeChapterCount });

      const result = await langgraphSync.syncNovelOutput(largeNovelOutput, 'user-123');

      expect(result).toBeDefined();
    });
  });
});

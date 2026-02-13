/**
 * LangGraph 数据同步服务
 *
 * 将 LangGraph 工作流输出同步到数据库
 */

import { prisma } from '@/lib/db/prisma';
import type { VideoState } from '@/lib/ai/langgraph/state';
import type { Character, Outline, Chapter } from '@/types/novel';
import type { Scene, Shot } from '@/types/storyboard';

// ============ 类型定义 ============

/**
 * 同步结果
 */
export interface SyncResult {
  /** 小说 ID */
  novelId?: string;
  /** 分镜 ID */
  storyboardId?: string;
  /** 视频 ID */
  videoId?: string;
}

/**
 * 同步错误
 */
export class SyncError extends Error {
  constructor(
    message: string,
    public readonly step: string,
    public readonly originalError?: unknown
  ) {
    super(message);
    this.name = 'SyncError';
  }
}

// ============ 辅助函数 ============

/**
 * 验证用户 ID
 */
function validateUserId(userId: string): void {
  if (!userId || userId.trim() === '') {
    throw new SyncError('用户 ID 不能为空', 'validate');
  }
}

/**
 * 验证小说 ID
 */
function validateNovelId(novelId: string): void {
  if (!novelId || novelId.trim() === '') {
    throw new SyncError('小说 ID 不能为空', 'validate');
  }
}

/**
 * 验证小说输出
 */
function validateNovelOutput(novelOutput: VideoState['novel']): void {
  if (!novelOutput) {
    throw new SyncError('小说输出不能为空', 'validate');
  }
  if (!novelOutput.outline) {
    throw new SyncError('小说大纲不能为空', 'validate');
  }
}

/**
 * 验证分镜输出
 */
function validateStoryboardOutput(storyboardOutput: VideoState['storyboard']): void {
  if (!storyboardOutput) {
    throw new SyncError('分镜输出不能为空', 'validate');
  }
}

/**
 * 验证视频输出
 */
function validateVideoOutput(videoOutput: VideoState['video']): void {
  if (!videoOutput) {
    throw new SyncError('视频输出不能为空', 'validate');
  }
}

/**
 * 转换 Outline 数据为 Prisma 格式
 */
function transformOutlineForPrisma(outline: Outline): Record<string, unknown> {
  return {
    summary: outline.summary || '',
    theme: outline.theme,
    worldBuilding: outline.worldBuilding || null,
    chapters: outline.chapters || [],
    conflicts: outline.conflicts || [],
  };
}

/**
 * 转换 Character 数据为 Prisma 格式
 */
function transformCharacterForPrisma(character: Character, novelId: string): Record<string, unknown> {
  return {
    id: character.id,
    novelId,
    userId: character.userId,
    name: character.name,
    role: character.role,
    appearance: character.appearance,
    personality: character.personality,
    background: character.background || null,
    avatarPrompt: character.avatarPrompt || null,
    avatarUrl: character.avatarUrl || null,
    avatarFrontUrl: character.avatarFrontUrl || null,
    avatarSideUrl: character.avatarSideUrl || null,
    avatarBackUrl: character.avatarBackUrl || null,
    avatarNeutralUrl: character.avatarNeutralUrl || null,
    avatarHappyUrl: character.avatarHappyUrl || null,
    avatarSadUrl: character.avatarSadUrl || null,
    avatarAngryUrl: character.avatarAngryUrl || null,
    avatarSurprisedUrl: character.avatarSurprisedUrl || null,
    avatarUrls: character.avatarUrls || {},
  };
}

/**
 * 转换 Chapter 数据为 Prisma 格式
 */
function transformChapterForPrisma(chapter: Chapter, novelId: string): Record<string, unknown> {
  return {
    id: chapter.id,
    novelId,
    chapterNumber: chapter.chapterNumber,
    title: chapter.title,
    content: chapter.content,
    summary: chapter.summary || null,
    wordCount: chapter.wordCount || 0,
    status: chapter.status || 'DRAFT',
  };
}

/**
 * 转换 Scene 数据为 Prisma 格式
 */
function transformSceneForPrisma(scene: Scene, novelId: string): Record<string, unknown> {
  return {
    id: scene.id,
    chapterId: scene.chapterId || null,
    sceneNumber: scene.sceneNumber,
    title: scene.title,
    description: scene.description,
    location: scene.location || null,
    timeOfDay: scene.timeOfDay || null,
    mood: scene.mood || null,
    novelId: novelId,
  };
}

/**
 * 转换 Shot 数据为 Prisma 格式
 */
function transformShotForPrisma(shot: Shot, sceneId: string, novelId: string): Record<string, unknown> {
  return {
    id: shot.id,
    sceneId,
    shotNumber: shot.shotNumber,
    shotType: shot.shotType,
    angle: shot.angle || null,
    movement: shot.movement || null,
    duration: shot.duration,
    description: shot.description,
    dialogue: shot.dialogue || null,
    audioPrompt: shot.audioPrompt || null,
    imagePrompt: shot.imagePrompt || null,
    imageUrl: shot.imageUrl || null,
  };
}

// ============ 主要同步函数 ============

/**
 * 同步小说输出到数据库
 *
 * @param novelOutput - LangGraph 小说输出
 * @param userId - 用户 ID
 * @param title - 小说标题（从配置获取）
 * @param genre - 小说类型（从配置获取）
 * @returns 创建的小说 ID
 * @throws {SyncError} 同步失败时抛出
 */
export async function syncNovelOutput(
  novelOutput: VideoState['novel'],
  userId: string,
  title?: string,
  genre?: string
): Promise<string> {
  try {
    // 验证输入
    validateUserId(userId);
    validateNovelOutput(novelOutput);

    const { outline, characters, chapters } = novelOutput!;

    // 使用事务确保数据一致性
    const result = await prisma.$transaction(async (tx) => {
      // 1. 创建 Novel 记录
      // title 和 genre 应该从配置获取，而不是从 outline 中
      const novel = await tx.novel.create({
        data: {
          title: title || `Generated Novel ${Date.now()}`,
          genre: genre || '玄幻',
          style: outline.theme || '',
          status: 'DRAFT',
          userId,
        },
      });

      const novelId = novel.id;

      // 2. 创建 Outline 记录
      await tx.outline.create({
        data: {
          novelId,
          summary: transformOutlineForPrisma(outline).summary as string,
          theme: transformOutlineForPrisma(outline).theme as string,
          worldBuilding: transformOutlineForPrisma(outline).worldBuilding as string | null,
          chapters: transformOutlineForPrisma(outline).chapters as object,
          conflicts: transformOutlineForPrisma(outline).conflicts as object,
        },
      });

      // 3. 批量创建 Character 记录
      if (characters && characters.length > 0) {
        await tx.character.createMany({
          data: characters.map((char) => transformCharacterForPrisma(char, novelId)) as any,
          skipDuplicates: true,
        });
      }

      // 4. 批量创建 Chapter 记录
      if (chapters && chapters.length > 0) {
        await tx.chapter.createMany({
          data: chapters.map((chap) => transformChapterForPrisma(chap, novelId)) as any,
          skipDuplicates: true,
        });
      }

      return novelId;
    });

    return result;
  } catch (error) {
    if (error instanceof SyncError) {
      throw error;
    }
    throw new SyncError(
      `同步小说数据失败: ${error instanceof Error ? error.message : '未知错误'}`,
      'syncNovel',
      error
    );
  }
}

/**
 * 同步分镜输出到数据库
 *
 * @param storyboardOutput - LangGraph 分镜输出
 * @param novelId - 关联的小说 ID
 * @returns 创建的分镜 ID
 * @throws {SyncError} 同步失败时抛出
 */
export async function syncStoryboardOutput(
  storyboardOutput: VideoState['storyboard'],
  novelId: string
): Promise<string> {
  try {
    // 验证输入
    validateNovelId(novelId);
    validateStoryboardOutput(storyboardOutput);

    const { scenes, shots } = storyboardOutput!;

    // 使用事务确保数据一致性
    const result = await prisma.$transaction(async (tx) => {
      // 1. 创建 Storyboard 记录
      const storyboard = await tx.storyboard.create({
        data: {
          novelId,
          visualStyle: 'default',
          aspectRatio: '16:9',
          shots: shots || [],
          status: 'COMPLETED',
          progress: 100,
        },
      });

      const storyboardId = storyboard.id;

      // 2. 批量创建 Scene 记录
      const createdSceneIds: string[] = [];
      if (scenes && scenes.length > 0) {
        await tx.scene.createMany({
          data: scenes.map((scene) => transformSceneForPrisma(scene, novelId)) as any,
          skipDuplicates: true,
        });
        createdSceneIds.push(...scenes.map((s) => s.id));
      }

      // 3. 批量创建 Shot 记录
      if (shots && shots.length > 0) {
        // 建立 sceneId 映射
        const sceneIdMap = new Map<string, string>();
        scenes?.forEach((scene) => {
          sceneIdMap.set(scene.sceneNumber?.toString() || '', scene.id);
        });

        const shotsWithSceneIds = shots.map((shot) => {
          // 使用原始 sceneId 或查找映射
          const sceneId = shot.sceneId || sceneIdMap.get(shot.shotNumber.toString()) || createdSceneIds[0];
          return transformShotForPrisma(shot, sceneId, novelId);
        });

        await tx.shot.createMany({
          data: shotsWithSceneIds as any,
          skipDuplicates: true,
        });
      }

      return storyboardId;
    });

    return result;
  } catch (error) {
    if (error instanceof SyncError) {
      throw error;
    }
    throw new SyncError(
      `同步分镜数据失败: ${error instanceof Error ? error.message : '未知错误'}`,
      'syncStoryboard',
      error
    );
  }
}

/**
 * 同步视频输出到数据库
 *
 * @param videoOutput - LangGraph 视频输出
 * @param novelId - 关联的小说 ID
 * @param storyboardId - 关联的分镜 ID
 * @returns 创建的视频 ID
 * @throws {SyncError} 同步失败时抛出
 */
export async function syncVideoOutput(
  videoOutput: VideoState['video'],
  novelId: string,
  storyboardId: string
): Promise<string> {
  try {
    // 验证输入
    validateNovelId(novelId);
    validateVideoOutput(videoOutput);

    // 使用事务确保数据一致性
    const result = await prisma.$transaction(async (tx) => {
      // 构建 AudioTrack 数据
      const audioTracksData = videoOutput?.audioTracks || [];

      // 构建 ChapterVideo 数据
      const chapterVideosData = videoOutput?.chapterVideos || [];

      // 1. 创建 Video 记录
      const video = await tx.video.create({
        data: {
          title: `视频 - ${new Date().toLocaleString('zh-CN')}`,
          description: `基于小说 ${novelId} 生成的视频`,
          novelId,
          userId: '',
          visualStyle: videoOutput!.config?.resolution || '1080p',
          resolution: videoOutput!.config?.resolution || '1080p',
          aspectRatio: videoOutput!.config?.aspectRatio || '16:9',
          fps: 30,
          audioUrl: audioTracksData.length > 0 ? audioTracksData[0].url : null,
          duration: videoOutput!.fullVideoDuration || null,
          status: 'COMPLETED',
          progress: 100,
          videoUrl: videoOutput!.fullVideoUrl || null,
          thumbnailUrl: null,
        },
      });

      return video.id;
    });

    return result;
  } catch (error) {
    if (error instanceof SyncError) {
      throw error;
    }
    throw new SyncError(
      `同步视频数据失败: ${error instanceof Error ? error.message : '未知错误'}`,
      'syncVideo',
      error
    );
  }
}

/**
 * 完整同步 LangGraph 结果
 *
 * @param finalState - LangGraph 最终状态
 * @param userId - 用户 ID
 * @returns 同步结果
 * @throws {SyncError} 同步失败时抛出
 */
export async function syncFullLangGraphResult(
  finalState: VideoState,
  userId: string
): Promise<SyncResult> {
  const result: SyncResult = {};

  try {
    // 1. 同步小说数据
    if (finalState.novel) {
      result.novelId = await syncNovelOutput(finalState.novel, userId);
    }

    // 2. 同步分镜数据
    if (finalState.storyboard && result.novelId) {
      result.storyboardId = await syncStoryboardOutput(
        finalState.storyboard,
        result.novelId
      );
    }

    // 3. 同步视频数据
    if (finalState.video && result.novelId) {
      result.videoId = await syncVideoOutput(
        finalState.video,
        result.novelId,
        result.storyboardId || ''
      );
    }

    return result;
  } catch (error) {
    if (error instanceof SyncError) {
      throw error;
    }
    throw new SyncError(
      `同步完整结果失败: ${error instanceof Error ? error.message : '未知错误'}`,
      'syncFull',
      error
    );
  }
}

// ============ 导出 ============

export default {
  syncNovelOutput,
  syncStoryboardOutput,
  syncVideoOutput,
  syncFullLangGraphResult,
};

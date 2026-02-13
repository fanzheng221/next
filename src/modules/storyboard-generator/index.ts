/**
 * 分镜生成器模块
 *
 * 提供完整的分镜制作功能：
 * - 文本场景分析
 * - 镜头规划
 * - 图像生成
 * - 角色一致性管理
 * - 分镜预览导出
 */

import { aiService } from '@/lib/ai';
import { ttsService } from '@/lib/tts';
import {
  composeTimeline,
  type VideoConfig,
  type TimelineClip,
  type AudioTrack,
} from '@/lib/ffmpeg/client';
import type { Storyboard, Scene, Shot } from '@/types/storyboard';

// ============ 配置类型 ============

export interface StoryboardConfig {
  visualStyle: string; // 视觉风格（赛博朋克、古风、现代等）
  colorPalette?: string; // 色彩方案
  aspectRatio: '16:9' | '9:16' | '4:3' | '1:1'; // 画面比例
  shotDensity: 'sparse' | 'medium' | 'dense'; // 镜头密度
  cameraStyle: 'static' | 'dynamic' | 'cinematic'; // 运镜风格
}

export interface SceneAnalysis {
  scenes: Array<{
    id: string;
    chapterNumber?: number;
    description: string;
    location: string;
    timeOfDay: string;
    mood: string;
    characters: string[];
    suggestedShots: number;
  }>;
}

export interface ShotConfig {
  scene: {
    location: string;
    timeOfDay: string;
    mood: string;
    characters: string[];
    description: string;
  };
  shotType: 'wide' | 'medium' | 'close-up' | 'extreme-close-up' | 'overhead' | 'tracking';
  movement: 'static' | 'pan' | 'tilt' | 'zoom' | 'dolly' | 'tracking' | 'crane';
  duration: number;
  visualStyle: string;
}

export interface CharacterReference {
  characterId: string;
  name: string;
  referenceImage?: string; // base64或URL
  description: string;
  appearancePrompt: string; // 用于生成一致的角色图像
}

// ============ 分镜生成器类 ============

export class StoryboardGenerator {
  private characterReferences: Map<string, CharacterReference> = new Map();

  /**
   * 分析文本内容，生成场景分析
   * 使用 Gemini 的文本分析能力（不是图像生成）
   */
  async analyzeScenes(
    chapters: Array<{ number: number; title: string; content: string }>,
    config: StoryboardConfig
  ): Promise<SceneAnalysis> {
    const allScenes: SceneAnalysis['scenes'] = [];

    for (const chapter of chapters) {
      // 使用AI分析章节内容 - 使用文本分析而非图像生成
      const result = await aiService.analyzeSceneForStoryboard(chapter.content, {
        visualStyle: config.visualStyle,
        aspectRatio: config.aspectRatio,
        shotDensity: config.shotDensity,
      });

      try {
        const parsed = JSON.parse(result);
        // 支持 scenes 数组格式
        if (parsed.scenes && Array.isArray(parsed.scenes)) {
          allScenes.push(
            ...parsed.scenes.map((scene: any, idx: number) => ({
              id: scene.id || `scene-${chapter.number}-${idx}`,
              chapterNumber: chapter.number,
              description: scene.description || chapter.content.substring(0, 200),
              location: scene.location || '未知',
              timeOfDay: scene.timeOfDay || '白天',
              mood: scene.mood || '平静',
              characters: scene.characters || [],
              suggestedShots:
                scene.suggestedShots || this.getShotCountFromDensity(config.shotDensity),
            }))
          );
        }
        // 兼容旧格式：从 shots 提取场景
        else if (parsed.shots && Array.isArray(parsed.shots)) {
          const scenes = this.groupShotsIntoScenes(parsed.shots, chapter.number);
          allScenes.push(...scenes);
        }
        // 如果没有任何数据，创建默认场景
        else {
          allScenes.push({
            id: `scene-${chapter.number}-1`,
            chapterNumber: chapter.number,
            description: chapter.content.substring(0, 200),
            location: '未知',
            timeOfDay: '白天',
            mood: '平静',
            characters: [],
            suggestedShots: this.getShotCountFromDensity(config.shotDensity),
          });
        }
      } catch (e) {
        console.error('解析场景分析结果失败:', e);
        // 如果解析失败，创建默认场景
        allScenes.push({
          id: `scene-${chapter.number}-1`,
          chapterNumber: chapter.number,
          description: chapter.content.substring(0, 200),
          location: '未知',
          timeOfDay: '白天',
          mood: '平静',
          characters: [],
          suggestedShots: this.getShotCountFromDensity(config.shotDensity),
        });
      }
    }

    return { scenes: allScenes };
  }

  /**
   * 为场景生成分镜镜头
   */
  async generateShots(
    scene: SceneAnalysis['scenes'][0],
    config: StoryboardConfig,
    onProgress?: (current: number, total: number) => void
  ): Promise<Shot[]> {
    const shots: Shot[] = [];
    const shotCount = scene.suggestedShots;

    for (let i = 0; i < shotCount; i++) {
      const shot = await this.generateSingleShot(
        {
          scene: {
            location: scene.location,
            timeOfDay: scene.timeOfDay,
            mood: scene.mood,
            characters: scene.characters,
            description: scene.description,
          },
          shotType: this.determineShotType(i, shotCount, config),
          movement: this.determineMovement(i, shotCount, config),
          duration: this.determineDuration(i, shotCount),
          visualStyle: config.visualStyle,
        },
        scene
      );
      shots.push(shot);

      if (onProgress) {
        onProgress(i + 1, shotCount);
      }
    }

    return shots;
  }

  /**
   * 生成单个镜头
   */
  async generateSingleShot(config: ShotConfig, scene: SceneAnalysis['scenes'][0]): Promise<Shot> {
    // 1. 生成图像提示词
    const promptResult = await aiService.generateShotPrompt(
      JSON.stringify(config.scene),
      config.visualStyle
    );

    let imagePrompt = '';

    try {
      const parsed = JSON.parse(promptResult);
      imagePrompt = parsed.positive_prompt || '';
    } catch {
      imagePrompt = promptResult;
    }

    // 2. 确定镜头类型和运动
    const shotTypeMap = {
      wide: '全景',
      medium: '中景',
      'close-up': '特写',
      'extreme-close-up': '大特写',
      overhead: '俯视',
      tracking: '跟拍',
    };

    const movementMap = {
      static: '固定',
      pan: '摇镜',
      tilt: '倾斜',
      zoom: '推拉',
      dolly: '移动',
      tracking: '跟拍',
      crane: '升降',
    };

    const shot: Shot = {
      id: `shot-${Date.now()}-${Math.random()}`,
      sceneId: scene.id,
      shotNumber: 0, // 将由调用方设置
      shotType: (shotTypeMap[config.shotType] || '中景') as any,
      angle: this.determineAngle(config.shotType),
      movement: movementMap[config.movement] || '固定',
      duration: config.duration,
      description: config.scene.description,
      dialogue: null,
      audioPrompt: null,
      imagePrompt: imagePrompt || null,
      imageUrl: null, // 图像生成后设置
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return shot;
  }

  /**
   * 批量生成镜头图像
   */
  async generateShotImages(
    shots: Shot[],
    config: StoryboardConfig,
    onProgress?: (current: number, total: number) => void
  ): Promise<Shot[]> {
    const results: Shot[] = [];

    for (let i = 0; i < shots.length; i++) {
      const shot = shots[i];

      // 检查是否已有图像
      if (shot.imageUrl) {
        results.push(shot);
        continue;
      }

      // 生成图像 - 直接传递 prompt 和 aspectRatio
      const result = await aiService.generateImage(shot.imagePrompt || shot.description, {
        width: this.getWidth(config.aspectRatio),
        height: this.getHeight(config.aspectRatio),
      });

      if (result.success && result.image) {
        // 将 Buffer 保存为本地文件
        const fs = await import('fs/promises');
        const path = await import('path');

        // 创建输出目录
        const outputDir = path.join(process.cwd(), 'public', 'generated-images');
        await fs.mkdir(outputDir, { recursive: true });

        // 生成文件名
        const filename = `${shot.id}.png`;
        const outputPath = path.join(outputDir, filename);

        // 保存图像
        await fs.writeFile(outputPath, result.image);

        // 设置 URL 为可访问的路径
        shot.imageUrl = `/generated-images/${filename}`;
      }

      results.push(shot);

      if (onProgress) {
        onProgress(i + 1, shots.length);
      }
    }

    return results;
  }

  /**
   * 注册角色参考图像
   */
  registerCharacterReference(character: CharacterReference): void {
    this.characterReferences.set(character.characterId, character);
  }

  /**
   * 检查角色一致性
   */
  async checkCharacterConsistency(
    characterId: string,
    newImage: string
  ): Promise<{
    isConsistent: boolean;
    score: number;
    differences: string[];
  }> {
    const character = this.characterReferences.get(characterId);
    if (!character?.referenceImage) {
      return { isConsistent: true, score: 100, differences: [] };
    }

    const result = await aiService.checkCharacterConsistency(
      character.referenceImage,
      newImage,
      character.description
    );

    try {
      const parsed = JSON.parse(result);
      return {
        isConsistent: parsed.overallScore >= 7,
        score: parsed.overallScore,
        differences: parsed.differences || [],
      };
    } catch {
      return { isConsistent: true, score: 80, differences: [] };
    }
  }

  /**
   * 生成角色一致的图像
   */
  async generateConsistentCharacterImage(
    characterId: string,
    scene: string,
    visualStyle: string
  ): Promise<string> {
    const character = this.characterReferences.get(characterId);
    if (!character) {
      throw new Error(`Character ${characterId} not found`);
    }

    // 组合角色特征和场景信息
    const prompt = `${character.appearancePrompt}, ${scene}, ${visualStyle}`;
    const negativePrompt = 'low quality, blurry, distorted, inconsistent';

    const result = await aiService.generateImage(prompt, {
      prompt,
      negativePrompt,
    });

    if (result.success && result.imageUrl) {
      return result.imageUrl;
    }

    throw new Error('Failed to generate character image');
  }

  /**
   * 导出分镜为视频预览
   */
  async exportPreview(
    shots: Shot[],
    outputPath: string,
    options?: {
      duration?: number;
      transition?: 'fade' | 'cut' | 'dissolve';
      includeText?: boolean;
    }
  ): Promise<void> {
    const validShots = shots.filter((s) => s.imageUrl);
    if (validShots.length === 0) {
      throw new Error('No shots with images found');
    }

    const config: Partial<VideoConfig> = {
      width: this.getWidth('16:9'),
      height: this.getHeight('16:9'),
      fps: 24,
      codec: 'libx264',
      bitrate: '5M',
    };

    const audioResults = await Promise.all(
      validShots.map(async (shot, index) => {
        if (!shot.dialogue) {
          return { path: null, duration: options?.duration || 3 };
        }

        const result = await ttsService.synthesize(shot.dialogue);
        if (!result.success || !result.path) {
          console.warn(`Failed to generate TTS for shot ${shot.id}, using fallback duration`);
          return { path: null, duration: options?.duration || 3 };
        }

        const actualDuration = await ttsService.getAudioDuration(result.path);
        return { path: result.path, duration: actualDuration || options?.duration || 3 };
      })
    );

    const transitionDuration = options?.transition === 'cut' ? 0 : 1;
    let currentTime = 0;

    const videoClips: TimelineClip[] = validShots.map((shot, index) => {
      const audioResult = audioResults[index];
      const duration = audioResult.duration;
      const startTime = currentTime;

      const fadeIn = options?.transition !== 'cut' && index > 0 ? transitionDuration : 0;
      const fadeOut =
        options?.transition !== 'cut' && index < validShots.length - 1 ? transitionDuration : 0;

      currentTime += duration;

      return {
        type: 'image' as const,
        source: shot.imageUrl!,
        startTime,
        duration,
        fadeIn,
        fadeOut,
      };
    });

    const audioTracks: AudioTrack[] = [];
    for (let i = 0; i < audioResults.length; i++) {
      const result = audioResults[i];
      if (result.path) {
        audioTracks.push({
          source: result.path,
          startTime: videoClips[i].startTime,
          duration: result.duration,
          volume: 1.0,
        });
      }
    }

    const tempVideoPath = `/tmp/storyboard-preview-${Date.now()}.mp4`;
    await composeTimeline(videoClips, audioTracks, tempVideoPath, config);

    if (options?.includeText) {
      await this.addTextOverlay(tempVideoPath, outputPath, validShots, videoClips);
    } else {
      const { rename } = await import('fs/promises');
      await rename(tempVideoPath, outputPath);
    }

    console.log(`Storyboard preview exported to: ${outputPath}`);
  }

  /**
   * 添加文本覆盖层到视频
   */
  private async addTextOverlay(
    videoPath: string,
    outputPath: string,
    shots: Shot[],
    clips: TimelineClip[]
  ): Promise<void> {
    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execAsync = promisify(exec);
    const { unlink } = await import('fs/promises');

    try {
      const textFilters: string[] = [];

      shots.forEach((shot, index) => {
        if (!shot.shotType || !shot.movement) return;

        const clip = clips[index];
        const startTime = clip.startTime;
        const endTime = startTime + clip.duration;

        const shotTypeText = this.getShotTypeText(shot.shotType);
        const movementText = this.getMovementText(shot.movement);
        const text = `镜头 ${index + 1}: ${shotTypeText} | ${movementText}`;

        textFilters.push(
          `drawtext=text='${text}':fontfile=/System/Library/Fonts/Helvetica.ttc:fontsize=24:fontcolor=white:x=(w-text_w)/2:y=50:enable='between(t,${startTime},${endTime})'`
        );
      });

      const vfFilter = textFilters.join(',');
      const command = `ffmpeg -y -i "${videoPath}" -vf "${vfFilter}" -c:a copy "${outputPath}"`;

      await execAsync(command);

      await unlink(videoPath).catch(() => {});
    } catch (error) {
      console.error('Failed to add text overlay:', error);
      const { copyFile } = await import('fs/promises');
      await copyFile(videoPath, outputPath);
    }
  }

  /**
   * 获取镜头类型的中文文本
   */
  private getShotTypeText(shotType: string): string {
    const typeMap: Record<string, string> = {
      EXTREME_WIDE: '超远景',
      WIDE: '全景',
      FULL: '全身',
      MEDIUM: '中景',
      CLOSE_UP: '特写',
      EXTREME_CLOSE: '大特写',
      全景: '全景',
      中景: '中景',
      特写: '特写',
      大特写: '大特写',
    };
    return typeMap[shotType] || shotType;
  }

  /**
   * 获取运镜方式的中文文本
   */
  private getMovementText(movement: string): string {
    const movementMap: Record<string, string> = {
      static: '固定',
      pan: '摇镜',
      tilt: '倾斜',
      zoom: '推拉',
      dolly: '移动',
      tracking: '跟拍',
      crane: '升降',
      固定: '固定',
      摇镜: '摇镜',
      推拉: '推拉',
    };
    return movementMap[movement] || movement;
  }

  // ============ 辅助方法 ============

  private getShotCountFromDensity(density: 'sparse' | 'medium' | 'dense'): number {
    switch (density) {
      case 'dense':
        return 15;
      case 'medium':
        return 8;
      case 'sparse':
        return 4;
      default:
        return 5;
    }
  }

  private groupShotsIntoScenes(shots: any[], chapterNumber?: number): SceneAnalysis['scenes'] {
    // 根据镜头信息生成场景
    // 如果有多个镜头且地点不同，可以分组创建多个场景
    const scenes: SceneAnalysis['scenes'] = [];

    // 提取场景信息
    const locations = new Set<string>();
    const descriptions: string[] = [];
    const characters: string[] = [];

    shots.forEach((shot) => {
      if (shot.location) locations.add(shot.location);
      if (shot.description) descriptions.push(shot.description);
      if (shot.characters) {
        if (Array.isArray(shot.characters)) {
          characters.push(...shot.characters);
        } else {
          characters.push(shot.characters);
        }
      }
    });

    // 生成场景标题（使用第一个有意义的地点或描述）
    const sceneTitle =
      locations.size > 0
        ? Array.from(locations)[0]
        : descriptions[0]?.substring(0, 20) || `场景${chapterNumber || 1}`;

    scenes.push({
      id: `scene-${chapterNumber || 0}-${Date.now()}`,
      chapterNumber,
      description: descriptions.join('\n\n') || shots[0]?.description || '',
      location: Array.from(locations).join(',') || shots[0]?.location || '未知',
      timeOfDay: shots[0]?.timeOfDay || '白天',
      mood: shots[0]?.mood || '平静',
      characters: [...new Set(characters)],
      suggestedShots: shots.length,
    });

    return scenes;
  }

  private determineShotType(
    index: number,
    total: number,
    config: StoryboardConfig
  ): ShotConfig['shotType'] {
    // 简单模式：开始用全景，中间用中景，结束用特写
    if (index === 0) return 'wide';
    if (index === total - 1) return 'close-up';
    if (config.cameraStyle === 'cinematic') {
      const cinematicTypes: ShotConfig['shotType'][] = [
        'wide',
        'medium',
        'close-up',
        'tracking',
        'overhead',
      ];
      return cinematicTypes[index % cinematicTypes.length];
    }
    return 'medium';
  }

  private determineMovement(
    index: number,
    total: number,
    config: StoryboardConfig
  ): ShotConfig['movement'] {
    if (config.cameraStyle === 'static') return 'static';
    if (config.cameraStyle === 'cinematic') {
      const cinematicMoves: ShotConfig['movement'][] = [
        'static',
        'pan',
        'tilt',
        'dolly',
        'tracking',
      ];
      return cinematicMoves[index % cinematicMoves.length];
    }
    return index % 2 === 0 ? 'static' : 'pan';
  }

  private determineDuration(index: number, total: number): number {
    // 镜头时长在3-8秒之间变化
    return 3 + (index % 5);
  }

  private determineAngle(shotType: ShotConfig['shotType']): string {
    const angleMap = {
      wide: '平视',
      medium: '平视',
      'close-up': '平视',
      'extreme-close-up': '平视',
      overhead: '俯视',
      tracking: '平视',
    };
    return angleMap[shotType] || '平视';
  }

  private getWidth(aspectRatio: string): number {
    const map: Record<string, number> = { '16:9': 1920, '9:16': 1080, '4:3': 1440, '1:1': 1080 };
    return map[aspectRatio] || 1920;
  }

  private getHeight(aspectRatio: string): number {
    const map: Record<string, number> = { '16:9': 1080, '9:16': 1920, '4:3': 1080, '1:1': 1080 };
    return map[aspectRatio] || 1080;
  }
}

// ============ 默认实例 ============

export const storyboardGenerator = new StoryboardGenerator();

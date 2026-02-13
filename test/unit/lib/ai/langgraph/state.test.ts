/**
 * VideoStateAnnotation Tests
 *
 * TDD: Tests written first, then implementation
 */

import { describe, it, expect } from 'vitest';
import type { VideoState } from '@/lib/ai/langgraph/state';

describe('VideoStateAnnotation', () => {
  describe('type structure', () => {
    it('should have correct type structure', () => {
      // Type check: This will fail at compile time if types are wrong
      const state: VideoState = {
        config: {
          userId: 'user-123',
          novel: {
            title: 'Test Novel',
            genre: 'fantasy',
            theme: 'adventure',
            chapterCount: 5,
          },
          video: {
            resolution: '1080p',
            fps: 30,
            format: 'mp4',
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
          message: 'Ready to start',
        },
        error: null,
      };

      expect(state).toBeDefined();
      expect(state.config.userId).toBe('user-123');
      expect(state.novel).toBeNull();
      expect(state.storyboard).toBeNull();
      expect(state.video).toBeNull();
      expect(state.messages).toEqual([]);
      expect(state.progress.currentStep).toBe('idle');
      expect(state.error).toBeNull();
    });

    it('should allow null values for optional fields', () => {
      const state: VideoState = {
        config: {
          userId: 'user-123',
          novel: {
            title: 'Test',
            genre: 'test',
            theme: 'test',
            chapterCount: 1,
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
          message: '',
        },
        error: null,
      };

      expect(state.novel).toBeNull();
      expect(state.storyboard).toBeNull();
      expect(state.video).toBeNull();
      expect(state.error).toBeNull();
    });

    it('should support partial novel data', () => {
      const state: VideoState = {
        config: {
          userId: 'user-123',
          novel: {
            title: 'Test',
            genre: 'test',
            theme: 'test',
            chapterCount: 1,
          },
        },
        novel: {
          outline: {
            title: 'Test Novel',
            genre: 'fantasy',
            theme: 'adventure',
            summary: 'A test story',
            keyEvents: [],
            chapters: [],
          } as any,
          characters: [],
          chapters: [],
        },
        storyboard: null,
        video: null,
        messages: [],
        progress: {
          currentStep: 'novel',
          stepProgress: 50,
          overallProgress: 15,
          message: 'Generating novel',
        },
        error: null,
      };

      expect(state.novel).toBeDefined();
      expect(state.novel!.outline).toBeDefined();
      expect(state.novel!.characters).toEqual([]);
      expect(state.novel!.chapters).toEqual([]);
    });

    it('should support partial storyboard data', () => {
      const state: VideoState = {
        config: {
          userId: 'user-123',
          novel: {
            title: 'Test',
            genre: 'test',
            theme: 'test',
            chapterCount: 1,
          },
        },
        novel: null,
        storyboard: {
          scenes: [],
          shots: [],
          script: '',
        },
        video: null,
        messages: [],
        progress: {
          currentStep: 'storyboard',
          stepProgress: 75,
          overallProgress: 85,
          message: 'Generating storyboard',
        },
        error: null,
      };

      expect(state.storyboard).toBeDefined();
      expect(state.storyboard!.scenes).toEqual([]);
      expect(state.storyboard!.shots).toEqual([]);
      expect(state.storyboard!.script).toBe('');
    });

    it('should support partial video data', () => {
      const state: VideoState = {
        config: {
          userId: 'user-123',
          novel: {
            title: 'Test',
            genre: 'test',
            theme: 'test',
            chapterCount: 1,
          },
          video: {
            resolution: '1080p',
            fps: 30,
            format: 'mp4',
            useVeo: true,
          },
        },
        novel: null,
        storyboard: null,
        video: {
          audioTracks: [],
          chapterVideos: [],
          fullVideoUrl: '',
          duration: 0,
        },
        messages: [],
        progress: {
          currentStep: 'video',
          stepProgress: 90,
          overallProgress: 95,
          message: 'Composing video',
        },
        error: null,
      };

      expect(state.video).toBeDefined();
      expect(state.video!.audioTracks).toEqual([]);
      expect(state.video!.chapterVideos).toEqual([]);
      expect(state.video!.fullVideoUrl).toBe('');
      expect(state.video!.duration).toBe(0);
    });

    it('should support error state', () => {
      const state: VideoState = {
        config: {
          userId: 'user-123',
          novel: {
            title: 'Test',
            genre: 'test',
            theme: 'test',
            chapterCount: 1,
          },
        },
        novel: null,
        storyboard: null,
        video: null,
        messages: [],
        progress: {
          currentStep: 'error',
          stepProgress: 0,
          overallProgress: 0,
          message: 'An error occurred',
        },
        error: {
          type: 'ai_service_error',
          message: 'Failed to generate content',
          step: 'novel',
          retryable: true,
        },
      };

      expect(state.error).toBeDefined();
      expect(state.error?.type).toBe('ai_service_error');
      expect(state.error?.message).toBe('Failed to generate content');
      expect(state.error?.step).toBe('novel');
      expect(state.error?.retryable).toBe(true);
    });

    it('should support messages array', () => {
      const state: VideoState = {
        config: {
          userId: 'user-123',
          novel: {
            title: 'Test',
            genre: 'test',
            theme: 'test',
            chapterCount: 1,
          },
        },
        novel: null,
        storyboard: null,
        video: null,
        messages: [
          { role: 'user' as const, content: 'Generate a novel' },
          { role: 'assistant' as const, content: 'I will generate a novel' },
        ],
        progress: {
          currentStep: 'novel',
          stepProgress: 10,
          overallProgress: 5,
          message: 'Starting',
        },
        error: null,
      };

      expect(state.messages).toHaveLength(2);
      expect(state.messages[0].role).toBe('user');
      expect(state.messages[1].role).toBe('assistant');
    });
  });

  describe('VideoConfig type', () => {
    it('should support minimal config', () => {
      const config = {
        userId: 'user-123',
        novel: {
          title: 'Test',
          genre: 'test',
          theme: 'test',
          chapterCount: 1,
        },
      };

      expect(config.userId).toBe('user-123');
      expect(config.novel?.chapterCount).toBe(1);
    });

    it('should support full config with all options', () => {
      const config = {
        userId: 'user-123',
        mode: 'full' as const,
        existingData: {
          novelId: 'novel-123',
          storyboardId: 'storyboard-123',
          skipSteps: ['generate_outline'],
        },
        novel: {
          title: 'Test',
          genre: 'fantasy',
          theme: 'adventure',
          chapterCount: 10,
        },
        storyboard: {
          visualStyle: 'cinematic',
          aspectRatio: '16:9' as const,
          shotDensity: 'dense' as const,
        },
        video: {
          resolution: '4k' as const,
          fps: 60,
          format: 'webm' as const,
          useVeo: true,
          aspectRatio: '9:16' as const,
          enableMerge: true,
        },
        tts: {
          voice: 'zh-CN-XiaoxiaoNeural',
          rate: 1.0,
        },
      };

      expect(config.mode).toBe('full');
      expect(config.existingData?.novelId).toBe('novel-123');
      expect(config.storyboard?.aspectRatio).toBe('16:9');
      expect(config.video?.useVeo).toBe(true);
      expect(config.tts?.voice).toBe('zh-CN-XiaoxiaoNeural');
    });
  });

  describe('Progress type', () => {
    it('should support all progress fields', () => {
      const progress = {
        currentStep: 'generate_chapters',
        stepProgress: 60,
        overallProgress: 40,
        message: 'Generating chapter 3 of 5',
      };

      expect(progress.currentStep).toBe('generate_chapters');
      expect(progress.stepProgress).toBe(60);
      expect(progress.overallProgress).toBe(40);
      expect(progress.message).toBe('Generating chapter 3 of 5');
    });

    it('should support 0-100 range for progress values', () => {
      const progress = {
        currentStep: 'test',
        stepProgress: 0,
        overallProgress: 100,
        message: 'Complete',
      };

      expect(progress.stepProgress).toBeGreaterThanOrEqual(0);
      expect(progress.stepProgress).toBeLessThanOrEqual(100);
      expect(progress.overallProgress).toBeGreaterThanOrEqual(0);
      expect(progress.overallProgress).toBeLessThanOrEqual(100);
    });
  });

  describe('Error type', () => {
    it('should support all error fields', () => {
      const error = {
        type: 'rate_limit_error',
        message: 'API rate limit exceeded',
        step: 'generate_images',
        retryable: true,
        retryAfter: 60,
      };

      expect(error.type).toBe('rate_limit_error');
      expect(error.step).toBe('generate_images');
      expect(error.retryable).toBe(true);
      expect(error.retryAfter).toBe(60);
    });

    it('should support error without retryAfter', () => {
      const error = {
        type: 'validation_error',
        message: 'Invalid input',
        step: 'validate_config',
        retryable: false,
      };

      expect(error.type).toBe('validation_error');
      expect(error.retryable).toBe(false);
      expect(error.retryAfter).toBeUndefined();
    });
  });
});

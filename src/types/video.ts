/**
 * Video-related type definitions
 *
 * Base types (Video) are re-exported from Prisma-generated types.
 * Helper types for video composition are defined here.
 */

import type { Video as PrismaVideo, VideoStatus } from '@/generated/prisma';

// Re-export Prisma types for convenience
export type { Video as PrismaVideo, VideoStatus };

// For backward compatibility, also export as Video
export type Video = PrismaVideo;

/**
 * Audio track definition for video timeline
 */
export interface AudioTrack {
  id: string;
  type: 'voice' | 'music' | 'sfx';
  url: string;
  duration: number;
  volume: number;
  startTime: number;
  fadeIn?: number;
  fadeOut?: number;
}

/**
 * Timed shot for video composition (not stored in database)
 */
export interface TimedShot {
  shotId: string;
  imageUrl: string;
  startTime: number;
  duration: number;
  transition?: TransitionEffect;
  effects?: VisualEffect[];
}

/**
 * Transition effect definition
 */
export interface TransitionEffect {
  type: 'fade' | 'dissolve' | 'wipe' | 'slide' | 'zoom';
  duration: number;
  direction?: 'left' | 'right' | 'up' | 'down';
}

/**
 * Visual effect definition
 */
export interface VisualEffect {
  type: 'filter' | 'animation' | 'transform';
  params: Record<string, any>;
}

/**
 * TTS configuration (text-to-speech)
 */
export interface TTSConfig {
  engine: 'edge-tts' | 'pyttsx3' | 'coqui' | 'bark';
  voice?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
}

/**
 * TTS result
 */
export interface TTSResult {
  audioPath: string;
  duration: number;
  wordCount: number;
  estimatedTime: number;
}

/**
 * Storyboard-related type definitions
 *
 * Base types (Storyboard, Scene, Shot) are re-exported from Prisma-generated types.
 * Helper types and enums not in Prisma are defined here.
 */

import type {
  Storyboard as PrismaStoryboard,
  Scene as PrismaScene,
  Shot as PrismaShot,
  StoryboardStatus,
} from '@/generated/prisma';

// Re-export Prisma types for convenience
export type {
  Storyboard as PrismaStoryboard,
  Scene as PrismaScene,
  Shot as PrismaShot,
  StoryboardStatus,
};

// For backward compatibility, also export as Storyboard, Scene, Shot
export type Storyboard = PrismaStoryboard;
export type Scene = PrismaScene;
export type Shot = PrismaShot;

/**
 * Shot type enumeration (not in Prisma schema)
 */
export enum ShotType {
  EXTREME_WIDE = 'EXTREME_WIDE',
  WIDE = 'WIDE',
  FULL = 'FULL',
  MEDIUM = 'MEDIUM',
  CLOSE_UP = 'CLOSE_UP',
  EXTREME_CLOSE = 'EXTREME_CLOSE',
}

/**
 * Scene analysis result (returned by Gemini AI, not stored in database)
 */
export interface SceneAnalysisResult {
  scenes: AnalyzedScene[];
  overallMood?: string;
  mainCharacters?: string[];
  locations?: string[];
}

/**
 * Analyzed scene data (from AI, not stored in database)
 */
export interface AnalyzedScene {
  id: string;
  chapterNumber?: number;
  startIndex?: number;
  endIndex?: number;
  text?: string;
  location: string;
  timeOfDay: string;
  mood: SceneMood | string;
  characters: string[];
  actions: string[];
  dialogue: string[];
  narrative: string;
  suggestedShots?: number;
}

/**
 * Scene mood enumeration (used by AI, not stored in database)
 */
export type SceneMood =
  | 'tense'
  | 'relaxed'
  | 'romantic'
  | 'mysterious'
  | 'melancholic'
  | 'joyful'
  | 'dramatic'
  | 'peaceful';

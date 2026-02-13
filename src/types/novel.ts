/**
 * Novel-related type definitions
 *
 * Base types (Novel, Chapter, Character, Outline) are re-exported from Prisma-generated types.
 * Helper types and JSON field interfaces are defined here for type safety.
 */

import type {
  Novel,
  Chapter,
  Character as PrismaCharacter,
  Outline as PrismaOutline,
  NovelStatus,
  ChapterStatus,
} from '@/generated/prisma';

// Re-export Prisma types for convenience
export type {
  Novel,
  Chapter,
  Character as PrismaCharacter,
  Outline as PrismaOutline,
  NovelStatus,
  ChapterStatus,
};

// For backward compatibility, also export as Character
export type Character = PrismaCharacter;

// For backward compatibility, also export as Outline
export type Outline = PrismaOutline;

/**
 * Helper types for JSON fields in Prisma schema
 * Note: These are not directly compatible with Prisma's JsonValue type.
 * Use type assertions when accessing JSON fields: `data as ChapterOutline`
 */

/**
 * Character avatar URLs structure (stored in Character.avatarUrls as JSON)
 */
export interface CharacterAvatarUrls {
  front?: string;
  side?: string;
  back?: string;
  expressions?: {
    neutral?: string;
    happy?: string;
    sad?: string;
    angry?: string;
    surprised?: string;
  };
}

/**
 * Chapter outline structure (stored in Outline.chapters as JSON)
 */
export interface ChapterOutline {
  number: number;
  title: string;
  summary: string;
  keyEvents: string[];
  characters: string[];
  location: string;
  emotionalArc: string;
  wordCountTarget: number;
  notes?: string;
}

/**
 * Creation memory for tracking story state (used by LangChain)
 */
export interface CreationMemory {
  characters: CharacterMemory[];
  plotPoints: string[];
  foreshadowing: Foreshadowing[];
  worldFacts: string[];
}

/**
 * Character memory entry (used by LangChain)
 */
export interface CharacterMemory {
  id: string;
  name: string;
  traits: string[];
  currentState?: string;
  appearances: number;
}

/**
 * Foreshadowing tracking (used by LangChain)
 */
export interface Foreshadowing {
  id: string;
  content: string;
  status: 'planted' | 'hinted' | 'revealed' | 'resolved';
}

/**
 * Chapter outline structure (stored in Outline.chapters as JSON)
 */
export interface ChapterOutline {
  number: number;
  title: string;
  summary: string;
  keyEvents: string[];
  characters: string[];
  location: string;
  emotionalArc: string;
  wordCountTarget: number;
  notes?: string;
}

/**
 * Creation memory for tracking story state (used by LangChain)
 */
export interface CreationMemory {
  characters: CharacterMemory[];
  plotPoints: string[];
  foreshadowing: Foreshadowing[];
  worldFacts: string[];
}

/**
 * Character memory entry (used by LangChain)
 */
export interface CharacterMemory {
  id: string;
  name: string;
  traits: string[];
  currentState?: string;
  appearances: number;
}

/**
 * Foreshadowing tracking (used by LangChain)
 */
export interface Foreshadowing {
  id: string;
  content: string;
  status: 'planted' | 'hinted' | 'revealed' | 'resolved';
}

/**
 * Creation memory for tracking story state (used by LangChain)
 */
export interface CreationMemory {
  characters: CharacterMemory[];
  plotPoints: string[];
  foreshadowing: Foreshadowing[];
  worldFacts: string[];
}

/**
 * Character memory entry (used by LangChain)
 */
export interface CharacterMemory {
  id: string;
  name: string;
  traits: string[];
  currentState?: string;
  appearances: number;
}

/**
 * Foreshadowing tracking (used by LangChain)
 */
export interface Foreshadowing {
  id: string;
  content: string;
  status: 'planted' | 'hinted' | 'revealed' | 'resolved';
}

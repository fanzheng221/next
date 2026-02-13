
import type { Storyboard, Scene, Shot } from '@/types/storyboard';
import type { VideoState } from '@/lib/ai/langgraph/state';

/**
 * Maps Prisma Storyboard data to VideoState Storyboard format
 */
export function mapPrismaStoryboardToState(
  prismaStoryboard: any, // Using any here because the Prisma types might be complex with relations
  prismaScenes: any[],
  prismaShots: any[]
): VideoState['storyboard'] {
  if (!prismaStoryboard) return null;

  // Map Scenes
  const scenes: Scene[] = prismaScenes.map(scene => ({
    id: scene.id,
    chapterId: scene.chapterId,
    sceneNumber: scene.sceneNumber,
    title: scene.title,
    description: scene.description,
    location: scene.location,
    timeOfDay: scene.timeOfDay,
    mood: scene.mood,
    novelId: scene.novelId,
    // Add other fields if necessary, matching the Scene interface
  }));

  // Map Shots
  const shots: Shot[] = prismaShots.map(shot => ({
    id: shot.id,
    sceneId: shot.sceneId,
    shotNumber: shot.shotNumber,
    shotType: shot.shotType,
    angle: shot.angle,
    movement: shot.movement,
    duration: shot.duration,
    description: shot.description,
    dialogue: shot.dialogue,
    audioPrompt: shot.audioPrompt,
    imagePrompt: shot.imagePrompt,
    imageUrl: shot.imageUrl,
    // Add other fields if necessary, matching the Shot interface
  }));

  return {
    scenes,
    shots,
    script: '', // Prisma might not store the raw script, or we might need to fetch it if it exists
  };
}

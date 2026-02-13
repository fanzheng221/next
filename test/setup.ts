import { vi } from 'vitest';
import '@testing-library/jest-dom';

// Set all required environment variables for testing
process.env.ZHIPUAI_API_KEY = 'test-api-key';
process.env.GEMINI_API_KEY = 'test-api-key';
process.env.GOOGLE_API_KEY = 'test-api-key';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.RESEND_API_KEY = 're_test_12345';
process.env.NEXTAUTH_SECRET = 'test-secret-key';
process.env.NEXTAUTH_URL = 'http://localhost:3000';
process.env.AUTH_GOOGLE_ID = 'google-test-id';
process.env.AUTH_GOOGLE_SECRET = 'google-test-secret';
process.env.AUTH_GITHUB_ID = 'github-test-id';
process.env.AUTH_GITHUB_SECRET = 'github-test-secret';

// Mock ZhipuAI API
vi.mock('@/lib/ai/zhipuai/client', () => ({
  generateText: vi.fn().mockImplementation(async (messages: any[]) => {
    const lastMessage = messages[messages.length - 1];
    const content = lastMessage?.content || '';

    if (content.includes('大纲') || content.includes('小说') || content.includes('novel')) {
      return JSON.stringify({
        summary: '这是一个关于勇气与成长的奇幻故事',
        theme: '成长与自我发现',
        worldBuilding: '一个充满魔法元素的奇幻世界',
        chapters: [
          {
            number:1,
            title: '第一章：命运的召唤',
            summary: '主人公在平凡的生活中遭遇突发事件，命运的齿轮开始转动',
            keyEvents: ['突发事件', '觉醒'],
            characters: ['主角', '导师'],
            location: '平凡的小镇',
            emotionalArc: '从平静到震惊',
            wordCountTarget: 3000,
          },
        ],
        conflicts: ['善与恶的对抗', '内心的成长挣扎'],
      });
    }

    if (content.includes('人物') || content.includes('character')) {
      return JSON.stringify([
        {
          name: '林风',
          role: 'protagonist',
          appearance: '身材高大，面容英俊，眼中闪烁着坚毅的光芒',
          personality: '勇敢、正义、富有同情心，但有时过于冲动',
          background: '出生在一个平凡的小镇，十八岁时因为一个神秘的梦而踏上冒险之路',
        },
      ]);
    }

    if (content.includes('章节') || content.includes('chapter')) {
      return '这是一个充满戏剧性的章节开头，读者立刻被吸引进入故事的世界。'.repeat(20);
    }

    if (content.includes('场景') || content.includes('scene')) {
      return JSON.stringify({
        scenes: [
          {
            id: 'scene-1-1',
            location: '小镇广场',
            timeOfDay: 'morning',
            mood: 'hopeful',
            characters: ['林风'],
            narrative: '林风站在小镇广场上，看着升起的太阳。',
            suggestedShots: 5,
          },
        ],
      });
    }

    if (content.includes('镜头') || content.includes('shot')) {
      return JSON.stringify({
        shots: [
          {
            shotNumber: 1,
            shotType: 'WIDE',
            angle: 'eye-level',
            movement: 'static',
            duration: 4,
            description: '全景展示小镇广场的全貌',
            sceneId: 'scene-1-1',
          },
          {
            shotNumber: 2,
            shotType: 'MEDIUM',
            angle: 'eye-level',
            movement: 'pan',
            duration: 3,
            description: '中景展示主角的面部表情',
            sceneId: 'scene-1-1',
          },
          {
            shotNumber: 3,
            shotType: 'CLOSE_UP',
            angle: 'low-angle',
            movement: 'push-in',
            duration: 3,
            description: '特写展示主角眼神中的坚定',
            sceneId: 'scene-1-1',
          },
          {
            shotNumber: 4,
            shotType: 'EXTREME_WIDE',
            angle: 'high-angle',
            movement: 'crane',
            duration: 5,
            description: '超远景展示整个小镇的景象',
            sceneId: 'scene-1-1',
          },
        ],
      });
    }

    if (content.includes('提示词') || content.includes('prompt')) {
      return JSON.stringify({
        positive_prompt: 'cinematic wide shot, detailed landscape, dramatic lighting, 8K',
        negative_prompt: 'blurry, low quality, distorted',
      });
    }

    return '默认AI响应';
  }),
}));

// Mock Gemini API
vi.mock('@/lib/ai/gemini/client', () => ({
  generateText: vi.fn().mockResolvedValue('这是Gemini生成的文本。'),
  generateImage: vi.fn().mockResolvedValue({
    success: true,
    image: Buffer.from('mock-image-data'),
    imageUrl: '/generated-images/test-image.png',
  }),
}));

// Mock TTS Service
vi.mock('@/lib/tts', () => ({
  ttsService: {
    synthesize: vi.fn().mockResolvedValue({
      success: true,
      url: '/generated-audio/test-audio.mp3',
      duration: 60,
      path: '/tmp/test-audio.mp3'
    }),
    estimateDuration: vi.fn().mockReturnValue(60),
    generateBuffer: vi.fn().mockResolvedValue(Buffer.from('mock-audio')),
  },
  estimateDuration: vi.fn().mockReturnValue(60),
  CHINESE_VOICES: [
    { id: 'zh-CN-XiaoxiaoNeural', name: '晓晓', locale: 'zh-CN', gender: 'Female' },
    { id: 'zh-CN-YunxiNeural', name: '云希', locale: 'zh-CN', gender: 'Male' }
  ],
}));

// Mock FFmpeg Client
vi.mock('@/lib/ffmpeg/client', () => ({
  createVideoFromImages: vi.fn().mockResolvedValue('/output/test-video.mp4'),
  composeTimeline: vi.fn().mockResolvedValue('/output/final-video.mp4'),
  mergeAudio: vi.fn().mockResolvedValue('/output/video-with-audio.mp4'),
  getVideoInfo: vi.fn().mockResolvedValue({
    duration: 30,
    width: 1920,
    height: 1080,
    fps: 24,
    codec: 'h264',
  }),
  addSubtitles: vi.fn().mockResolvedValue('/output/video-with-subtitles.mp4'),
}));

// Mock @/lib/ai/index
vi.mock('@/lib/ai/index', () => ({
  aiService: {
    generateNovelOutline: vi.fn().mockResolvedValue({
      summary: '测试大纲',
      worldBuilding: '测试世界观',
      conflicts: [],
      chapters: [],
    }),
    generateCharacters: vi.fn().mockResolvedValue([]),
    generateChapters: vi.fn().mockResolvedValue([]),
    generateStoryboard: vi.fn().mockResolvedValue({
      scenes: [],
      shots: [],
    }),
    generateVideo: vi.fn().mockResolvedValue({
      url: '/generated-videos/test.mp4',
      duration: 10,
    }),
    generateText: vi.fn().mockResolvedValue('生成的文本'),
    generateChapterContent: vi.fn().mockResolvedValue('生成的章节内容'),
    analyzeChapterScenes: vi.fn().mockResolvedValue({
      scenes: [
        {
          id: 'scene-1-1',
          location: '小镇广场',
          timeOfDay: 'morning',
          mood: 'hopeful',
          characters: ['林风'],
          narrative: '林风站在小镇广场上，看着升起的太阳。',
          suggestedShots: 5,
        },
      ],
    }),
    generateShotsForScene: vi.fn().mockResolvedValue({
      shots: [
        {
          shotNumber: 1,
          shotType: 'WIDE',
          angle: 'eye-level',
          movement: 'static',
          duration: 4,
          description: '全景展示小镇广场的全貌',
          sceneId: 'scene-1-1',
        },
      ]}),
    generateShotPrompt: vi.fn().mockResolvedValue({
      positive_prompt: 'cinematic wide shot, detailed landscape, dramatic lighting, 8K',
      negative_prompt: 'blurry, low quality, distorted',
    }),
    generateImage: vi.fn().mockResolvedValue({
      success: true,
      image: Buffer.from('mock-image-data'),
      imageUrl: '/generated-images/test-image.png',
    }),
    generateNovel: vi.fn().mockImplementation(async (input: any) => {
      const outline = {
        summary: '测试大纲',
        worldBuilding: '测试世界观',
        conflicts: [],
        chapters: [{ number: 1, title: '第一章', summary: '摘要' }],
      };
      const characters = [{ name: '主角', role: 'protagonist', appearance: '外貌', personality: '性格' }];
      const chapters = [{ number: 1, title: '第一章', content: '第一章内容' }];
      return {
        outline,
        characters,
        chapters,
      };
    }),
    checkCharacterConsistency: vi.fn().mockResolvedValue(
      JSON.stringify({
        overallScore: 8,
        differences: [],
      })
    ),
    polishContent: vi.fn().mockImplementation(async (content: string) => {
      return (
        content
          .replace(/,/g, '，')
          .replace(/\./g, '。')
          .split('。')
          .map((s: string) => s.trim())
          .filter((s: string) => s)
          .join('。') + '。'
      );
    }),
  },
}));

// Mock next-auth to avoid module resolution issues in tests
vi.mock('next-auth', () => ({
  default: vi.fn(),
  NextAuth: vi.fn(),
}));

// Mock @/lib/auth to avoid next-auth dependency
vi.mock('@/lib/auth', () => ({
  auth: vi.fn().mockResolvedValue({
    user: { id: 'test-user', email: 'test@example.com' },
  }),
  signIn: vi.fn(),
  signOut: vi.fn(),
  handlers: {
    GET: vi.fn(),
    POST: vi.fn(),
  },
}));

/**
 * Test Mock Helper Functions
 *
 * Utility functions for managing test mocks
 */

const getMockedAI = () => {
  try {
    return require('@/lib/ai/index').aiService;
  } catch {
    const aiService = {
      generateNovelOutline: vi.fn(),
      generateCharacters: vi.fn(),
      generateChapterContent: vi.fn(),
      analyzeChapterScenes: vi.fn(),
      generateShotsForScene: vi.fn(),
      generateShotPrompt: vi.fn(),
      generateImage: vi.fn(),
    };
    return aiService;
  }
};

const getMockedTTS = () => {
  try {
    return require('@/lib/ffmpeg/tts');
  } catch {
    return { synthesize: vi.fn(), estimateDuration: vi.fn() };
  }
};

const getMockedFFmpeg = () => {
  try {
    return require('@/lib/ffmpeg/client');
  } catch {
    return { createVideoFromImages: vi.fn(), composeTimeline: vi.fn(), mergeAudio: vi.fn() };
  }
};

/**
 * Reset all AI service mocks to their default state
 */
export function resetAIServiceMocks() {
  const aiService = getMockedAI();

  Object.keys(aiService).forEach((method) => {
    if (typeof (aiService as any)[method] === 'function') {
      (aiService as any)[method].mockClear();
    }
  });
}

export function resetTTSMocks() {
  const ttsService = getMockedTTS();

  Object.keys(ttsService).forEach((method) => {
    if (typeof (ttsService as any)[method] === 'function') {
      (ttsService as any)[method].mockClear();
    }
  });
}

export function resetFFmpegMocks() {
  const ffmpegClient = getMockedFFmpeg();

  Object.keys(ffmpegClient).forEach((method) => {
    if (typeof (ffmpegClient as any)[method] === 'function') {
      (ffmpegClient as any)[method].mockClear();
    }
  });
}

/**
 * Reset all mocks to their default state
 */
export function resetAllMocks() {
  vi.clearAllMocks();
  resetAIServiceMocks();
  resetTTSMocks();
  resetFFmpegMocks();
}

/**
 * Setup mock with custom implementation
 */
export function setupMock(
  service: 'ai' | 'tts' | 'ffmpeg',
  method: string,
  implementation: any
): void {
  if (service === 'ai') {
    const aiService = getMockedAI();
    if (aiService && method in aiService) {
      (aiService as any)[method].mockImplementation(implementation);
    }
  } else if (service === 'tts') {
    const ttsService = getMockedTTS();
    if (method === 'synthesize') {
      ttsService.synthesize.mockImplementation(implementation);
    } else if (method === 'estimateDuration') {
      ttsService.estimateDuration.mockImplementation(implementation);
    }
  } else if (service === 'ffmpeg') {
    const ffmpegClient = getMockedFFmpeg();
    if (ffmpegClient && method in ffmpegClient) {
      (ffmpegClient as any)[method].mockImplementation(implementation);
    }
  }
}

// ============ LangChain Mocks for LangGraph ============
// Mock LangChain novel tools to avoid actual LLM API calls

vi.mock('@/lib/ai/langchain/tools/novel-tools', () => ({
  generateOutline: vi.fn().mockResolvedValue({
    summary: '测试小说大纲摘要',
    worldBuilding: '测试世界观设定',
    conflicts: ['正邪对立', '主角成长'],
    chapters: [
      {
        number: 1,
        title: '第一章：开始',
        summary: '故事开始',
        keyEvents: ['事件1', '事件2'],
        characters: ['主角', '配角'],
        location: '起始地点',
        emotionalArc: '平静到紧张',
      },
      {
        number: 2,
        title: '第二章：发展',
        summary: '故事发展',
        keyEvents: ['事件3'],
        characters: ['主角'],
        location: '新地点',
        emotionalArc: '紧张到高潮',
      },
    ],
  }),
  generateCharacters: vi.fn().mockResolvedValue([
    {
      name: '主角',
      role: 'protagonist',
      appearance: '英俊潇洒',
      personality: '勇敢善良',
      background: '出身平凡',
      abilities: '特殊能力',
    },
    {
      name: '导师',
      role: 'supporting',
      appearance: '智慧长者',
      personality: '温和睿智',
      background: '隐退的高手',
    },
    {
      name: '反派',
      role: 'antagonist',
      appearance: '阴鸷',
      personality: '狡诈残忍',
      background: '神秘组织',
    },
  ]),
  generateChapter: vi.fn().mockResolvedValue('这是测试章节内容。'.repeat(50)),
  polishContent: vi.fn().mockResolvedValue('这是润色后的测试内容。'),
  generateAndParseOutline: vi.fn().mockImplementation(async (input: any) => ({
    summary: '测试小说大纲摘要',
    worldBuilding: '测试世界观设定',
    conflicts: ['正邪对立', '主角成长'],
    chapters: [
      {
        number: 1,
        title: '第一章：开始',
        summary: '故事开始',
        keyEvents: ['事件1', '事件2'],
        characters: ['主角', '配角'],
        location: '起始地点',
        emotionalArc: '平静到紧张',
      },
    ],
  })),
  generateChapters: vi.fn().mockResolvedValue(['第一章内容', '第二章内容']),
}));

// Mock LangChain storyboard tools
vi.mock('@/lib/ai/langchain/tools/storyboard-tools', () => ({
  analyzeChapter: vi.fn().mockResolvedValue({
    scenes: [
      {
        id: 'scene-1-1',
        location: '小镇广场',
        timeOfDay: 'day',
        mood: 'hopeful',
        characters: ['主角'],
        narrative: '主角站在广场上，准备开始冒险。',
        suggestedShots: 4,
      },
    ],
  }),
  generateShots: vi.fn().mockResolvedValue({
    shots: [
      {
        id: 'shot-1',
        shotType: 'wide',
        angle: 'eye-level',
        movement: 'static',
        duration: 4,
        description: '全景展示广场',
        subject: '主角',
        cameraPosition: 'center',
        sceneId: 'scene-1-1',
      },
      {
        id: 'shot-2',
        shotType: 'medium',
        angle: 'low-angle',
        movement: 'push-in',
        duration: 3,
        description: '中景展示主角',
        subject: '主角',
        cameraPosition: 'front',
        sceneId: 'scene-1-1',
      },
    ],
  }),
  generateImagePrompt: vi.fn().mockResolvedValue(
    'cinematic wide shot, detailed landscape, dramatic lighting, 8K'
  ),
  analyzeAndGenerateShots: vi.fn().mockResolvedValue({
    scenes: [],
    shots: [],
  }),
}));

// Mock LangChain video tools
vi.mock('@/lib/ai/langchain/tools/video-tools', () => ({
  generateImagePrompt: vi.fn().mockResolvedValue({
    positive: 'cinematic wide shot, detailed landscape, dramatic lighting, 8K',
    negative: 'blurry, low quality, distorted',
  }),
}));

// Mock LangChain chains
vi.mock('@/lib/ai/langchain/chains/novel-chain', () => ({
  generateNovel: vi.fn().mockResolvedValue({
    outline: {
      summary: '测试大纲',
      worldBuilding: '测试世界',
      conflicts: [],
      chapters: [],
    },
    characters: [],
    chapters: [],
  }),
}));

vi.mock('@/lib/ai/langchain/chains/storyboard-chain', () => ({
  generateStoryboard: vi.fn().mockResolvedValue({
    scenes: [],
    shots: [],
  }),
}));

vi.mock('@/lib/ai/langchain/chains/video-chain', () => ({
  generateVideo: vi.fn().mockResolvedValue({
    url: '/test-video.mp4',
    duration: 10,
  }),
}));

// Mock LangChain models to avoid actual API calls
vi.mock('@/lib/ai/langchain/models/zhipuai', () => ({
  createZhipuChat: vi.fn().mockReturnValue({
    invoke: vi.fn().mockResolvedValue(JSON.stringify({
      summary: '测试响应',
      data: 'mock data',
    })),
    stream: vi.fn().mockReturnValue(async function* () {
      yield 'test';
    }),
  }),
  zhipuChat: vi.fn().mockReturnValue({
    invoke: vi.fn().mockResolvedValue('test response'),
  }),
}));

vi.mock('@/lib/ai/langchain/models/gemini', () => ({
  createGeminiChat: vi.fn().mockReturnValue({
    invoke: vi.fn().mockResolvedValue('test response from gemini'),
    stream: vi.fn().mockReturnValue(async function* () {
      yield 'test';
    }),
  }),
  geminiFlash: vi.fn().mockReturnValue({
    invoke: vi.fn().mockResolvedValue('test response'),
  }),
}));

# LangGraph 多代理架构迁移计划

<!--
  WHAT: 从现有函数式 LangChain 架构迁移到 LangGraph 状态图架构
  WHY: LangGraph 提供更好的状态管理、断点续传、条件路由和并行执行能力
  WHEN: 2026-02-10 开始，预计 4-6 周完成
-->

## 目录

1. [架构分析](#架构分析)
2. [LangGraph 优势](#langgraph-优势)
3. [目标架构设计](#目标架构设计)
4. [迁移计划](#迁移计划)
5. [实现细节](#实现细节)
6. [风险与缓解](#风险与缓解)

---

## 架构分析

### 当前架构 (Phase 9 完成)

```
┌─────────────────────────────────────────────────────────────┐
│                    当前函数式架构                             │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  WorkflowEngine (800+ 行)                                     │
│    ├── WorkflowOrchestrator (状态机 + 检查点)                 │
│    ├── WorkflowExecutor (步骤执行)                            │
│    └── WorkflowManager (实例管理)                             │
│                                                               │
│  LangChain Chains (函数式组合)                                │
│    ├── NovelChain (RunnableSequence)                         │
│    ├── StoryboardChain (RunnableSequence)                    │
│    └── VideoChain (RunnableSequence)                         │
│                                                               │
│  数据流:                                                       │
│    User → API → Engine → Executor → Chain → AI Service       │
│              ↓                                                │
│         Database (状态持久化)                                  │
│              ↑                                                │
│         Frontend (轮询)                                        │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### 当前架构的问题

| 问题 | 影响 | 严重性 |
|------|------|--------|
| 状态分散 | result, progress, checkpoint 各自独立 | HIGH |
| 进度报告混乱 | reportProgress 散落在各处 | MEDIUM |
| 错误处理复杂 | 重试、中断、恢复逻辑混杂 | HIGH |
| 链式调用困难 | 步骤间依赖需手动传递参数 | MEDIUM |
| 并行执行困难 | 批量图像生成需手动管理 | MEDIUM |
| 条件路由有限 | 只能基于 completedSteps 判断 | MEDIUM |
| Agent 集成困难 | 无法使用 LangChain Agent 能力 | HIGH |

---

## LangGraph 优势

### 核心特性

| 特性 | 当前方案 | LangGraph | 收益 |
|------|----------|-----------|------|
| **状态管理** | 手动管理 | Annotation 定义，自动合并 | -40% 代码 |
| **检查点** | 手动保存/恢复 | 内置 Checkpointer | -60% 代码 |
| **条件路由** | if/else 分支 | addConditionalEdges | +3x 灵活性 |
| **并行执行** | Promise.all | addParallelEdges | +50% 性能 |
| **流式输出** | 手动轮询 | stream() 原生支持 | 实时进度 |
| **Agent 集成** | 手动实现 | createReactAgent 原生 | 一行代码 |
| **可视化** | 无 | Mermaid 图导出 | 调试效率 +100% |
| **LangSmith** | 部分支持 | 完整追踪 | 全链路监控 |

### 代码对比

#### 当前方案 (状态管理)
```typescript
// 800+ 行手动状态管理
class WorkflowOrchestrator {
  private result: WorkflowResult = {}
  private progress: WorkflowProgress = {}
  private checkpoint: WorkflowCheckpoint = {}

  async saveCheckpoint() {
    // 手动合并状态
    const merged = {
      result: { ...this.result, ...newResult },
      progress: { ...this.progress, ...newProgress },
    }
    await db.workflowExecution.update({ data: merged })
  }

  async restoreFromDatabase(dbProgress: any) {
    // 手动恢复每个字段
    this.result = dbProgress.result || {}
    this.progress = { ...dbProgress.progress }
    this.checkpoint = dbProgress.checkpoint || {}
  }
}
```

#### LangGraph 方案
```typescript
// 10 行定义状态
import { Annotation } from "@langchain/langgraph";

const StateAnnotation = Annotation.Root({
  novel: Annotation<NovelOutput>(),
  storyboard: Annotation<StoryboardOutput>(),
  video: Annotation<VideoOutput>(),
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),  // 自动合并
    default: () => [],
  }),
});

// 自动检查点 (一行配置)
const app = workflow.compile({
  checkpointer: new PostgresCheckpointer(),
});
```

---

## 目标架构设计

### LangGraph 状态图（含 TTS 配音）

```
                    ┌─────────────────────────────────────────┐
                    │              START                       │
                    └─────────────────────────────────────────┘
                                       │
                                       ▼
                    ┌─────────────────────────────────────────┐
                    │         validate_config_agent           │
                    │  (验证配置 + 设置默认值)                   │
                    └─────────────────────────────────────────┘
                                       │
                              ┌────────┴────────┐
                              │                 │
                        缺少配置?           配置完整?
                              │                 │
                              ▼                 ▼
                        ┌──────────┐    ┌─────────────────┐
                        │   END    │    │ novel_agent     │
                        │ (错误)    │    │ (生成大纲+人物)  │
                        └──────────┘    └─────────────────┘
                                                 │
                                                 ▼
                              ┌─────────────────────────────────┐
                              │        chapters_agent             │
                              │     (逐章生成内容)                 │
                              └─────────────────────────────────┘
                                                 │
                              ┌────────────────┴────────────────┐
                              │                                  │
                         单章生成?                           全章生成?
                              │                                  │
                              ▼                                  ▼
                    ┌──────────────────┐              ┌──────────────────┐
                    │  chapters_agent  │              │ chapters_agent   │
                    │  (单章模式)        │              │  (批量模式)        │
                    └──────────────────┘              └──────────────────┘
                              │                                  │
                              └────────────────┬─────────────────┘
                                                │
                                                ▼
                              ┌─────────────────────────────────┐
                              │     analyze_scenes_agent          │
                              │  (分析场景 + 并行生成图像)          │
                              └─────────────────────────────────┘
                                                │
                              ┌────────────────┴────────────────┐
                              │                                  │
                         图像已存在?                        需要生成?
                              │                                  │
                              ▼                                  ▼
                    ┌──────────────────┐              ┌──────────────────┐
                    │ storyboard_agent │              │ images_agent     │
                    │ (跳过图像生成)     │              │ (并行生成图像)     │
                    └──────────────────┘              └──────────────────┘
                              │                                  │
                              └────────────────┬─────────────────┘
                                                │
                                                ▼
                              ┌─────────────────────────────────┐
                              │       storyboard_agent           │
                              │      (生成分镜脚本)                │
                              └─────────────────────────────────┘
                                                │
                                                ▼
                              ┌─────────────────────────────────┐
                              │      generate_audio_agent          │
                              │    (TTS 配音：Edge TTS)            │
                              └─────────────────────────────────┘
                                                │
                              ┌────────────────┴────────────────┐
                              │                                  │
                         使用 Veo?                          使用 FFmpeg?
                              │                                  │
                              ▼                                  ▼
                    ┌──────────────────┐              ┌──────────────────┐
                    │  veo_video_agent │              │ ffmpeg_agent     │
                    │  (AI视频生成)      │              │ (视频合成+配音)    │
                    └──────────────────┘              └──────────────────┘
                              │                                  │
                              └────────────────┬─────────────────┘
                                                │
                                                ▼
                              ┌─────────────────────────────────┐
                              │            END                   │
                              └─────────────────────────────────┘
```

### 核心状态定义

```typescript
import { Annotation } from "@langchain/langgraph";

/**
 * 全局状态 - 所有代理共享
 */
const VideoStateAnnotation = Annotation.Root({
  // === 输入配置 ===
  config: Annotation<WorkflowConfig>({
    reducer: (current, next) => next ?? current,  // 不允许部分更新
    default: () => ({}),
  }),

  // === 小说数据 ===
  novel: Annotation<{
    outline: Outline
    characters: Character[]
    chapters: Chapter[]
  }>({
    reducer: (current, next) => ({ ...current, ...next }),  // 深度合并
    default: () => null,
  }),

  // === 分镜数据 ===
  storyboard: Annotation<{
    scenes: Scene[]
    shots: Shot[]
    script: string
  }>({
    reducer: (current, next) => ({ ...current, ...next }),
    default: () => null,
  }),

  // === 视频数据 ===
  video: Annotation<{
    audioTracks: AudioTrack[]
    chapterVideos: ChapterVideo[]
    fullVideoUrl: string
    duration: number
  }>({
    reducer: (current, next) => ({ ...current, ...next }),
    default: () => null,
  }),

  // === 消息历史 (Agent 专用) ===
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),  // 追加消息
    default: () => [],
  }),

  // === 进度追踪 ===
  progress: Annotation<{
    currentStep: string
    stepProgress: number  // 0-100
    overallProgress: number  // 0-100
    message: string
  }>({
    reducer: (current, next) => ({ ...current, ...next }),
    default: () => ({ currentStep: 'idle', stepProgress: 0, overallProgress: 0, message: '' }),
  }),

  // === 错误状态 ===
  error: Annotation<{
    type: string
    message: string
    step: string
    retryable: boolean
  }>({
    reducer: (current, next) => next ?? current,
    default: () => null,
  }),
});

export type VideoState = typeof VideoStateAnnotation.State;
```

### Agent 节点定义

```typescript
/**
 * 1. 验证配置 Agent
 */
const validateConfigAgent = createReactAgent({
  llm: zhipuFlash,
  tools: [],
  stateModifier: async (state: VideoState) => {
    // 设置默认配置
    const config = {
      ...state.config,
      novel: {
        chapterCount: state.config.novel?.chapterCount || 5,
      },
      video: {
        resolution: state.config.video?.resolution || '1080p',
        useVeo: state.config.video?.useVeo ?? true,
      },
    };

    return {
      config,
      progress: {
        currentStep: 'validate_config',
        overallProgress: 0,
        message: '配置验证完成',
      },
    };
  },
});

/**
 * 2. 小说生成 Agent (大纲 + 人物)
 */
const novelAgent = createReactAgent({
  llm: zhipuAir,
  tools: [
    generateOutlineTool,
    generateCharactersTool,
  ],
  stateModifier: async (state: VideoState) => {
    const outline = await generateOutlineTool.invoke(state.config.novel);
    const characters = await generateCharactersTool.invoke({
      genre: state.config.novel.genre,
      count: outline.mainCharacters.length,
    });

    return {
      novel: {
        outline,
        characters,
        chapters: [],
      },
      progress: {
        currentStep: 'novel',
        overallProgress: 15,
        message: '小说大纲和人物生成完成',
      },
    };
  },
});

/**
 * 3. 章节生成 Agent (支持并行)
 */
const chaptersAgent = createReactAgent({
  llm: zhipuAir,
  tools: [generateChapterTool],
  stateModifier: async (state: VideoState) => {
    const { novel, config } = state;

    // 并行生成所有章节
    const chapters = await Promise.all(
      novel.outline.chapters.map((chapterInfo, index) =>
        generateChapterTool.invoke({
          chapterNumber: index + 1,
          chapterInfo,
          characters: novel.characters,
          previousContext: index === 0 ? '' : novel.chapters[index - 1]?.content,
        })
      )
    );

    return {
      novel: {
        ...state.novel,
        chapters,
      },
      progress: {
        currentStep: 'chapters',
        overallProgress: 55,
        message: `完成 ${chapters.length} 章内容生成`,
      },
    };
  },
});

/**
 * 4. 场景分析 Agent
 */
const analyzeScenesAgent = createReactAgent({
  llm: gemini2Flash,
  tools: [analyzeSceneTool],
  stateModifier: async (state: VideoState) => {
    const { novel } = state;

    // 并行分析所有章节场景
    const scenes = await Promise.all(
      novel.chapters.map(chapter =>
        analyzeSceneTool.invoke({
          chapterContent: chapter.content,
          chapterNumber: chapter.number,
        })
      )
    ).then(results => results.flat());

    return {
      storyboard: {
        scenes,
        shots: [],
        script: '',
      },
      progress: {
        currentStep: 'analyze_scenes',
        overallProgress: 65,
        message: `分析出 ${scenes.length} 个场景`,
      },
    };
  },
});

/**
 * 5. 图像生成 Agent (并行)
 */
const imagesAgent = createReactAgent({
  llm: gemini2Flash,
  tools: [generateImageTool],
  stateModifier: async (state: VideoState) => {
    const { storyboard } = state;

    // 为每个场景生成图像 (并行，控制并发数)
    const scenesWithImages = await generateImagesForScenes({
      scenes: storyboard.scenes,
      concurrency: 3,  // 同时最多 3 个图像生成请求
    });

    return {
      storyboard: {
        ...state.storyboard,
        scenes: scenesWithImages,
      },
      progress: {
        currentStep: 'images',
        overallProgress: 85,
        message: `生成了 ${scenesWithImages.flatMap(s => s.imageUrls).length} 张图像`,
      },
    };
  },
});

/**
 * 6. 分镜脚本 Agent
 */
const storyboardAgent = createReactAgent({
  llm: gemini2Flash,
  tools: [generateShotsTool],
  stateModifier: async (state: VideoState) => {
    const { storyboard, novel } = state;

    // 为每个场景规划镜头
    const shots = await generateShotsForScenes({
      scenes: storyboard.scenes,
      visualStyle: state.config.storyboard.visualStyle,
      characters: novel.characters,
    });

    return {
      storyboard: {
        ...state.storyboard,
        shots,
      },
      progress: {
        currentStep: 'storyboard',
        overallProgress: 80,
        message: `规划了 ${shots.length} 个镜头`,
      },
    };
  },
});

/**
 * 7. TTS 配音 Agent（使用 Edge TTS）
 */
const generateAudioAgent = createReactAgent({
  llm: null,  // TTS 不需要 LLM
  tools: [],
  stateModifier: async (state: VideoState) => {
    const { novel, config } = state;

    // 使用 Edge TTS 为每章生成音频
    const audioTracks: AudioTrack[] = await Promise.all(
      novel.chapters.map(async (chapter) => {
        const audioResult = await ttsService.synthesize({
          text: chapter.content,
          voice: config.tts?.voice || 'zh-CN-XiaoxiaoNeural',
          rate: config.tts?.rate || 1.0,
          filename: `chapter-${chapter.number}`,
        });

        return {
          chapterNumber: chapter.number,
          url: audioResult.url,
          duration: audioResult.duration,
          voice: config.tts?.voice || 'zh-CN-XiaoxiaoNeural',
        };
      })
    );

    return {
      video: {
        audioTracks,
      },
      progress: {
        currentStep: 'audio',
        overallProgress: 90,
        message: `完成 ${audioTracks.length} 章配音生成`,
      },
    };
  },
});

/**
 * 8. Veo 视频生成 Agent（含音频合并）
 */
const veoVideoAgent = createReactAgent({
  llm: gemini2Flash,  // 用于构建视频描述
  tools: [veoService.generateVideoWithReferencesAndWait],
  stateModifier: async (state: VideoState) => {
    const { storyboard, novel, video, config } = state;

    // 按章节分组 shots
    const chapterGroups = groupShotsByChapter(storyboard.shots);

    // 并行生成每章视频
    const chapterVideos = await Promise.all(
      chapterGroups.map(async (group) => {
        const referenceImages = prepareReferenceImages(group, novel.characters);
        return await veoService.generateVideoWithReferencesAndWait({
          prompt: buildVeoPrompt(group.shots[0], group.scenes[0]),
          referenceImages,
          config: config.video,
        });
      })
    );

    // Veo 生成的视频需要单独合并音频
    const chapterVideosWithAudio = await Promise.all(
      chapterVideos.map(async (chapterVideo) => {
        const audioTrack = video.audioTracks?.find(
          track => track.chapterNumber === chapterVideo.chapterNumber
        );
        if (audioTrack) {
          return await mergeAudioToVideo(chapterVideo.url, audioTrack.url);
        }
        return chapterVideo;
      })
    );

    // 可选：合并为完整视频
    let fullVideoUrl = null;
    if (config.video.enableMerge) {
      fullVideoUrl = await mergeChapterVideos(chapterVideosWithAudio);
    }

    return {
      video: {
        ...state.video,
        chapterVideos: chapterVideosWithAudio,
        fullVideoUrl,
        duration: chapterVideosWithAudio.reduce((sum, v) => sum + v.duration, 0),
      },
      progress: {
        currentStep: 'video',
        overallProgress: 100,
        message: '视频生成完成',
      },
    };
  },
});

/**
 * 9. FFmpeg 视频合成 Agent（含音频合并）
 */
const veoVideoAgent = createReactAgent({
  llm: gemini2Flash,  // 用于构建视频描述
  tools: [veoService.generateVideoWithReferencesAndWait],
  stateModifier: async (state: VideoState) => {
    const { storyboard, novel, config } = state;

    // 按章节分组 shots
    const chapterGroups = groupShotsByChapter(storyboard.shots);

    // 并行生成每章视频
    const chapterVideos = await Promise.all(
      chapterGroups.map(async (group) => {
        const referenceImages = prepareReferenceImages(group, novel.characters);
        return await veoService.generateVideoWithReferencesAndWait({
          prompt: buildVeoPrompt(group.shots[0], group.scenes[0]),
          referenceImages,
          config: config.video,
        });
      })
    );

    // 可选：合并为完整视频
    let fullVideoUrl = null;
    if (config.video.enableMerge) {
      fullVideoUrl = await mergeChapterVideos(chapterVideos);
    }

    return {
      video: {
        chapterVideos,
        fullVideoUrl,
        duration: chapterVideos.reduce((sum, v) => sum + v.duration, 0),
      },
      progress: {
        currentStep: 'video',
        overallProgress: 100,
        message: '视频生成完成',
      },
    };
  },
});

/**
 * 9. FFmpeg 视频合成 Agent（含音频合并）
 */
const ffmpegAgent = createReactAgent({
  llm: null,  // 无需 LLM
  tools: [],
  stateModifier: async (state: VideoState) => {
    const { storyboard, video, config } = state;

    // 使用 FFmpeg 合成视频（图像序列 + 音频轨道）
    const videoResult = await composeVideoWithFFmpeg({
      shots: storyboard.shots,
      scenes: storyboard.scenes,
      audioTracks: video.audioTracks || [],  // 添加 TTS 生成的音频
      config: config.video,
    });

    return {
      video: {
        ...state.video,
        url: videoResult.url,
        outputPath: videoResult.outputPath,
        duration: videoResult.duration,
      },
      progress: {
        currentStep: 'video',
        overallProgress: 100,
        message: '视频合成完成',
      },
    };
  },
});
```

### 条件路由函数

```typescript
/**
 * 路由: 配置验证后决定下一步
 */
function routeAfterValidate(state: VideoState): 'novel' | typeof END {
  if (state.error) return END;
  return 'novel';
}

/**
 * 路由: 小说生成后决定章节模式
 */
function routeAfterNovel(state: VideoState): 'single_chapter' | 'batch_chapters' {
  const chapterCount = state.novel?.outline?.chapters?.length || 0;
  return chapterCount === 1 ? 'single_chapter' : 'batch_chapters';
}

/**
 * 路由: 章节生成后检查是否需要图像
 */
function routeAfterChapters(state: VideoState): 'analyze_scenes' | 'skip_images' {
  // 检查是否已有图像
  const hasImages = state.storyboard?.scenes?.some(s => s.imageUrls?.length > 0);
  return hasImages ? 'skip_images' : 'analyze_scenes';
}

/**
 * 路由: 选择视频生成方式
 */
function routeAfterStoryboard(state: VideoState): 'veo_video' | 'ffmpeg_video' {
  return state.config.video?.useVeo ? 'veo_video' : 'ffmpeg_video';
}

/**
 * 路由: 错误处理
 */
function routeOnError(state: VideoState): 'retry' | typeof END {
  return state.error?.retryable ? 'retry' : END;
}
```

### 工作流构建

```typescript
import { StateGraph, START, END } from "@langchain/langgraph";

/**
 * 构建完整工作流（含 TTS 配音）
 */
export function createVideoWorkflow() {
  const workflow = new StateGraph(VideoStateAnnotation)

    // === 添加节点 ===
    .addNode("validate_config", validateConfigAgent)
    .addNode("novel", novelAgent)
    .addNode("chapters", chaptersAgent)
    .addNode("analyze_scenes", analyzeScenesAgent)
    .addNode("images", imagesAgent)
    .addNode("storyboard", storyboardAgent)
    .addNode("generate_audio", generateAudioAgent)  // 新增：TTS 配音节点
    .addNode("veo_video", veoVideoAgent)
    .addNode("ffmpeg_video", ffmpegAgent)
    .addNode("error_handler", handleErrors)

    // === 添加边 (流程控制) ===
    .addEdge(START, "validate_config")
    .addConditionalEdges("validate_config", routeAfterValidate)
    .addEdge("novel", "chapters")
    .addEdge("chapters", "analyze_scenes")
    .addEdge("analyze_scenes", "images")
    .addEdge("images", "storyboard")
    .addEdge("storyboard", "generate_audio")  // 分镜后生成音频
    .addConditionalEdges("generate_audio", routeAfterStoryboard)  // 音频生成后选择视频方式
    .addEdge("veo_video", END)
    .addEdge("ffmpeg_video", END);

  // === 编译 (添加检查点) ===
  return workflow.compile({
    checkpointer: new PostgresCheckpointer({
      connectionString: process.env.DATABASE_URL,
    }),
    interruptBefore: ["storyboard"],  // 在分镜前暂停，允许人工审核
  });
}
```

---

## 迁移计划

### Phase 1: 基础设施 (1 周)

| 任务 | 描述 | 输出 |
|------|------|------|
| 安装依赖 | `@langchain/langgraph`, `@langchain/persist-Postgres` | package.json |
| 状态定义 | 创建 VideoStateAnnotation | `src/lib/ai/langgraph/state.ts` |
| 检查点配置 | 配置 PostgresCheckpointer | `src/lib/ai/langgraph/checkpoint.ts` |
| 工具迁移 | 将现有 tools 转换为 LangGraph tools | `src/lib/ai/langgraph/tools/` |

**验收标准**:
- [ ] 可以创建简单的 StateGraph
- [ ] 检查点可以保存/恢复到数据库
- [ ] 工具可以在 Agent 中使用

### Phase 2: 核心 Agent 实现 (1.5 周)

| 任务 | 描述 | 输出 |
|------|------|------|
| Novel Agent | 验证配置 + 生成大纲 + 生成人物 | `src/lib/ai/langgraph/agents/novel.ts` |
| Chapters Agent | 串行/并行章节生成 | `src/lib/ai/langgraph/agents/chapters.ts` |
| Scenes Agent | 场景分析 + 图像生成 | `src/lib/ai/langgraph/agents/scenes.ts` |
| Storyboard Agent | 分镜脚本生成 | `src/lib/ai/langgraph/agents/storyboard.ts` |
| **Audio Agent** | **TTS 配音生成（Edge TTS）** | **`src/lib/ai/langgraph/agents/audio.ts`** |
| Video Agents | Veo + FFmpeg 两种模式（含音频合并） | `src/lib/ai/langgraph/agents/video.ts` |

**验收标准**:
- [ ] 每个 Agent 可以独立运行
- [ ] Agent 状态正确合并
- [ ] 进度回调正常工作

### Phase 3: 工作流编排 (1 周)

| 任务 | 描述 | 输出 |
|------|------|------|
| 条件路由 | 实现所有 route 函数 | `src/lib/ai/langgraph/routes.ts` |
| 工作流构建 | 组装完整 StateGraph | `src/lib/ai/langgraph/workflow.ts` |
| 流式输出 | 实现 stream() 进度推送 | `src/lib/ai/langgraph/streaming.ts` |
| 错误处理 | 重试 + 恢复机制 | `src/lib/ai/langgraph/errors.ts` |

**验收标准**:
- [ ] 完整工作流可以从头到尾执行
- [ ] 流式输出实时更新前端
- [ ] 错误可以正确重试

### Phase 4: API 集成 (1 周)

| 任务 | 描述 | 输出 |
|------|------|------|
| API 路由 | 新的 `/api/workflows/langgraph` 端点 | `src/app/api/workflows/langgraph/` |
| 前端适配 | 更新 useWorkflowPolling 支持新格式 | `src/hooks/use-workflow-langgraph.ts` |
| 兼容层 | 保持旧 API 可用，逐步迁移 | `src/modules/workflow/compat.ts` |
| 测试 | 端到端测试新工作流 | `test/e2e/langgraph-workflow.test.ts` |

**验收标准**:
- [ ] 前端可以启动新的 LangGraph 工作流
- [ ] 轮询获取实时进度
- [ ] 断点续传正常工作

### Phase 5: 优化与监控 (0.5 周)

| 任务 | 描述 | 输出 |
|------|------|------|
| LangSmith 集成 | 配置完整追踪 | 环境变量 + config |
| 并行优化 | 图像生成、章节生成并行处理 | 性能基准测试 |
| 可视化 | 导出工作流 Mermaid 图 | `docs/workflow-diagram.md` |
| 文档更新 | 更新 ARCHITECTURE.md | 文档 |

**验收标准**:
- [ ] LangSmith 可以追踪每个 Agent 调用
- [ ] 并行处理提升性能 30%+
- [ ] 工作流图正确显示所有节点

---

## 实现细节

### 目录结构

```
src/lib/ai/langgraph/
├── index.ts                    # 统一导出
├── state.ts                    # VideoStateAnnotation 定义
├── checkpoint.ts               # PostgresCheckpointer 配置
├── workflow.ts                 # createVideoWorkflow() 主入口
├── routes.ts                   # 条件路由函数
├── streaming.ts                # 流式输出处理
├── errors.ts                   # 错误处理逻辑
├── agents/                     # Agent 节点定义
│   ├── index.ts
│   ├── validate.ts             # validateConfigAgent
│   ├── novel.ts                # novelAgent
│   ├── chapters.ts             # chaptersAgent
│   ├── scenes.ts               # analyzeScenesAgent
│   ├── storyboard.ts           # storyboardAgent
│   ├── audio.ts                # generateAudioAgent（TTS 配音）
│   └── video.ts                # veoVideoAgent + ffmpegAgent
├── tools/                      # LangGraph 工具 (复用现有)
│   └── ...                     # 从 langchain/tools 迁移
└── utils/                      # 辅助函数
    ├── progress.ts             # 进度计算
    ├── retry.ts                # 重试逻辑
    ├── merge.ts                # 状态合并
    └── tts.ts                  # TTS 工具函数
```

### 数据库迁移

```sql
-- 为 LangGraph 检查点创建专用表
CREATE TABLE IF NOT EXISTS langgraph_checkpoints (
  thread_id TEXT PRIMARY KEY,
  checkpoint_id TEXT NOT NULL,
  state JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_langgraph_checkpoints_thread_id ON langgraph_checkpoints(thread_id);
CREATE INDEX idx_langgraph_checkpoints_created_at ON langgraph_checkpoints(created_at DESC);
```

### 环境变量

```bash
# LangSmith (可选，用于追踪)
LANGCHAIN_TRACING_V2=true
LANGCHAIN_API_KEY=your-langsmith-key
LANGCHAIN_PROJECT=storyforge-ai

# LangGraph 检查点
LANGGRAPH_CHECKPOINT_TABLE=langgraph_checkpoints
```

---

## 风险与缓解

### 风险矩阵

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|----------|
| LangGraph API 不稳定 | MEDIUM | HIGH | 使用稳定版本，保留旧架构回退 |
| 性能回退 | LOW | MEDIUM | 基准测试，并行优化 |
| 状态迁移复杂 | HIGH | MEDIUM | 编写迁移脚本，逐步迁移 |
| 前端适配问题 | MEDIUM | LOW | 保持 API 兼容，渐进式迁移 |
| LangSmith 成本 | LOW | LOW | 开发环境禁用，按需启用 |

### 回滚计划

如果迁移遇到严重问题：

1. **保留旧代码**: 将 `src/modules/workflow/` 重命名为 `src/modules/workflow-legacy/`
2. **API 兼容层**: 新 API 内部调用旧代码
3. **特性开关**: `USE_LANGGRAPH=false` 切换回旧架构

```typescript
// src/app/api/workflow/route.ts
export async function POST(req: NextRequest) {
  const useLangGraph = process.env.USE_LANGGRAPH === 'true';

  if (useLangGraph) {
    return executeLanggraphWorkflow(req);
  } else {
    return executeLegacyWorkflow(req);
  }
}
```

---

## 性能预期

| 指标 | 当前架构 | LangGraph | 提升 |
|------|----------|-----------|------|
| 代码行数 | 800+ | ~200 | -75% |
| 状态管理 | 手动 | 自动 | -100% |
| 并行图像 | 顺序 | 并行 | +50% |
| 检查点恢复 | 手动 | 一行 | -90% |
| Agent 集成 | 无 | 原生 | NEW |
| 可视化 | 无 | Mermaid | NEW |
| 追踪 | 部分 | 完整 | +100% |

---

## 总结

LangGraph 多代理架构将显著简化代码，提升可维护性和可扩展性：

- **开发效率**: -50% 时间 (状态管理自动)
- **维护成本**: -40% (代码更少，逻辑更清晰)
- **性能**: +30% (并行处理优化)
- **功能**: Agent、可视化、追踪等新能力

迁移完成后，StoryForge AI 将具备：
1. 生产级的状态管理和检查点恢复
2. 灵活的条件路由和并行执行
3. 完整的 LangSmith 追踪和监控
4. 可视化的工作流图
5. 易于扩展的 Agent 架构

---

_文档版本: 1.0.0_
_创建日期: 2026-02-10_
_预计完成: 2026-03-17 (4-6 周)_

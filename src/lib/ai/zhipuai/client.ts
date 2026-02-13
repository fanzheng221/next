import { ZhipuAI } from 'zhipuai';

const apiKey = process.env.ZHIPUAI_API_KEY;

if (!apiKey) {
  throw new Error('ZHIPUAI_API_KEY is not defined');
}

export const zhipuai = new ZhipuAI({
  apiKey,
});

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type VisionMessage = {
  role: 'user';
  content: Array<{
    type: 'text' | 'image_url';
    text?: string;
    image_url?: {
      url: string;
    };
  }>;
};

// ============ 文本生成模型 ============
export async function generateText(
  messages: ChatMessage[],
  options?: {
    model?: string;
    temperature?: number;
    topP?: number;
    maxTokens?: number;
    stream?: boolean;
  }
) {
  try {
    const response = await zhipuai.chat.completions.create({
      model: options?.model || 'glm-4-flash',
      messages,
      temperature: options?.temperature || 0.7,
      top_p: options?.topP || 0.9,
      // 移除 max_tokens 限制，让模型输出完整内容
      // max_tokens: options?.maxTokens || 4096,
    });

    return response.choices[0].message.content;
  } catch (error: any) {
    if (error?.status === 400 && error?.code === '1214') {
      console.error('ZhipuAI API Error: Invalid messages parameter');
      console.error('Messages sent:', JSON.stringify(messages, null, 2));
      console.error('Error details:', error);
    } else {
      console.error('ZhipuAI API Error:', error);
    }
    throw error;
  }
}

export async function generateTextStream(
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  options?: {
    model?: string;
    temperature?: number;
    topP?: number;
    maxTokens?: number;
  }
) {
  try {
    const stream = await zhipuai.chat.completions.create({
      model: options?.model || 'glm-4-flash',
      messages,
      temperature: options?.temperature || 0.7,
      top_p: options?.topP || 0.9,
      // 移除 max_tokens 限制，让模型输出完整内容
      // max_tokens: options?.maxTokens || 4096,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        onChunk(content);
      }
    }
  } catch (error) {
    console.error('ZhipuAI Stream Error:', error);
    throw error;
  }
}

// ============ GLM-4V 视觉模型 ============
/**
 * GLM-4V - 视觉理解模型
 * 支持图像理解、场景分析、OCR等任务
 */
export async function analyzeImage(
  imageUrl: string,
  prompt: string,
  options?: {
    temperature?: number;
    topP?: number;
    maxTokens?: number;
  }
) {
  try {
    const message: VisionMessage = {
      role: 'user',
      content: [
        {
          type: 'image_url',
          image_url: {
            url: imageUrl,
          },
        },
        {
          type: 'text',
          text: prompt,
        },
      ],
    };

    const response = await zhipuai.chat.completions.create({
      model: 'glm-4v', // GLM-4V视觉模型
      messages: [message] as any, // 类型断言以避免类型错误
      temperature: options?.temperature || 0.7,
      top_p: options?.topP || 0.9,
      // 移除 max_tokens 限制，让模型输出完整内容
      // max_tokens: options?.maxTokens || 4096,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('GLM-4V API Error:', error);
    throw error;
  }
}

/**
 * 批量图像分析（用于分镜场景分析）
 */
export async function analyzeImages(
  images: Array<{ url: string; description?: string }>,
  prompt: string,
  options?: {
    temperature?: number;
    topP?: number;
    maxTokens?: number;
  }
) {
  try {
    const content: VisionMessage['content'] = [];

    // 添加所有图像
    for (const image of images) {
      content.push({
        type: 'image_url',
        image_url: {
          url: image.url,
        },
      });
      if (image.description) {
        content.push({
          type: 'text',
          text: `图像描述: ${image.description}`,
        });
      }
    }

    // 添加分析提示词
    content.push({
      type: 'text',
      text: prompt,
    });

    const response = await zhipuai.chat.completions.create({
      model: 'glm-4v',
      messages: [
        {
          role: 'user',
          content: content as any, // 类型断言以避免类型错误
        },
      ],
      temperature: options?.temperature || 0.7,
      top_p: options?.topP || 0.9,
      // 移除 max_tokens 限制，让模型输出完整内容
      // max_tokens: options?.maxTokens || 8192,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('GLM-4V Batch Analysis Error:', error);
    throw error;
  }
}

// ============ 小说生成专用函数 ============

/**
 * 生成小说大纲
 */
export async function generateOutline(params: {
  title: string;
  genre: string;
  theme: string;
  chapterCount: number;
}) {
  const messages: ChatMessage[] = [
    {
      role: 'system',
      content:
        '你是一位专业的小说编辑，擅长构建引人入胜的故事大纲。请根据用户提供的信息生成详细的小说大纲。',
    },
    {
      role: 'user',
      content: `请为以下小说创作大纲：
标题: ${params.title}
类型: ${params.genre}
主题: ${params.theme}
章节数: ${params.chapterCount}

请提供:
1. 故事简介 (200字以内)
2. 主要人物设定 (3-5个主要人物)
3. 章节大纲 (每章50字以内)

以JSON格式返回，包含 summary, characters, chapters 字段。`,
    },
  ];

  return generateText(messages, { model: 'glm-4-flash' });
}

/**
 * 生成章节内容
 * ✅ 修复：改进 prompt 以更好地利用大纲和人物设定
 */
export async function generateChapter(params: {
  outline: string;
  chapterTitle: string;
  chapterNumber: number;
  previousContext?: string;
  characters?: string[];
}) {
  // 尝试解析 outline JSON 以提取结构化信息
  let outlineData: any = {};
  try {
    outlineData = JSON.parse(params.outline);
  } catch (e) {
    // 如果解析失败，使用原始字符串
  }

  // 构建详细的人物信息
  const characterInfo =
    params.characters && params.characters.length > 0
      ? params.characters
          .map((char: any) => {
            if (typeof char === 'string') return char;
            return `${char.name}（${char.role}）：${char.personality || '未知性格'}。${char.background || ''}`;
          })
          .join('\n')
      : '未提供人物设定';

  // 构建章节大纲信息
  const summary = outlineData.summary || '（无章节摘要）';
  const keyEvents =
    outlineData.keyEvents && outlineData.keyEvents.length > 0
      ? outlineData.keyEvents.join(' → ')
      : '（无关键事件）';
  const location = outlineData.location || '（无场景信息）';
  const emotionalArc = outlineData.emotionalArc || '（无情感曲线）';

  const messages: ChatMessage[] = [
    {
      role: 'system',
      content: `你是一位获得过雨果奖的专业小说作家，擅长创作引人入胜的故事内容。

【写作原则】
1. **严格遵循大纲**：必须按照提供的大纲摘要和关键事件展开剧情，不得随意偏离
2. **人物性格一致**：严格按照人物设定进行描写，保持人物性格、语言风格的一致性
3. **场景细节丰富**：通过动作、对话、环境描写来展现场景，而非平铺直叙
4. **节奏紧凑**：每段对话、每个动作都应推动剧情发展，避免流水账
5. **承上启下**：与前文自然衔接，为后续章节埋下伏笔`,
    },
    {
      role: 'user',
      content: `请撰写以下章节：

## 章节大纲
- 标题：${params.chapterTitle}
- 章节：第 ${params.chapterNumber} 章
- 摘要：${summary}
- 关键事件链：${keyEvents}
- 场景：${location}
- 情感曲线：${emotionalArc}

## 人物设定
${characterInfo}

${params.previousContext ? `## 前情提要\n${params.previousContext.slice(-1000)}\n` : ''}

## 写作要求
请撰写 2000-3000 字的章节内容，要求：
1. **严格遵循大纲**：按照上述摘要和关键事件链展开剧情
2. **人物性格一致**：确保人物对话和行动符合其性格设定
3. **场景描写细腻**：通过细节描写营造氛围
4. **承上启下**：与上一章自然衔接，为下一章留下悬念

请直接开始撰写正文，不要有标题或额外说明：`,
    },
  ];

  return generateText(messages, {
    model: 'glm-4-air',
    temperature: 0.8, // 适当提高创造性，同时保持一致性
    maxTokens: 4000,
  });
}

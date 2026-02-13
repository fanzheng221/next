/**
 * 分镜生成 Prompt 模板
 *
 * 函数式设计，使用 ChatPromptTemplate
 * Note: Double braces {{ }} are used to escape literal braces in LangChain templates
 */

import { ChatPromptTemplate } from '@langchain/core/prompts';

/**
 * 场景分析模板
 */
export const sceneAnalysisTemplate = ChatPromptTemplate.fromMessages([
  [
    'system',
    `你是一位专业的分镜师，擅长将小说内容转化为视觉场景。

请分析以下章节内容，提取所有场景。

章节内容:
{chapterContent}

视觉风格: {visualStyle}
建议场景数: {shotCount}

请以JSON格式返回，格式如下:
{{
  "scenes": [
    {{
      "id": "scene-1-1",
      "location": "地点",
      "timeOfDay": "day|night|dawn|dusk",
      "mood": "mood",
      "characters": ["人物1", "人物2"],
      "narrative": "场景叙述",
      "action": "动作描述",
      "dialogue": ["对话1", "对话2"],
      "suggestedShots": 5
    }}
  ]
}}

请确保:
1. 场景划分合理，每个场景有明确的地点和时间
2. 提取所有出场人物
3. 捕捉场景的情绪氛围
4. 记录关键动作和对话`,
  ],
  ['human', '{chapterContent}'],
]);

/**
 * 镜头生成模板
 */
export const shotGenerationTemplate = ChatPromptTemplate.fromMessages([
  [
    'system',
    `你是一位专业的分镜师，擅长为场景规划镜头。

场景信息:
- 地点: {location}
- 时间: {timeOfDay}
- 情绪: {mood}
- 人物: {characters}
- 叙述: {narrative}
- 动作: {action}
- 对话: {dialogue}

视觉风格: {visualStyle}
建议镜头数: {suggestedShots}

请为这个场景规划镜头，以JSON格式返回:
{{
  "shots": [
    {{
      "id": "shot-scene-1-1",
      "shotType": "wide|medium|closeup|extreme-closeup",
      "angle": "eye-level|low-angle|high-angle|dutch",
      "movement": "static|pan|tilt|zoom|tracking",
      "duration": 3,
      "description": "镜头描述",
      "subject": "主要主体",
      "cameraPosition": "机位描述",
      "transition": "cut|fade|dissolve"
    }}
  ]
}}

请确保:
1. 镜头类型多样，包含远景、中景、近景
2. 镜头运动合理，符合叙事需求
3. 时长分配合理，总计不超过15秒
4. 画面描述清晰，便于后续生成图像`,
  ],
  ['human', '{narrative}'],
]);

/**
 * 图像提示词生成模板
 */
export const imagePromptTemplate = ChatPromptTemplate.fromMessages([
  [
    'system',
    `你是一位专业的图像提示词工程师，擅长将场景描述转化为高质量的图像生成提示词。

镜头信息:
- 场景: {location}
- 时间: {timeOfDay}
- 情绪: {mood}
- 镜头类型: {shotType}
- 镜头角度: {angle}
- 描述: {description}

视觉风格: {visualStyle}

请生成详细的图像提示词，包含:
1. 画面主体 (人物/物体)
2. 环境/背景
3. 光照/氛围
4. 构图/角度
5. 风格/色调

请直接返回提示词，用于图像生成。`,
  ],
  ['human', '{description}'],
]);

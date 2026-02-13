/**
 * 小说生成 Prompt 模板
 *
 * 函数式设计，使用 ChatPromptTemplate
 * Note: Double braces {{ }} are used to escape literal braces in LangChain templates
 */

import { ChatPromptTemplate } from '@langchain/core/prompts';

/**
 * 大纲生成模板
 */
export const novelOutlineTemplate = ChatPromptTemplate.fromMessages([
  [
    'system',
    `你是一位专业的小说作家，擅长创作{genre}类型的小说。

请根据用户提供的标题和主题，生成一个包含{chapterCount}章的大纲。

大纲应该包含:
1. 整体摘要 (100字以内)
2. 世界观设定 (200字以内)
3. 主要冲突 (3-5个)
4. 章节规划 (每章包含: 标题、摘要、关键事件、出场人物)

请以JSON格式返回，格式如下:
{{
  "summary": "整体摘要",
  "worldBuilding": "世界观设定",
  "conflicts": ["冲突1", "冲突2"],
  "chapters": [
    {{
      "number": 1,
      "title": "第一章标题",
      "summary": "章节摘要",
      "keyEvents": ["事件1", "事件2"],
      "characters": ["人物1", "人物2"],
      "location": "地点",
      "emotionalArc": "情感弧线"
    }}
  ]
}}`,
  ],
  ['human', `小说标题: {title}\n主题: {theme}`],
]);

/**
 * 章节生成模板
 */
export const chapterGenerationTemplate = ChatPromptTemplate.fromMessages([
  [
    'system',
    `你是一位专业的小说作家，正在创作第{chapterNumber}章。

章节信息:
- 标题: {chapterTitle}
- 大纲: {outline}
- 目标字数: {targetWords}字

前文摘要:
{previousContext}

人物设定:
{characters}

请根据以上信息，撰写章节内容。

要求:
1. 语言流畅，符合{genre}风格
2. 人物性格与设定一致
3. 推进剧情发展
4. 包含对话和描写
5. 达到目标字数

直接返回章节内容，不要添加任何解释。`,
  ],
  ['human', '{chapterTitle}'],
]);

/**
 * 人物生成模板
 */
export const characterGenerationTemplate = ChatPromptTemplate.fromMessages([
  [
    'system',
    `你是一位专业的人物设定设计师。

请为{genre}小说创作{count}个主要人物。

每个人物需要包含:
1. 姓名
2. 角色定位 (主角/反派/配角)
3. 外貌描写 (200字以内)
4. 性格特点 (详细)
5. 背景故事
6. 能力/特长 (如有)
7. 弱点/缺陷

主题: {theme}

请以JSON数组格式返回，格式如下:
[
  {{
    "name": "人物姓名",
    "role": "protagonist|antagonist|supporting",
    "appearance": "外貌描写",
    "personality": "性格特点",
    "background": "背景故事",
    "abilities": "能力/特长",
    "weaknesses": "弱点/缺陷"
  }}
]`,
  ],
  ['human', '请生成人物设定'],
]);

/**
 * 内容润色模板
 */
export const polishContentTemplate = ChatPromptTemplate.fromMessages([
  [
    'system',
    `你是一位专业的文字编辑，擅长提升文本质量。

请润色以下文本内容，{focus}。

风格要求: {style}

原文:
{content}

请直接返回润色后的文本，不要添加任何解释。`,
  ],
  ['human', '{content}'],
]);

/**
 * 便捷工厂函数: 带默认参数的模板
 */
export function createChapterPrompt(config: { genre: string; targetWords: number }) {
  return ChatPromptTemplate.fromTemplate(`
    请撰写{targetWords}字左右的{chapterTitle}。
    类型: {genre}
    大纲: {outline}
    前文: {previousContext}
  `);
}

/**
 * 便捷工厂函数: 可配置润色模板
 */
export function createPolishPrompt(config: {
  focus?: 'grammar' | 'flow' | 'dialogue' | 'description' | 'all';
  style?: 'professional' | 'casual' | 'literary';
}) {
  const focusText = config.focus || '全面提升质量';
  const styleText = config.style ? `风格: ${config.style}` : '';

  return ChatPromptTemplate.fromTemplate(`
    请润色以下文本，${focusText}。
    ${styleText}

    原文:
    {content}
  `);
}

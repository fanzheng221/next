/**
 * 大纲编辑器
 */

'use client'

import { Input, Field, FieldLabel, Button } from '@/components/ui'
import { Plus, Trash2 } from 'lucide-react'

interface OutlineEditorProps {
  data: any
  onChange: (data: any) => void
  readOnly?: boolean
}

export function OutlineEditor({ data, onChange, readOnly }: OutlineEditorProps) {
  const updateField = (field: string, value: any) => {
    onChange({ ...data, [field]: value })
  }

  const updateChapter = (index: number, field: string, value: any) => {
    const newChapters = [...data.chapters]
    newChapters[index] = { ...newChapters[index], [field]: value }
    onChange({ ...data, chapters: newChapters })
  }

  const addChapter = () => {
    const newChapter = {
      number: data.chapters.length + 1,
      title: '',
      summary: '',
      keyEvents: [],
      characters: [],
      location: '',
      emotionalArc: '',
      wordCountTarget: 2000,
      notes: '',
    }
    onChange({ ...data, chapters: [...data.chapters, newChapter] })
  }

  const removeChapter = (index: number) => {
    const newChapters = data.chapters.filter((_: any, i: number) => i !== index)
    // 重新编号
    newChapters.forEach((chapter: any, i: number) => {
      chapter.number = i + 1
    })
    onChange({ ...data, chapters: newChapters })
  }

  return (
    <div className="space-y-6">
      {/* 基本信息 */}
      <div className="space-y-4">
        <Field>
          <FieldLabel>摘要</FieldLabel>
          <textarea
            className="w-full px-3 py-2 border rounded-md min-h-[100px] bg-bg-primary border-border-primary text-text-primary"
            value={data.summary || ''}
            onChange={(e) => updateField('summary', e.target.value)}
            disabled={readOnly}
            placeholder="小说摘要"
          />
        </Field>

        <Field>
          <FieldLabel>主题</FieldLabel>
          <Input
            value={data.theme || ''}
            onChange={(e) => updateField('theme', e.target.value)}
            disabled={readOnly}
            placeholder="小说主题"
          />
        </Field>

        <Field>
          <FieldLabel>世界观设定（可选）</FieldLabel>
          <textarea
            className="w-full px-3 py-2 border rounded-md min-h-[80px] bg-bg-primary border-border-primary text-text-primary"
            value={data.worldBuilding || ''}
            onChange={(e) => updateField('worldBuilding', e.target.value)}
            disabled={readOnly}
            placeholder="世界观和背景设定"
          />
        </Field>
      </div>

      {/* 章节列表 */}
      <div className="border-t pt-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">章节大纲</h3>
          {!readOnly && (
            <Button onClick={addChapter} size="sm" variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              添加章节
            </Button>
          )}
        </div>

        <div className="space-y-4">
          {data.chapters?.map((chapter: any, index: number) => (
            <div key={index} className="border rounded-lg p-4 bg-bg-secondary">
              <div className="flex items-center justify-between mb-3">
                <span className="font-medium">第 {chapter.number} 章</span>
                {!readOnly && (
                  <Button
                    onClick={() => removeChapter(index)}
                    size="sm"
                    variant="ghost"
                    className="text-red-500 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              <div className="space-y-3">
                <Field>
                  <FieldLabel>标题</FieldLabel>
                  <Input
                    value={chapter.title || ''}
                    onChange={(e) => updateChapter(index, 'title', e.target.value)}
                    disabled={readOnly}
                    placeholder="章节标题"
                  />
                </Field>

                <Field>
                  <FieldLabel>摘要</FieldLabel>
                  <textarea
                    className="w-full px-3 py-2 border rounded-md min-h-[60px] bg-bg-primary border-border-primary text-text-primary text-sm"
                    value={chapter.summary || ''}
                    onChange={(e) => updateChapter(index, 'summary', e.target.value)}
                    disabled={readOnly}
                    placeholder="章节摘要"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field>
                    <FieldLabel>地点</FieldLabel>
                    <Input
                      value={chapter.location || ''}
                      onChange={(e) => updateChapter(index, 'location', e.target.value)}
                      disabled={readOnly}
                      placeholder="主要地点"
                    />
                  </Field>

                  <Field>
                    <FieldLabel>情感曲线</FieldLabel>
                    <Input
                      value={chapter.emotionalArc || ''}
                      onChange={(e) => updateChapter(index, 'emotionalArc', e.target.value)}
                      disabled={readOnly}
                      placeholder="情感走向"
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel>目标字数</FieldLabel>
                  <Input
                    type="number"
                    value={chapter.wordCountTarget || 2000}
                    onChange={(e) => updateChapter(index, 'wordCountTarget', parseInt(e.target.value))}
                    disabled={readOnly}
                    min={100}
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

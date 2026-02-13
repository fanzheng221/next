/**
 * 章节编辑器
 */

'use client'

import { Input, Field, FieldLabel, Button } from '@/components/ui'
import { Plus, Trash2 } from 'lucide-react'

interface ChaptersEditorProps {
  data: any[]
  onChange: (data: any[]) => void
  readOnly?: boolean
}

export function ChaptersEditor({ data, onChange, readOnly }: ChaptersEditorProps) {
  const updateChapter = (index: number, field: string, value: any) => {
    const newData = [...data]
    newData[index] = { ...newData[index], [field]: value }
    // 自动更新字数
    if (field === 'content') {
      newData[index].wordCount = value.length
    }
    onChange(newData)
  }

  const addChapter = () => {
    const newChapter = {
      chapterNumber: data.length + 1,
      title: '',
      content: '',
      summary: '',
      wordCount: 0,
    }
    onChange([...data, newChapter])
  }

  const removeChapter = (index: number) => {
    const newData = data.filter((_, i) => i !== index)
    // 重新编号
    newData.forEach((chapter, i) => {
      chapter.chapterNumber = i + 1
    })
    onChange(newData)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">章节内容</h3>
        {!readOnly && (
          <Button onClick={addChapter} size="sm" variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            添加章节
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {data?.map((chapter: any, index: number) => (
          <div key={index} className="border rounded-lg p-4 bg-bg-secondary">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="font-medium">第 {chapter.chapterNumber} 章</span>
                <span className="text-sm text-text-secondary">
                  {chapter.wordCount || 0} 字
                </span>
              </div>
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
                <FieldLabel>摘要（可选）</FieldLabel>
                <textarea
                  className="w-full px-3 py-2 border rounded-md min-h-[60px] bg-bg-primary border-border-primary text-text-primary text-sm"
                  value={chapter.summary || ''}
                  onChange={(e) => updateChapter(index, 'summary', e.target.value)}
                  disabled={readOnly}
                  placeholder="章节摘要"
                />
              </Field>

              <Field>
                <FieldLabel>正文内容</FieldLabel>
                <textarea
                  className="w-full px-3 py-2 border rounded-md min-h-[200px] font-mono text-sm bg-bg-primary border-border-primary text-text-primary"
                  value={chapter.content || ''}
                  onChange={(e) => updateChapter(index, 'content', e.target.value)}
                  disabled={readOnly}
                  placeholder="章节正文内容（至少100字）"
                />
                {chapter.content && chapter.content.length < 100 && (
                  <p className="text-xs text-yellow-600 mt-1">
                    内容至少需要 100 个字符，当前 {chapter.content.length} 个字符
                  </p>
                )}
              </Field>
            </div>
          </div>
        ))}

        {(!data || data.length === 0) && (
          <div className="text-center py-8 text-text-secondary">
            暂无章节，点击上方按钮添加
          </div>
        )}
      </div>
    </div>
  )
}

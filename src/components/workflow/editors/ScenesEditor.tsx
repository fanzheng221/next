/**
 * 场景编辑器
 */

'use client'

import { Input, Field, FieldLabel, Button, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui'
import { Plus, Trash2 } from 'lucide-react'

interface ScenesEditorProps {
  data: any[]
  onChange: (data: any[]) => void
  readOnly?: boolean
}

export function ScenesEditor({ data, onChange, readOnly }: ScenesEditorProps) {
  const updateScene = (index: number, field: string, value: any) => {
    const newData = [...data]
    newData[index] = { ...newData[index], [field]: value }
    onChange(newData)
  }

  const addScene = () => {
    const newScene = {
      id: `scene-${Date.now()}`,
      chapterNumber: 1,
      description: '',
      location: '',
      timeOfDay: 'morning',
      mood: 'peaceful',
      characters: [],
      suggestedShots: 3,
    }
    onChange([...data, newScene])
  }

  const removeScene = (index: number) => {
    onChange(data.filter((_, i) => i !== index))
  }

  const updateCharacters = (index: number, value: string) => {
    const characters = value.split(',').map(s => s.trim()).filter(Boolean)
    updateScene(index, 'characters', characters)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">场景列表</h3>
        {!readOnly && (
          <Button onClick={addScene} size="sm" variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            添加场景
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {data?.map((scene: any, index: number) => (
          <div key={scene.id || index} className="border rounded-lg p-4 bg-bg-secondary">
            <div className="flex items-center justify-between mb-3">
              <span className="font-medium">场景 {index + 1}</span>
              {!readOnly && (
                <Button
                  onClick={() => removeScene(index)}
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
                <FieldLabel>场景描述</FieldLabel>
                <textarea
                  className="w-full px-3 py-2 border rounded-md min-h-[80px] bg-bg-primary border-border-primary text-text-primary text-sm"
                  value={scene.description || ''}
                  onChange={(e) => updateScene(index, 'description', e.target.value)}
                  disabled={readOnly}
                  placeholder="场景详细描述（至少10个字符）"
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel>地点</FieldLabel>
                  <Input
                    value={scene.location || ''}
                    onChange={(e) => updateScene(index, 'location', e.target.value)}
                    disabled={readOnly}
                    placeholder="场景地点"
                  />
                </Field>

                <Field>
                  <FieldLabel>时间</FieldLabel>
                  <Select
                    value={scene.timeOfDay || 'morning'}
                    onValueChange={(value) => updateScene(index, 'timeOfDay', value)}
                    disabled={readOnly}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="morning">早晨</SelectItem>
                      <SelectItem value="noon">中午</SelectItem>
                      <SelectItem value="afternoon">下午</SelectItem>
                      <SelectItem value="evening">傍晚</SelectItem>
                      <SelectItem value="night">夜晚</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel>情绪氛围</FieldLabel>
                  <Select
                    value={scene.mood || 'peaceful'}
                    onValueChange={(value) => updateScene(index, 'mood', value)}
                    disabled={readOnly}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tense">紧张</SelectItem>
                      <SelectItem value="relaxed">放松</SelectItem>
                      <SelectItem value="romantic">浪漫</SelectItem>
                      <SelectItem value="mysterious">神秘</SelectItem>
                      <SelectItem value="melancholic">忧郁</SelectItem>
                      <SelectItem value="joyful">欢乐</SelectItem>
                      <SelectItem value="dramatic">戏剧化</SelectItem>
                      <SelectItem value="peaceful">平静</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel>建议镜头数</FieldLabel>
                  <Input
                    type="number"
                    value={scene.suggestedShots || 3}
                    onChange={(e) => updateScene(index, 'suggestedShots', parseInt(e.target.value))}
                    disabled={readOnly}
                    min={1}
                    max={20}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel>出场人物</FieldLabel>
                <Input
                  value={scene.characters?.join(', ') || ''}
                  onChange={(e) => updateCharacters(index, e.target.value)}
                  disabled={readOnly}
                  placeholder="人物名称，用逗号分隔"
                />
              </Field>
            </div>
          </div>
        ))}

        {(!data || data.length === 0) && (
          <div className="text-center py-8 text-text-secondary">
            暂无场景，点击上方按钮添加
          </div>
        )}
      </div>
    </div>
  )
}

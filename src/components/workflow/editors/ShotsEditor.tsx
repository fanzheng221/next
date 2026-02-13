/**
 * 镜头编辑器
 */

'use client'

import { Input, Field, FieldLabel, Button, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui'
import { Plus, Trash2, Image as ImageIcon } from 'lucide-react'

interface ShotsEditorProps {
  data: any[]
  onChange: (data: any[]) => void
  readOnly?: boolean
}

export function ShotsEditor({ data, onChange, readOnly }: ShotsEditorProps) {
  const updateShot = (index: number, field: string, value: any) => {
    const newData = [...data]
    newData[index] = { ...newData[index], [field]: value }
    onChange(newData)
  }

  const addShot = () => {
    const newShot = {
      id: `shot-${Date.now()}`,
      sceneId: '',
      shotNumber: data.length + 1,
      shotType: 'MEDIUM',
      angle: '',
      movement: '',
      duration: 3,
      description: '',
      dialogue: '',
      audioPrompt: '',
      imagePrompt: '',
      imageUrl: '',
    }
    onChange([...data, newShot])
  }

  const removeShot = (index: number) => {
    const newData = data.filter((_, i) => i !== index)
    // 重新编号
    newData.forEach((shot, i) => {
      shot.shotNumber = i + 1
    })
    onChange(newData)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">镜头列表</h3>
        {!readOnly && (
          <Button onClick={addShot} size="sm" variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            添加镜头
          </Button>
        )}
      </div>

      <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
        {data?.map((shot: any, index: number) => (
          <div key={shot.id || index} className="border rounded-lg p-4 bg-bg-secondary">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="font-medium">镜头 {shot.shotNumber}</span>
                <span className="text-xs text-text-secondary">
                  {shot.duration}秒
                </span>
              </div>
              {!readOnly && (
                <Button
                  onClick={() => removeShot(index)}
                  size="sm"
                  variant="ghost"
                  className="text-red-500 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {shot.imageUrl && (
                <div className="relative">
                  <img
                    src={shot.imageUrl}
                    alt={`镜头 ${shot.shotNumber}`}
                    className="w-full h-40 object-cover rounded-md"
                  />
                  <div className="absolute top-2 right-2 bg-black/50 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                    <ImageIcon className="h-3 w-3" />
                    已生成
                  </div>
                </div>
              )}

              <Field>
                <FieldLabel>镜头描述</FieldLabel>
                <textarea
                  className="w-full px-3 py-2 border rounded-md min-h-[60px] bg-bg-primary border-border-primary text-text-primary text-sm"
                  value={shot.description || ''}
                  onChange={(e) => updateShot(index, 'description', e.target.value)}
                  disabled={readOnly}
                  placeholder="镜头详细描述（至少10个字符）"
                />
              </Field>

              <div className="grid grid-cols-3 gap-3">
                <Field>
                  <FieldLabel>镜头类型</FieldLabel>
                  <Select
                    value={shot.shotType || 'MEDIUM'}
                    onValueChange={(value) => updateShot(index, 'shotType', value)}
                    disabled={readOnly}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EXTREME_WIDE">远景</SelectItem>
                      <SelectItem value="WIDE">全景</SelectItem>
                      <SelectItem value="FULL">全身</SelectItem>
                      <SelectItem value="MEDIUM">中景</SelectItem>
                      <SelectItem value="CLOSE_UP">特写</SelectItem>
                      <SelectItem value="EXTREME_CLOSE">大特写</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel>拍摄角度</FieldLabel>
                  <Input
                    value={shot.angle || ''}
                    onChange={(e) => updateShot(index, 'angle', e.target.value)}
                    disabled={readOnly}
                    placeholder="平视/俯视等"
                  />
                </Field>

                <Field>
                  <FieldLabel>时长（秒）</FieldLabel>
                  <Input
                    type="number"
                    value={shot.duration || 3}
                    onChange={(e) => updateShot(index, 'duration', parseFloat(e.target.value))}
                    disabled={readOnly}
                    min={0.5}
                    max={30}
                    step={0.5}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel>图像提示词</FieldLabel>
                <textarea
                  className="w-full px-3 py-2 border rounded-md min-h-[60px] bg-bg-primary border-border-primary text-text-primary text-sm font-mono"
                  value={shot.imagePrompt || ''}
                  onChange={(e) => updateShot(index, 'imagePrompt', e.target.value)}
                  disabled={readOnly}
                  placeholder="AI 图像生成的提示词"
                />
              </Field>

              <Field>
                <FieldLabel>对白（可选）</FieldLabel>
                <Input
                  value={shot.dialogue || ''}
                  onChange={(e) => updateShot(index, 'dialogue', e.target.value)}
                  disabled={readOnly}
                  placeholder="镜头对白内容"
                />
              </Field>

              <Field>
                <FieldLabel>运镜方式（可选）</FieldLabel>
                <Input
                  value={shot.movement || ''}
                  onChange={(e) => updateShot(index, 'movement', e.target.value)}
                  disabled={readOnly}
                  placeholder="推拉摇移等"
                />
              </Field>
            </div>
          </div>
        ))}

        {(!data || data.length === 0) && (
          <div className="text-center py-8 text-text-secondary">
            暂无镜头，点击上方按钮添加
          </div>
        )}
      </div>
    </div>
  )
}

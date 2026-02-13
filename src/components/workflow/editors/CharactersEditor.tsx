/**
 * 人物编辑器
 */

'use client'

import { Input, Field, FieldLabel, Button } from '@/components/ui'
import { Plus, Trash2 } from 'lucide-react'

interface CharactersEditorProps {
  data: any[]
  onChange: (data: any[]) => void
  readOnly?: boolean
}

export function CharactersEditor({ data, onChange, readOnly }: CharactersEditorProps) {
  const updateCharacter = (index: number, field: string, value: any) => {
    const newData = [...data]
    newData[index] = { ...newData[index], [field]: value }
    onChange(newData)
  }

  const addCharacter = () => {
    const newCharacter = {
      name: '',
      role: '',
      appearance: '',
      personality: '',
      background: '',
      avatarPrompt: '',
      avatarUrl: '',
    }
    onChange([...data, newCharacter])
  }

  const removeCharacter = (index: number) => {
    onChange(data.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">人物列表</h3>
        {!readOnly && (
          <Button onClick={addCharacter} size="sm" variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            添加人物
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {data?.map((character: any, index: number) => (
          <div key={index} className="border rounded-lg p-4 bg-bg-secondary">
            <div className="flex items-center justify-between mb-3">
              <span className="font-medium">{character.name || `人物 ${index + 1}`}</span>
              {!readOnly && (
                <Button
                  onClick={() => removeCharacter(index)}
                  size="sm"
                  variant="ghost"
                  className="text-red-500 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel>姓名</FieldLabel>
                  <Input
                    value={character.name || ''}
                    onChange={(e) => updateCharacter(index, 'name', e.target.value)}
                    disabled={readOnly}
                    placeholder="人物姓名"
                  />
                </Field>

                <Field>
                  <FieldLabel>角色</FieldLabel>
                  <Input
                    value={character.role || ''}
                    onChange={(e) => updateCharacter(index, 'role', e.target.value)}
                    disabled={readOnly}
                    placeholder="主角/配角/反派等"
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel>外貌描述</FieldLabel>
                <textarea
                  className="w-full px-3 py-2 border rounded-md min-h-[60px] bg-bg-primary border-border-primary text-text-primary text-sm"
                  value={character.appearance || ''}
                  onChange={(e) => updateCharacter(index, 'appearance', e.target.value)}
                  disabled={readOnly}
                  placeholder="外貌特征"
                />
              </Field>

              <Field>
                <FieldLabel>性格描述</FieldLabel>
                <textarea
                  className="w-full px-3 py-2 border rounded-md min-h-[60px] bg-bg-primary border-border-primary text-text-primary text-sm"
                  value={character.personality || ''}
                  onChange={(e) => updateCharacter(index, 'personality', e.target.value)}
                  disabled={readOnly}
                  placeholder="性格特点"
                />
              </Field>

              <Field>
                <FieldLabel>背景故事（可选）</FieldLabel>
                <textarea
                  className="w-full px-3 py-2 border rounded-md min-h-[60px] bg-bg-primary border-border-primary text-text-primary text-sm"
                  value={character.background || ''}
                  onChange={(e) => updateCharacter(index, 'background', e.target.value)}
                  disabled={readOnly}
                  placeholder="人物背景"
                />
              </Field>

              {character.avatarUrl && (
                <Field>
                  <FieldLabel>头像</FieldLabel>
                  <img
                    src={character.avatarUrl}
                    alt={character.name}
                    className="w-24 h-24 rounded-full object-cover"
                  />
                </Field>
              )}
            </div>
          </div>
        ))}

        {(!data || data.length === 0) && (
          <div className="text-center py-8 text-text-secondary">
            暂无人物，点击上方按钮添加
          </div>
        )}
      </div>
    </div>
  )
}

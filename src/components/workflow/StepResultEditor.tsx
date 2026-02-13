/**
 * 步骤结果编辑器
 *
 * 支持编辑各个工作流步骤的输出结果
 */

'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, Button } from '@/components/ui'
import { Edit, Save, X, Loader2 } from 'lucide-react'
import { useUIStore } from '@/stores'

// 动态导入各个步骤的编辑器
import { OutlineEditor } from '@/components/workflow/editors/OutlineEditor'
import { CharactersEditor } from '@/components/workflow/editors/CharactersEditor'
import { ChaptersEditor } from '@/components/workflow/editors/ChaptersEditor'
import { ScenesEditor } from '@/components/workflow/editors/ScenesEditor'
import { ShotsEditor } from '@/components/workflow/editors/ShotsEditor'

interface StepResultEditorProps {
  executionId: string
  stepType: string
  stepLabel: string
  canEdit: boolean
  onSaved?: () => void
}

export function StepResultEditor({
  executionId,
  stepType,
  stepLabel,
  canEdit,
  onSaved,
}: StepResultEditorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [stepData, setStepData] = useState<any>(null)
  const [editedData, setEditedData] = useState<any>(null)
  const showNotification = useUIStore((state) => state.showNotification)

  // 加载步骤数据
  const handleOpen = async () => {
    setIsOpen(true)
    setIsLoading(true)

    try {
      const response = await fetch(`/api/workflows/${executionId}/steps/${stepType}`)
      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || '加载步骤数据失败')
      }

      setStepData(data.data.stepData)
      setEditedData(data.data.stepData)
    } catch (error) {
      console.error('加载步骤数据失败:', error)
      showNotification({
        type: 'error',
        title: '加载失败',
        message: error instanceof Error ? error.message : '加载步骤数据失败',
      })
      setIsOpen(false)
    } finally {
      setIsLoading(false)
    }
  }

  // 保存编辑
  const handleSave = async () => {
    setIsSaving(true)

    try {
      const response = await fetch(`/api/workflows/${executionId}/steps/${stepType}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          editedData,
        }),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || '保存失败')
      }

      showNotification({
        type: 'success',
        title: '保存成功',
        message: `${stepLabel}结果已更新`,
      })

      setIsOpen(false)
      onSaved?.()
    } catch (error) {
      console.error('保存步骤数据失败:', error)
      showNotification({
        type: 'error',
        title: '保存失败',
        message: error instanceof Error ? error.message : '保存步骤数据失败',
      })
    } finally {
      setIsSaving(false)
    }
  }

  // 渲染对应的编辑器
  const renderEditor = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2 text-text-secondary">加载中...</span>
        </div>
      )
    }

    if (!editedData) {
      return null
    }

    const commonProps = {
      data: editedData,
      onChange: setEditedData,
      readOnly: !canEdit,
    }

    switch (stepType) {
      case 'generate_outline':
        return <OutlineEditor {...commonProps} />

      case 'generate_characters':
        return <CharactersEditor {...commonProps} />

      case 'generate_chapters':
        return <ChaptersEditor {...commonProps} />

      case 'analyze_scenes':
        return <ScenesEditor {...commonProps} />

      case 'generate_shots':
      case 'generate_images':
        return <ShotsEditor {...commonProps} />

      default:
        return (
          <div className="text-center py-8 text-text-secondary">
            该步骤暂不支持编辑
          </div>
        )
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleOpen}
        disabled={!canEdit}
        className="gap-2"
      >
        <Edit className="h-4 w-4" />
        编辑
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>编辑 {stepLabel}</DialogTitle>
          </DialogHeader>

          <div className="py-4">
            {renderEditor()}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={isSaving}
            >
              <X className="h-4 w-4 mr-2" />
              取消
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving || !canEdit}
              className="gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  保存
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

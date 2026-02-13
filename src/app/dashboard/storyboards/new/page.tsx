'use client'

/**
 * 分镜新建页面
 * 支持从小说创建分镜
 */

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, Button, Input, Field, FieldLabel, FieldDescription, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui'
import { Save, ArrowLeft, Loader2 } from 'lucide-react'
import { useUIStore } from '@/stores'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const storyboardCreateSchema = z.object({
  novelId: z.string().min(1, '请选择小说'),
  visualStyle: z.string().min(1, '请输入视觉风格'),
  aspectRatio: z.enum(['16:9', '9:16', '4:3', '1:1']),
  shotDensity: z.enum(['sparse', 'medium', 'dense']).default('medium'),
})

type StoryboardCreateForm = z.infer<typeof storyboardCreateSchema>

const aspectRatioOptions = [
  { label: '16:9 (横屏)', value: '16:9' },
  { label: '9:16 (竖屏)', value: '9:16' },
  { label: '4:3 (传统)', value: '4:3' },
  { label: '1:1 (方形)', value: '1:1' },
]

const shotDensityOptions = [
  { label: '稀疏 - 每场景1-2个镜头', value: 'sparse' },
  { label: '中等 - 每场景3-4个镜头', value: 'medium' },
  { label: '密集 - 每场景5+个镜头', value: 'dense' },
]

const visualStyleOptions = [
  { label: '赛博朋克', value: '赛博朋克' },
  { label: '古风', value: '古风' },
  { label: '现代', value: '现代' },
  { label: '写实', value: '写实' },
  { label: '卡通', value: '卡通' },
  { label: '油画', value: '油画' },
  { label: '水墨', value: '水墨' },
]

export default function StoryboardNewPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const novelIdParam = searchParams.get('novelId')
  const { showNotification } = useUIStore()

  const [loading, setLoading] = useState(false)
  const [novels, setNovels] = useState<any[]>([])

  const form = useForm<any>({
    resolver: zodResolver(storyboardCreateSchema),
    defaultValues: {
      novelId: novelIdParam || '',
      visualStyle: '赛博朋克',
      aspectRatio: '16:9',
      shotDensity: 'medium',
    },
  })

  // 加载小说列表
  useEffect(() => {
    const loadNovels = async () => {
      try {
        const response = await fetch('/api/novels')
        const data = await response.json()

        if (data.success) {
          setNovels(data.data.novels || [])
        }
      } catch (error) {
        console.error('Failed to load novels:', error)
      }
    }

    loadNovels()
  }, [])

  const handleCreate = async (values: StoryboardCreateForm) => {
    try {
      setLoading(true)
      const response = await fetch('/api/storyboards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })

      const data = await response.json()
      if (!data.success) {
        throw new Error(data.error || '创建失败')
      }

      showNotification({
        type: 'success',
        title: '创建成功',
        message: '分镜已创建',
      })

      router.push(`/dashboard/storyboards/${data.data.id}`)
    } catch (error) {
      showNotification({
        type: 'error',
        title: '创建失败',
        message: error instanceof Error ? error.message : '未知错误',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            icon={<ArrowLeft />}
            variant="outline"
            onClick={() => router.push('/dashboard/storyboards')}
          >
            返回
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">创建分镜</h1>
            <p className="text-text-secondary mt-1">为小说创建视觉分镜</p>
          </div>
        </div>
      </div>

      {/* Create Form */}
      <Card>
        <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-6">
          {/* 选择小说 */}
          <Controller
            control={form.control}
            name="novelId"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel>选择小说</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="请选择小说" />
                  </SelectTrigger>
                  <SelectContent>
                    {novels.map((novel) => (
                      <SelectItem key={novel.id} value={novel.id}>
                        {novel.title} ({novel.genre})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldDescription>
                  选择要创建分镜的小说
                </FieldDescription>
                {fieldState.error && (
                  <FieldDescription className="text-error">
                    {fieldState.error.message}
                  </FieldDescription>
                )}
              </Field>
            )}
          />

          {/* 视觉风格 */}
          <Controller
            control={form.control}
            name="visualStyle"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel>视觉风格</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {visualStyleOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldDescription>
                  选择分镜的整体视觉风格
                </FieldDescription>
                {fieldState.error && (
                  <FieldDescription className="text-error">
                    {fieldState.error.message}
                  </FieldDescription>
                )}
              </Field>
            )}
          />

          {/* 画面比例 */}
          <Controller
            control={form.control}
            name="aspectRatio"
            render={({ field }) => (
              <Field>
                <FieldLabel>画面比例</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {aspectRatioOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldDescription>
                  选择视频的画面比例
                </FieldDescription>
              </Field>
            )}
          />

          {/* 镜头密度 */}
          <Controller
            control={form.control}
            name="shotDensity"
            render={({ field }) => (
              <Field>
                <FieldLabel>镜头密度</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {shotDensityOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldDescription>
                  控制分镜的详细程度
                </FieldDescription>
              </Field>
            )}
          />

          {/* 按钮组 */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/dashboard/storyboards')}
              disabled={loading}
            >
              取消
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={loading ? <Loader2 className="animate-spin" /> : <Save />}
              disabled={loading}
            >
              {loading ? '创建中...' : '创建分镜'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

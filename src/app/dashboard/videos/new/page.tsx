'use client'

/**
 * 视频新建页面
 * 支持从分镜创建视频
 */

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, Button, Field, FieldLabel, FieldDescription, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Input } from '@/components/ui'
import { Save, ArrowLeft, Loader2 } from 'lucide-react'
import { useUIStore } from '@/stores'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const videoCreateSchema = z.object({
  storyboardId: z.string().min(1, '请选择分镜'),
  resolution: z.enum(['720p', '1080p', '4k']),
  fps: z.number().int().min(24).max(60),
  format: z.enum(['mp4', 'webm', 'mov']),
  voice: z.string().optional(),
  voiceRate: z.number().min(0.5).max(2).optional().transform(val => val ?? 1.0),
})

type VideoCreateForm = z.infer<typeof videoCreateSchema>

const resolutionOptions = [
  { label: '720p (HD)', value: '720p' },
  { label: '1080p (Full HD)', value: '1080p' },
  { label: '4K (Ultra HD)', value: '4k' },
]

const formatOptions = [
  { label: 'MP4 (推荐)', value: 'mp4' },
  { label: 'WebM', value: 'webm' },
  { label: 'MOV', value: 'mov' },
]

const voiceOptions = [
  { label: '晓晓（温柔女声）', value: 'zh-CN-XiaoxiaoNeural' },
  { label: '云希（温和男声）', value: 'zh-CN-YunxiNeural' },
  { label: '云扬（沉稳男声）', value: 'zh-CN-YunyangNeural' },
  { label: '晓伊（亲切女声）', value: 'zh-CN-XiaoyiNeural' },
]

export default function VideoNewPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const storyboardIdParam = searchParams.get('storyboardId')
  const { showNotification } = useUIStore()

  const [loading, setLoading] = useState(false)
  const [storyboards, setStoryboards] = useState<any[]>([])

  const form = useForm<any>({
    resolver: zodResolver(videoCreateSchema),
    defaultValues: {
      storyboardId: storyboardIdParam || '',
      resolution: '1080p',
      fps: 24,
      format: 'mp4',
      voice: 'zh-CN-XiaoxiaoNeural',
      voiceRate: 1.0,
    },
  })

  // 加载分镜列表
  useEffect(() => {
    const loadStoryboards = async () => {
      try {
        const response = await fetch('/api/storyboards')
        const data = await response.json()

        if (data.success) {
          setStoryboards(data.data.storyboards || [])
        }
      } catch (error) {
        console.error('Failed to load storyboards:', error)
      }
    }

    loadStoryboards()
  }, [])

  const handleCreate = async (values: VideoCreateForm) => {
    try {
      setLoading(true)
      const response = await fetch('/api/videos', {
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
        message: '视频制作任务已创建',
      })

      router.push(`/dashboard/videos/${data.data.id}`)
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
            onClick={() => router.push('/dashboard/videos')}
          >
            返回
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">创建视频</h1>
            <p className="text-text-secondary mt-1">从分镜生成视频</p>
          </div>
        </div>
      </div>

      {/* Create Form */}
      <Card>
        <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-6">
          {/* 选择分镜 */}
          <Controller
            control={form.control}
            name="storyboardId"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel>选择分镜</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="请选择分镜" />
                  </SelectTrigger>
                  <SelectContent>
                    {storyboards.map((sb) => (
                      <SelectItem key={sb.id} value={sb.id}>
                        {sb.novelTitle || sb.id} - {sb.visualStyle}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldDescription>
                  选择要生成视频的分镜
                </FieldDescription>
                {fieldState.error && (
                  <FieldDescription className="text-error">
                    {fieldState.error.message}
                  </FieldDescription>
                )}
              </Field>
            )}
          />

          {/* 分辨率 */}
          <Controller
            control={form.control}
            name="resolution"
            render={({ field }) => (
              <Field>
                <FieldLabel>分辨率</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {resolutionOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldDescription>
                  选择视频输出分辨率
                </FieldDescription>
              </Field>
            )}
          />

          {/* 帧率 */}
          <Controller
            control={form.control}
            name="fps"
            render={({ field }) => (
              <Field>
                <FieldLabel>帧率 (FPS)</FieldLabel>
                <Input
                  type="number"
                  value={field.value}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  min={24}
                  max={60}
                />
                <FieldDescription>
                  24-30fps 适合电影感，60fps 更流畅
                </FieldDescription>
              </Field>
            )}
          />

          {/* 格式 */}
          <Controller
            control={form.control}
            name="format"
            render={({ field }) => (
              <Field>
                <FieldLabel>视频格式</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {formatOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />

          {/* 语音 */}
          <Controller
            control={form.control}
            name="voice"
            render={({ field }) => (
              <Field>
                <FieldLabel>配音（可选）</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="不使用配音" />
                  </SelectTrigger>
                  <SelectContent>
                    {voiceOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldDescription>
                  为视频添加AI语音旁白
                </FieldDescription>
              </Field>
            )}
          />

          {/* 语音速度 */}
          <Controller
            control={form.control}
            name="voiceRate"
            render={({ field }) => (
              <Field>
                <FieldLabel>语音速度</FieldLabel>
                <Input
                  type="number"
                  step="0.1"
                  value={field.value}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  min={0.5}
                  max={2}
                />
                <FieldDescription>
                  1.0 为正常速度，范围 0.5-2.0
                </FieldDescription>
              </Field>
            )}
          />

          {/* 按钮组 */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/dashboard/videos')}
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
              {loading ? '创建中...' : '开始制作'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

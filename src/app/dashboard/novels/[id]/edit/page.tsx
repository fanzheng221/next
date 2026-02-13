'use client'

/**
 * 小说编辑页面
 *
 * 支持编辑小说基本信息：标题、类型、风格、简介等
 */

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, Button, Input, Field, FieldLabel, FieldDescription, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui'
import { Save, ArrowLeft, Loader2 } from 'lucide-react'
import { useUIStore } from '@/stores'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

// 表单验证
const novelEditSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(100, '标题最多100个字符'),
  genre: z.string().min(1, '请选择类型'),
  style: z.string().min(1, '风格不能为空').max(50, '风格最多50个字符'),
  description: z.string().optional(),
})

type NovelEditForm = z.infer<typeof novelEditSchema>

const genreOptions = [
  { label: '🗡️ 玄幻', value: '玄幻' },
  { label: '⚔️ 仙侠', value: '仙侠' },
  { label: '🏙️ 都市', value: '都市' },
  { label: '🚀 科幻', value: '科幻' },
  { label: '🥋 武侠', value: '武侠' },
  { label: '📜 历史', value: '历史' },
  { label: '🎖️ 军事', value: '军事' },
  { label: '🔍 悬疑', value: '悬疑' },
  { label: '👻 恐怖', value: '恐怖' },
  { label: '💕 言情', value: '言情' },
  { label: '🌸 青春', value: '青春' },
  { label: '✨ 其他', value: '其他' },
]

export default function NovelEditPage() {
  const router = useRouter()
  const params = useParams()
  const novelId = params.id as string
  const { showNotification } = useUIStore()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const form = useForm<NovelEditForm>({
    resolver: zodResolver(novelEditSchema),
    defaultValues: {
      title: '',
      genre: '玄幻',
      style: '',
      description: '',
    },
  })

  // 加载小说数据
  useEffect(() => {
    const loadNovel = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/novels/${novelId}`)
        const data = await response.json()

        if (!data.success) {
          throw new Error(data.error || '加载失败')
        }

        const novel = data.data
        form.reset({
          title: novel.title,
          genre: novel.genre,
          style: novel.style,
          description: novel.description || '',
        })
      } catch (error) {
        showNotification({
          type: 'error',
          title: '加载失败',
          message: error instanceof Error ? error.message : '未知错误',
        })
        router.push('/dashboard/novels')
      } finally {
        setLoading(false)
      }
    }

    loadNovel()
  }, [novelId, form, showNotification, router])

  // 保存修改
  const handleSave = async (values: NovelEditForm) => {
    try {
      setSaving(true)
      const response = await fetch(`/api/novels/${novelId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })

      const data = await response.json()
      if (!data.success) {
        throw new Error(data.error || '保存失败')
      }

      showNotification({
        type: 'success',
        title: '保存成功',
        message: '小说信息已更新',
      })

      router.push(`/dashboard/novels/${novelId}`)
    } catch (error) {
      showNotification({
        type: 'error',
        title: '保存失败',
        message: error instanceof Error ? error.message : '未知错误',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-accent-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            icon={<ArrowLeft />}
            variant="outline"
            onClick={() => router.push(`/dashboard/novels/${novelId}`)}
          >
            返回
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">编辑小说</h1>
            <p className="text-text-secondary mt-1">修改小说基本信息</p>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <Card>
        <form onSubmit={form.handleSubmit(handleSave)} className="space-y-6">
          {/* 标题 */}
          <Controller
            control={form.control}
            name="title"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel>标题</FieldLabel>
                <Input
                  {...field}
                  placeholder="请输入小说标题"
                />
                {fieldState.error && (
                  <FieldDescription className="text-error">
                    {fieldState.error.message}
                  </FieldDescription>
                )}
              </Field>
            )}
          />

          {/* 类型 */}
          <Controller
            control={form.control}
            name="genre"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel>类型</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {genreOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.error && (
                  <FieldDescription className="text-error">
                    {fieldState.error.message}
                  </FieldDescription>
                )}
              </Field>
            )}
          />

          {/* 风格 */}
          <Controller
            control={form.control}
            name="style"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel>风格</FieldLabel>
                <Input
                  {...field}
                  placeholder="例如：热血、轻松、悬疑"
                />
                <FieldDescription>
                  描述小说的写作风格或主题基调
                </FieldDescription>
                {fieldState.error && (
                  <FieldDescription className="text-error">
                    {fieldState.error.message}
                  </FieldDescription>
                )}
              </Field>
            )}
          />

          {/* 简介 */}
          <Controller
            control={form.control}
            name="description"
            render={({ field }) => (
              <Field>
                <FieldLabel>简介（可选）</FieldLabel>
                <textarea
                  {...field}
                  placeholder="请输入小说简介..."
                  rows={6}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg-elevated text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/20 transition-colors resize-vertical"
                />
                <FieldDescription>
                  简要介绍小说的故事背景、主要情节等
                </FieldDescription>
              </Field>
            )}
          />

          {/* 按钮组 */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(`/dashboard/novels/${novelId}`)}
              disabled={saving}
            >
              取消
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={saving ? <Loader2 className="animate-spin" /> : <Save />}
              disabled={saving}
            >
              {saving ? '保存中...' : '保存'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

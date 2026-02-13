'use client'

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { Button, Card, Modal, Progress, Spin, TextArea } from '@/components/ui'
import { message } from '@/lib/message'
import {
  ArrowLeft,
  Save,
  PlayCircle,
  Edit,
} from 'lucide-react'

export default function ChapterDetailPage({
  params,
}: {
  params: Promise<{ id: string; chapterId: string }>
}) {
  const { id, chapterId } = use(params)
  const [chapter, setChapter] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [editing, setEditing] = useState(false)
  const [content, setContent] = useState('')
  const [progress, setProgress] = useState(0)
  const [currentStep, setCurrentStep] = useState('')

  useEffect(() => {
    const fetchChapter = async () => {
      try {
        const response = await fetch(`/api/novels/${id}/chapters/${chapterId}`)
        if (!response.ok) throw new Error('Failed to fetch chapter')
        const data = await response.json()
        // API 返回格式是 { chapter: {...} }，需要解构
        const chapterData = data.chapter || data
        setChapter(chapterData)
        setContent(chapterData.content || '')
      } catch (error) {
        message.error('加载章节失败')
      } finally {
        setLoading(false)
      }
    }

    fetchChapter()
  }, [id, chapterId])

  const handleSave = async () => {
    setSaving(true)
    try {
      const response = await fetch(`/api/novels/${id}/chapters/${chapterId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })

      if (!response.ok) throw new Error('Failed to save chapter')

      message.success('保存成功')
      setEditing(false)
    } catch (error) {
      message.error('保存失败')
    } finally {
      setSaving(false)
    }
  }

  const handleGenerate = async () => {
    setGenerating(true)
    setCurrentStep('正在生成章节内容...')

    try {
      const response = await fetch(
        `/api/novels/${id}/chapters/${chapterId}?action=generate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }
      )

      if (!response.ok) throw new Error('Failed to generate chapter')

      const data = await response.json()
      const chapterData = data.chapter || data

      setChapter(chapterData)
      setContent(chapterData.content || '')
      message.success('章节生成完成')
    } catch (error) {
      message.error('生成失败')
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <Spin spinning />
      </Card>
    )
  }

  if (!chapter) {
    return (
      <Card>
        <div className="text-center py-8 text-text-tertiary">
          章节不存在或已被删除
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/dashboard/novels/${id}`}>
            <Button icon={<ArrowLeft />} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">
              第{chapter.chapterNumber}章: {chapter.title}
            </h1>
            {chapter.summary && (
              <p className="text-text-secondary mt-1">{chapter.summary}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {!editing && chapter.content && (
            <Button icon={<Edit />} onClick={() => setEditing(true)}>
              编辑
            </Button>
          )}
          {editing && (
            <Button
              variant="primary"
              icon={<Save />}
              loading={saving}
              onClick={handleSave}
            >
              保存
            </Button>
          )}
          {!chapter.content && (
            <Button
              variant="primary"
              icon={<PlayCircle />}
              loading={generating}
              onClick={handleGenerate}
            >
              生成内容
            </Button>
          )}
        </div>
      </div>

      {/* Info Bar */}
      <Card className="bg-bg-tertiary">
        <div className="flex items-center gap-6 text-sm">
          <div>
            <span className="text-text-tertiary">字数:</span>{' '}
            <span className="font-semibold text-text-primary">{content.length}</span>
          </div>
          <div>
            <span className="text-text-tertiary">状态:</span>{' '}
            <span className="font-semibold text-text-primary">
              {chapter.status === 'COMPLETED'
                ? '已完成'
                : chapter.status === 'GENERATING'
                ? '生成中'
                : '草稿'}
            </span>
          </div>
        </div>
      </Card>

      {/* Content */}
      <Card>
        {editing ? (
          <TextArea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full min-h-150"
            placeholder="在此输入章节内容..."
          />
        ) : (
          <div className="prose prose-gray max-w-none">
            {content ? (
              <div className="whitespace-pre-wrap text-text-primary">{content}</div>
            ) : (
              <div className="text-center py-16 text-text-tertiary">
                <PlayCircle className="w-16 h-16 mb-4 mx-auto" />
                <p className="text-lg mb-4">本章内容尚未生成</p>
                <Button
                  variant="primary"
                  icon={<PlayCircle className="w-4 h-4" />}
                  onClick={handleGenerate}
                >
                  开始生成
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Generation Modal */}
      <Modal
        open={generating}
        title="正在生成章节内容"
        footer={null}
        closable={false}
      >
        <div className="py-6">
          <Progress percent={progress} status="active" />
          <p className="text-center mt-4 text-text-secondary">{currentStep}</p>
        </div>
      </Modal>
    </div>
  )
}

'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Button,
  Card,
  Empty,
  Spin,
  Tabs,
  Modal,
  Tag,
  type TabsItem,
} from '@/components/ui'
import { toast } from 'sonner'
import {
  Home,
  Users,
  ArrowLeft,
  Edit,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react'
import CharacterForm from '@/components/characters/CharacterForm'

interface CharacterDetailPageProps {
  params: Promise<{ id: string }>
}

export default function CharacterDetailPage({ params }: CharacterDetailPageProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [characterId, setCharacterId] = useState<string>('')
  const [character, setCharacter] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [generating, setGenerating] = useState(false)
  const novelId = searchParams.get('novelId')

  // 获取 id 参数
  useEffect(() => {
    const asyncFetch = async () => {
      const { id } = await params
      setCharacterId(id)
    }
    asyncFetch()
  }, [params])

  // 获取角色详情
  const fetchCharacter = async () => {
    if (!characterId) return

    setLoading(true)
    try {
      const response = await fetch(`/api/characters/${characterId}`)
      const result = await response.json()

      if (result.success) {
        setCharacter(result.data)
      } else {
        toast.error('获取角色详情失败')
      }
    } catch {
      toast.error('获取角色详情失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (characterId) {
      fetchCharacter()
    }
  }, [characterId])

  // 更新角色
  const handleUpdateCharacter = async (data: any) => {
    setSubmitting(true)
    try {
      const response = await fetch(`/api/characters/${characterId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (result.success) {
        toast.success('更新成功')
        setEditMode(false)
        fetchCharacter()
      } else {
        toast.error(result.error || '更新失败')
      }
    } catch {
      toast.error('更新角色失败')
    } finally {
      setSubmitting(false)
    }
  }

  // 生成头像
  const handleGenerateAvatars = async () => {
    if (!characterId) return

    setGenerating(true)
    try {
      const response = await fetch(`/api/characters/${characterId}/generate-avatars`, {
        method: 'POST',
      })

      const result = await response.json()

      if (result.success) {
        toast.success('头像生成完成')
        fetchCharacter()
      } else {
        toast.error(result.error || '生成失败')
      }
    } catch {
      toast.error('生成头像失败')
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-cta" />
      </div>
    )
  }

  if (!character) {
    return (
      <div className="p-6">
        <Button
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={() => router.back()}
          variant="ghost"
        >
          返回
        </Button>
        <p className="mt-4 text-center text-text-secondary">角色不存在</p>
      </div>
    )
  }

  const avatarUrls = character.avatarUrls || {}
  const expressions = avatarUrls.expressions || {}

  const tabs: TabsItem[] = [
    {
      key: 'info',
      label: '基本信息',
      children: (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 角色卡片 */}
          <Card className="lg:col-span-1">
            <div className="text-center space-y-4">
              {avatarUrls.front || character.avatarUrl ? (
                <img
                  src={avatarUrls.front || character.avatarUrl}
                  alt={character.name}
                  className="w-48 h-48 mx-auto rounded-lg object-cover"
                />
              ) : (
                <div className="w-48 h-48 mx-auto bg-gray-200 rounded-lg flex items-center justify-center">
                  <Users className="w-16 h-16 text-gray-400" />
                </div>
              )}
              <hr className="my-4 border-glass-border" />
              <div className="text-left space-y-2">
                <p className="text-sm font-medium">角色定位</p>
                <Tag color="info">{character.role}</Tag>
              </div>
            </div>
          </Card>

          {/* 详细信息 */}
          <Card className="lg:col-span-2">
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-lg mb-2">外貌描述</h4>
                <p className="text-text-secondary">{character.appearance}</p>
              </div>
              <div>
                <h4 className="font-semibold text-lg mb-2">性格特点</h4>
                <p className="text-text-secondary">{character.personality}</p>
              </div>
              {character.background && (
                <div>
                  <h4 className="font-semibold text-lg mb-2">背景故事</h4>
                  <p className="text-text-secondary">{character.background}</p>
                </div>
              )}
              {character.avatarPrompt && (
                <div>
                  <h4 className="font-semibold text-lg mb-2">头像生成提示词</h4>
                  <p className="text-text-tertiary text-sm">{character.avatarPrompt}</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      ),
    },
    {
      key: 'avatars',
      label: '角色头像',
      children: (
        <div className="space-y-6">
          {/* 角度头像 */}
          <Card>
            <h3 className="font-semibold text-lg mb-4">多角度头像</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-sm font-medium mb-2">正面</p>
                {avatarUrls.front || character.avatarFrontUrl ? (
                  <img
                    src={avatarUrls.front || character.avatarFrontUrl}
                    alt="正面"
                    className="w-full aspect-square object-cover rounded-lg border border-glass-border"
                  />
                ) : (
                  <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-text-secondary">
                    未生成
                  </div>
                )}
              </div>
              <div className="text-center">
                <p className="text-sm font-medium mb-2">侧面</p>
                {avatarUrls.side || character.avatarSideUrl ? (
                  <img
                    src={avatarUrls.side || character.avatarSideUrl}
                    alt="侧面"
                    className="w-full aspect-square object-cover rounded-lg border border-glass-border"
                  />
                ) : (
                  <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-text-secondary">
                    未生成
                  </div>
                )}
              </div>
              <div className="text-center">
                <p className="text-sm font-medium mb-2">背面</p>
                {avatarUrls.back || character.avatarBackUrl ? (
                  <img
                    src={avatarUrls.back || character.avatarBackUrl}
                    alt="背面"
                    className="w-full aspect-square object-cover rounded-lg border border-glass-border"
                  />
                ) : (
                  <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-text-secondary">
                    未生成
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* 表情头像 */}
          <Card>
            <h3 className="font-semibold text-lg mb-4">表情头像</h3>
            <div className="grid grid-cols-5 gap-4">
              <div className="text-center">
                <p className="text-sm mb-2">中性</p>
                {expressions.neutral || character.avatarNeutralUrl ? (
                  <img
                    src={expressions.neutral || character.avatarNeutralUrl}
                    alt="中性"
                    className="w-full aspect-square object-cover rounded-lg border border-glass-border"
                  />
                ) : (
                  <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-text-secondary">
                    未生成
                  </div>
                )}
              </div>
              <div className="text-center">
                <p className="text-sm mb-2">开心</p>
                {expressions.happy || character.avatarHappyUrl ? (
                  <img
                    src={expressions.happy || character.avatarHappyUrl}
                    alt="开心"
                    className="w-full aspect-square object-cover rounded-lg border border-glass-border"
                  />
                ) : (
                  <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-text-secondary">
                    未生成
                  </div>
                )}
              </div>
              <div className="text-center">
                <p className="text-sm mb-2">悲伤</p>
                {expressions.sad || character.avatarSadUrl ? (
                  <img
                    src={expressions.sad || character.avatarSadUrl}
                    alt="悲伤"
                    className="w-full aspect-square object-cover rounded-lg border border-glass-border"
                  />
                ) : (
                  <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-text-secondary">
                    未生成
                  </div>
                )}
              </div>
              <div className="text-center">
                <p className="text-sm mb-2">愤怒</p>
                {expressions.angry || character.avatarAngryUrl ? (
                  <img
                    src={expressions.angry || character.avatarAngryUrl}
                    alt="愤怒"
                    className="w-full aspect-square object-cover rounded-lg border border-glass-border"
                  />
                ) : (
                  <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-text-secondary">
                    未生成
                  </div>
                )}
              </div>
              <div className="text-center">
                <p className="text-sm mb-2">惊讶</p>
                {expressions.surprised || character.avatarSurprisedUrl ? (
                  <img
                    src={expressions.surprised || character.avatarSurprisedUrl}
                    alt="惊讶"
                    className="w-full aspect-square object-cover rounded-lg border border-glass-border"
                  />
                ) : (
                  <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-text-secondary">
                    未生成
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      ),
    },
  ]

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            icon={<ArrowLeft className="w-4 h-4" />}
            onClick={() => router.push(`/dashboard/characters?novelId=${novelId}`)}
            variant="ghost"
          >
            返回列表
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-text-primary">{character.name}</h1>
            <Tag color="info" className="mt-2 inline-block">{character.role}</Tag>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            icon={<ImageIcon className="w-4 h-4" />}
            onClick={handleGenerateAvatars}
            loading={generating}
          >
            {generating ? '生成中...' : '生成头像'}
          </Button>
          <Button
            icon={<Edit className="w-4 h-4" />}
            onClick={() => setEditMode(!editMode)}
            variant={editMode ? 'outline' : 'default'}
          >
            {editMode ? '取消编辑' : '编辑角色'}
          </Button>
        </div>
      </div>

      {/* Edit Mode */}
      {editMode ? (
        <Card>
          <CharacterForm
            novelId={novelId || ''}
            initialValues={character}
            onSubmit={handleUpdateCharacter}
            onCancel={() => setEditMode(false)}
            loading={submitting}
          />
        </Card>
      ) : (
        <Tabs
          defaultActiveKey="info"
          items={tabs}
        />
      )}
    </div>
  )
}

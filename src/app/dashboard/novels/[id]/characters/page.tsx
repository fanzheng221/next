'use client'

/**
 * 小说专属角色管理页面
 *
 * 显示属于当前小说的角色，并提供添加独立角色到小说的功能
 */

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Plus, UserPlus, Edit, Trash2, User } from 'lucide-react'
import { Button, Card, Modal, Input, TextArea } from '@/components/ui'
import { message } from '@/lib/message'

interface Character {
  id: string
  name: string
  role: string
  appearance: string
  personality: string
  background?: string
  avatarPrompt?: string
  avatarUrl?: string
  avatarFrontUrl?: string
  avatarSideUrl?: string
  avatarBackUrl?: string
  avatarUrls?: any
}

interface NovelCharacter {
  id: string
  characterId: string
  character: Character
}

export default function NovelCharactersPage() {
  const router = useRouter()
  const params = useParams()
  const novelId = params.id as string

  const [loading, setLoading] = useState(true)
  const [novel, setNovel] = useState<any>(null)
  const [novelCharacters, setNovelCharacters] = useState<Character[]>([])
  const [independentCharacters, setIndependentCharacters] = useState<Character[]>([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [addingCharacterIds, setAddingCharacterIds] = useState<Set<string>>(new Set())

  // 表单状态
  const [form, setForm] = useState({
    name: '',
    role: '',
    appearance: '',
    personality: '',
    background: '',
    avatarPrompt: '',
  })

  // 加载小说和角色数据
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)

        // 加载小说信息
        const novelRes = await fetch(`/api/novels/${novelId}`)
        if (!novelRes.ok) throw new Error('加载小说失败')
        const novelData = await novelRes.json()
        setNovel(novelData.data)

        // 加载小说角色
        const charRes = await fetch(`/api/characters?novelId=${novelId}`)
        if (!charRes.ok) throw new Error('加载角色失败')
        const charData = await charRes.json()
        setNovelCharacters(charData.data || [])

        // 加载独立角色
        const indieRes = await fetch('/api/characters')
        if (!indieRes.ok) {
          // 如果失败（可能没有认证或无数据），设置为空数组
          setIndependentCharacters([])
        } else {
          const indieData = await indieRes.json()
          setIndependentCharacters(indieData.data || [])
        }
      } catch (error: any) {
        message.error(error.message || '加载数据失败')
        console.error('加载数据失败:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [novelId])

  // 从独立角色添加到小说
  const handleAddToNovel = async (characterId: string) => {
    try {
      setAddingCharacterIds(prev => new Set(prev).add(characterId))

      const res = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          novelId,
          ...independentCharacters.find(c => c.id === characterId),
        }),
      })

      if (!res.ok) throw new Error('添加角色失败')

      message.success('角色已添加到小说')

      // 重新加载小说角色
      const charRes = await fetch(`/api/characters?novelId=${novelId}`)
      const charData = await charRes.json()
      setNovelCharacters(charData.data || [])

      // 从独立角色列表移除
      setIndependentCharacters(prev => prev.filter(c => c.id !== characterId))
    } catch (error: any) {
      message.error(error.message || '添加角色失败')
    } finally {
      setAddingCharacterIds(prev => {
        const newSet = new Set(prev)
        newSet.delete(characterId)
        return newSet
      })
    }
  }

  // 创建新角色
  const handleCreateCharacter = async () => {
    try {
      if (!form.name || !form.role || !form.appearance || !form.personality) {
        message.error('请填写必填字段')
        return
      }

      const res = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          novelId,
          ...form,
        }),
      })

      if (!res.ok) throw new Error('创建角色失败')

      message.success('角色创建成功')
      setShowCreateModal(false)
      setForm({
        name: '',
        role: '',
        appearance: '',
        personality: '',
        background: '',
        avatarPrompt: '',
      })

      // 重新加载角色
      const charRes = await fetch(`/api/characters?novelId=${novelId}`)
      const charData = await charRes.json()
      setNovelCharacters(charData.data || [])
    } catch (error: any) {
      message.error(error.message || '创建角色失败')
    }
  }

  // 删除角色
  const handleDelete = async (characterId: string) => {
    try {
      const res = await fetch(`/api/characters/${characterId}`, {
        method: 'DELETE',
      })

      if (!res.ok) throw new Error('删除角色失败')

      message.success('角色已删除')
      setNovelCharacters(prev => prev.filter(c => c.id !== characterId))
    } catch (error: any) {
      message.error(error.message || '删除角色失败')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-text-secondary">加载中...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/dashboard/novels/${novelId}`}>
            <Button icon={<ArrowLeft />} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">
              {novel?.title || '小说'} - 角色管理
            </h1>
            <p className="text-text-secondary mt-1">管理小说中的角色</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            icon={<UserPlus />}
            onClick={() => setShowAddModal(true)}
          >
            添加现有角色
          </Button>
          <Button
            variant="primary"
            icon={<Plus />}
            onClick={() => setShowCreateModal(true)}
          >
            创建新角色
          </Button>
        </div>
      </div>

      {/* 小说角色列表 */}
      <Card title={`小说角色 (${novelCharacters.length})`}>
        {novelCharacters.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {novelCharacters.map((character) => (
              <Card key={character.id} hoverable>
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-full bg-bg-tertiary flex items-center justify-center flex-shrink-0">
                    {character.avatarFrontUrl || character.avatarUrl ? (
                      <img
                        src={character.avatarFrontUrl || character.avatarUrl}
                        alt={character.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-8 h-8 text-text-tertiary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-text-primary truncate">
                      {character.name}
                    </h4>
                    <p className="text-sm text-text-secondary mt-1">
                      {character.role}
                    </p>
                    <p className="text-sm text-text-secondary line-clamp-2 mt-1">
                      {character.appearance}
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-border">
                  <Link href={`/dashboard/characters/${character.id}?novelId=${novelId}`}>
                    <Button size="sm" icon={<Edit />}>
                      编辑
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<Trash2 />}
                    onClick={() => handleDelete(character.id)}
                  >
                    删除
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-text-secondary">
            <User className="w-16 h-16 mx-auto mb-4 text-text-tertiary" />
            <p className="mb-4">暂无角色</p>
            <Button
              variant="primary"
              icon={<Plus />}
              onClick={() => setShowCreateModal(true)}
            >
              创建第一个角色
            </Button>
          </div>
        )}
      </Card>

      {/* 添加现有角色模态框 */}
      <Modal
        open={showAddModal}
        onOpenChange={() => setShowAddModal(false)}
        title="添加现有角色"
      >
        <div className="space-y-4">
          <p className="text-text-secondary">
            从您的独立角色库中选择添加到小说
          </p>
          {independentCharacters.length > 0 ? (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
              {independentCharacters.map((character) => (
                <Card key={character.id} hoverable>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-bg-tertiary flex items-center justify-center flex-shrink-0">
                        {character.avatarFrontUrl || character.avatarUrl ? (
                          <img
                            src={character.avatarFrontUrl || character.avatarUrl}
                            alt={character.name}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <User className="w-6 h-6 text-text-tertiary" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-semibold text-text-primary">{character.name}</h4>
                        <p className="text-sm text-text-secondary">{character.role}</p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Plus />}
                      loading={addingCharacterIds.has(character.id)}
                      onClick={() => handleAddToNovel(character.id)}
                    >
                      添加
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-text-secondary">
              <p>暂无独立角色</p>
              <Button
                variant="outline"
                className="mt-4"
                icon={<UserPlus />}
                onClick={() => {
                  setShowAddModal(false)
                  setShowCreateModal(true)
                }}
              >
                创建独立角色
              </Button>
            </div>
          )}
        </div>
      </Modal>

      {/* 创建新角色模态框 */}
      <Modal
        open={showCreateModal}
        onOpenChange={() => setShowCreateModal(false)}
        title="创建新角色"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowCreateModal(false)}>
              取消
            </Button>
            <Button variant="primary" onClick={handleCreateCharacter}>
              创建
            </Button>
          </div>
        }
      >
        <div className="max-h-[70vh] overflow-y-auto pr-2 space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              角色名称 <span className="text-error">*</span>
            </label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="请输入角色名称"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              角色定位 <span className="text-error">*</span>
            </label>
            <Input
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              placeholder="例如：主角、反派、配角"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              外貌描述 <span className="text-error">*</span>
            </label>
            <TextArea
              rows={3}
              value={form.appearance}
              onChange={(e) => setForm({ ...form, appearance: e.target.value })}
              placeholder="描述角色的外貌特征"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              性格特点 <span className="text-error">*</span>
            </label>
            <TextArea
              rows={3}
              value={form.personality}
              onChange={(e) => setForm({ ...form, personality: e.target.value })}
              placeholder="描述角色的性格特点"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              背景故事
            </label>
            <TextArea
              rows={3}
              value={form.background}
              onChange={(e) => setForm({ ...form, background: e.target.value })}
              placeholder="角色的背景故事（可选）"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              头像提示词
            </label>
            <TextArea
              rows={2}
              value={form.avatarPrompt}
              onChange={(e) => setForm({ ...form, avatarPrompt: e.target.value })}
              placeholder="用于生成角色头像的提示词（可选）"
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}

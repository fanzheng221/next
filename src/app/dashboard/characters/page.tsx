'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Button,
  Card,
  Modal,
  Empty,
  Spin,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { toast } from 'sonner'
import {
  Plus,
  Home,
  Users,
  BookOpen,
  Loader2,
} from 'lucide-react'
import CharacterCard from '@/components/characters/CharacterCard'
import CharacterForm from '@/components/characters/CharacterForm'
import type { Character } from '@/types/novel'
import { cn } from '@/lib/utils'

export default function CharactersPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const novelId = searchParams.get('novelId')

  const [characters, setCharacters] = useState<Character[]>([])
  const [novels, setNovels] = useState<any[]>([])
  const [selectedNovelId, setSelectedNovelId] = useState<string | null>(novelId)
  const [loading, setLoading] = useState(true)
  const [novelsLoading, setNovelsLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // 获取小说列表
  const fetchNovels = async () => {
    setNovelsLoading(true)
    try {
      const response = await fetch('/api/novels')
      const result = await response.json()

      if (result.success) {
        setNovels(result.data.novels)
      } else {
        toast.error('获取小说列表失败')
      }
    } catch {
      toast.error('获取小说列表失败')
    } finally {
      setNovelsLoading(false)
    }
  }

  // 获取角色列表
  const fetchCharacters = async () => {
    if (!selectedNovelId) {
      setCharacters([])
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`/api/characters?novelId=${selectedNovelId}`)
      const result = await response.json()

      if (result.success) {
        setCharacters(result.data)
      } else {
        toast.error('获取角色列表失败')
      }
    } catch {
      toast.error('获取角色列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNovels()
  }, [])

  useEffect(() => {
    if (novelId) {
      setSelectedNovelId(novelId)
    }
  }, [novelId])

  useEffect(() => {
    fetchCharacters()
  }, [selectedNovelId])

  // 切换小说
  const handleNovelChange = (value: string) => {
    setSelectedNovelId(value)
    const params = new URLSearchParams(searchParams.toString())
    params.set('novelId', value)
    router.push(`/dashboard/characters?${params.toString()}`, { scroll: false })
  }

  // 创建角色
  const handleCreateCharacter = async (data: any) => {
    if (!selectedNovelId) {
      toast.error('请先选择小说')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          novelId: selectedNovelId,
        }),
      })

      const result = await response.json()

      if (result.success) {
        toast.success('角色创建成功')
        setModalOpen(false)
        fetchCharacters()
      } else {
        toast.error(result.error || '创建失败')
      }
    } catch {
      toast.error('创建角色失败')
    } finally {
      setSubmitting(false)
    }
  }

  // 编辑角色
  const handleEditCharacter = (character: Character) => {
    router.push(`/dashboard/characters/${character.id}?novelId=${selectedNovelId}`)
  }

  // 删除角色
  const handleDeleteCharacter = async (characterId: string) => {
    try {
      const response = await fetch(`/api/characters/${characterId}`, {
        method: 'DELETE',
      })

      const result = await response.json()

      if (result.success) {
        toast.success('删除成功')
        fetchCharacters()
      } else {
        toast.error(result.error || '删除失败')
      }
    } catch {
      toast.error('删除角色失败')
    }
  }

  // 生成角色头像
  const handleGenerateAvatars = async (characterId: string) => {
    try {
      const response = await fetch(`/api/characters/${characterId}/generate-avatars`, {
        method: 'POST',
      })

      const result = await response.json()

      if (result.success) {
        toast.success('头像生成完成')
        fetchCharacters()
      } else {
        toast.error(result.error || '生成失败')
      }
    } catch {
      toast.error('生成头像失败')
    }
  }
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-text-primary">角色管理</h1>
        <p className="text-text-secondary mt-2">
          管理小说中的所有角色，支持详细设定和多角度头像生成
        </p>
      </div>

      {/* Novel Selector */}
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-text-secondary">选择小说:</span>
            <Select
              value={selectedNovelId || ''}
              onValueChange={handleNovelChange}
              disabled={novelsLoading}
            >
              <SelectTrigger className="w-75">
                <SelectValue placeholder="请选择小说" />
              </SelectTrigger>
              <SelectContent>
                {novels.map((novel) => (
                  <SelectItem key={novel.id} value={novel.id}>
                    {console.log(novel)}
                    {novel.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedNovelId && (
            <Button
              size="lg"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setModalOpen(true)}
            >
              创建新角色
            </Button>
          )}

          {novels.length === 0 && !novelsLoading && (
            <Button
              variant="link"
              icon={<BookOpen className="w-4 h-4" />}
              onClick={() => router.push('/dashboard/novels/new')}
            >
              创建小说
            </Button>
          )}
        </div>
      </Card>

      {/* Character List */}
      {!selectedNovelId ? (
        <Card>
          <Empty
            image={<Users className="w-12 h-12" />}
            description="选择小说后即可管理角色"
          />
        </Card>
      ) : loading ? (
        <Card>
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-cta" />
          </div>
        </Card>
      ) : characters.length === 0 ? (
        <Card>
          <Empty
            image={<Users className="w-12 h-12" />}
            description="开始创建你的第一个角色吧"
          >
            <Button
              size="lg"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setModalOpen(true)}
            >
              创建第一个角色
            </Button>
          </Empty>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {characters.map((character) => (
            <CharacterCard
              key={character.id}
              character={character as Character & {
                avatarUrls?: {
                  front?: string;
                  side?: string;
                  back?: string;
                  expressions?: {
                    neutral?: string;
                    happy?: string;
                    sad?: string;
                    angry?: string;
                    surprised?: string;
                  };
                };
              }}
              onEdit={handleEditCharacter}
              onDelete={handleDeleteCharacter}
              onGenerateAvatars={handleGenerateAvatars}
            />
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="创建新角色"
        width={600}
        footer={null}
      >
        <CharacterForm
          novelId={selectedNovelId || ''}
          onSubmit={handleCreateCharacter}
          onCancel={() => setModalOpen(false)}
          loading={submitting}
        />
      </Modal>
    </div>
  )
}

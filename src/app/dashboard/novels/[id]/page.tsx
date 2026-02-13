import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Button, Card, Tabs, Tag, Modal } from '@/components/ui'
import {
  ArrowLeft,
  Edit,
  Users,
  PlayCircle,
  FileText,
} from 'lucide-react'
import type { Metadata } from "next"

async function getNovel(id: string) {
  try {
    const { prisma } = await import('@/lib/db/prisma')
    const novel = await prisma.novel.findUnique({
      where: { id },
      include: {
        outline: true,
        chapters: {
          orderBy: { chapterNumber: 'asc' },
        },
        characters: {
          orderBy: { name: 'asc' },
        },
        storyboard: true,
      },
    })
    return novel
  } catch (error) {
    console.error('Failed to fetch novel:', error)
    return null
  }
}

const statusColors: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info' | 'purple' | 'secondary'> = {
  DRAFT: 'default',
  OUTLINE: 'info',
  WRITING: 'primary',
  COMPLETED: 'success',
  PUBLISHED: 'purple',
} as const

const statusLabels: Record<string, string> = {
  DRAFT: '草稿',
  OUTLINE: '已规划',
  WRITING: '写作中',
  COMPLETED: '已完成',
  PUBLISHED: '已发布',
}

// Generate dynamic metadata for novel detail page
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const novel = await getNovel(id)

  if (!novel) {
    return {
      title: "小说详情",
    }
  }

  return {
    title: `${novel.title}`,
  }
}

export default async function NovelDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const novel = await getNovel(id)

  if (!novel) {
    notFound()
  }

  const outlineData = novel.outline
    ? (novel.outline as any).chapters
    : null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/novels">
            <Button icon={<ArrowLeft />} />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-text-primary">{novel.title}</h1>
            {novel.subtitle && (
              <p className="text-text-secondary mt-1">{novel.subtitle}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/dashboard/novels/${novel.id}/edit`}>
            <Button icon={<Edit />}>编辑</Button>
          </Link>
          <Link href={`/dashboard/novels/${novel.id}/characters`}>
            <Button icon={<Users />}>角色管理</Button>
          </Link>
          <Link href={`/dashboard/storyboards/new?novelId=${novel.id}`}>
            <Button variant="primary" icon={<PlayCircle />}>
              创建分镜
            </Button>
          </Link>
        </div>
      </div>

      {/* Status Bar */}
      <Card className="bg-bg-tertiary">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-6">
            <div>
              <span className="text-text-secondary text-sm">状态</span>
              <div className="mt-1">
                <Tag color={statusColors[novel.status]}>
                  {statusLabels[novel.status]}
                </Tag>
              </div>
            </div>
            <div>
              <span className="text-text-secondary text-sm">类型</span>
              <div className="mt-1 font-semibold text-text-primary">{novel.genre}</div>
            </div>
            <div>
              <span className="text-text-secondary text-sm">风格</span>
              <div className="mt-1 font-semibold text-text-primary">{novel.style}</div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-text-primary">{novel.chapters.length}</div>
              <div className="text-text-secondary text-sm">已写章节</div>
            </div>
            {outlineData && (
              <div className="text-center">
                <div className="text-2xl font-bold text-text-primary">
                  {Array.isArray(outlineData) ? outlineData.length : 0}
                </div>
                <div className="text-text-secondary text-sm">规划章节</div>
              </div>
            )}
            <div className="text-center">
              <div className="text-2xl font-bold text-text-primary">{novel.characters.length}</div>
              <div className="text-text-secondary text-sm">角色</div>
            </div>
          </div>
        </div>
      </Card>

      {/* Description */}
      {novel.description && (
        <Card title="简介">
          <p className="text-text-secondary whitespace-pre-wrap">{novel.description}</p>
        </Card>
      )}

      {/* Tabs */}
      <Card>
        <Tabs
          defaultActiveKey="outline"
          items={[
            {
              key: 'outline',
              label: `大纲 (${outlineData?.length || 0})`,
              icon: <FileText />,
              children: outlineData && Array.isArray(outlineData) ? (
                <div className="space-y-4">
                  {outlineData.map((chapter: any, index: number) => (
                    <div key={index} className="border-l-2 border-accent-primary pl-4 pb-2">
                      <h4 className="font-semibold text-text-primary">
                        第{chapter.number || index + 1}章: {chapter.title}
                      </h4>
                      <p className="text-text-secondary text-sm mt-1">
                        {chapter.summary || chapter.summary}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-text-secondary">
                  暂无大纲，请先生成大纲
                </div>
              ),
            },
            {
              key: 'chapters',
              label: `章节 (${novel.chapters.length})`,
              children: novel.chapters.length > 0 ? (
                <div className="space-y-3">
                  {novel.chapters.map((chapter) => (
                    <Link
                      key={chapter.id}
                      href={`/dashboard/novels/${novel.id}/chapters/${chapter.id}`}
                    >
                      <Card hoverable className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-semibold text-text-primary">
                              第{chapter.chapterNumber}章: {chapter.title}
                            </h4>
                            <p className="text-text-secondary text-sm mt-1">
                              {chapter.summary || '暂无摘要'}
                            </p>
                          </div>
                          <div className="text-right text-sm text-text-secondary">
                            <div className="text-text-primary">{chapter.wordCount} 字</div>
                            <Tag
                              color={
                                chapter.status === 'COMPLETED'
                                  ? 'success'
                                  : 'primary'
                              }
                            >
                              {chapter.status === 'COMPLETED'
                                ? '已完成'
                                : chapter.status === 'GENERATING'
                                ? '生成中'
                                : '草稿'}
                            </Tag>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-text-secondary">
                  暂无章节，请先生成章节内容
                </div>
              ),
            },
            {
              key: 'characters',
              label: `角色 (${novel.characters.length})`,
              children: (
                <div>
                  <div className="mb-4 flex justify-end">
                    <Link href={`/dashboard/novels/${novel.id}/characters`}>
                      <Button icon={<Users />}>管理角色</Button>
                    </Link>
                  </div>
                  {novel.characters.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {novel.characters.map((character) => (
                        <Card key={character.id}>
                          <h4 className="font-semibold text-lg mb-2 text-text-primary">
                            {character.name}
                          </h4>
                          <p className="text-sm text-text-secondary mb-1">
                            <span className="font-medium text-text-primary">角色:</span>{' '}
                            {character.role}
                          </p>
                          <p className="text-sm text-text-secondary mb-1">
                            <span className="font-medium text-text-primary">外貌:</span>{' '}
                            {character.appearance}
                          </p>
                          <p className="text-sm text-text-secondary mb-1">
                            <span className="font-medium text-text-primary">性格:</span>{' '}
                            {character.personality}
                          </p>
                          {character.background && (
                            <p className="text-sm text-text-secondary mt-2">
                              <span className="font-medium text-text-primary">背景:</span>{' '}
                              {character.background}
                            </p>
                          )}
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-text-secondary">
                      <div className="mb-4">暂无角色信息</div>
                      <Link href={`/dashboard/novels/${novel.id}/characters`}>
                        <Button variant="primary" icon={<Users />}>
                          创建角色
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              ),
            },
          ]}
        />
      </Card>
    </div>
  )
}

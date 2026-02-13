'use client';

/**
 * 分镜编辑页面
 *
 * 支持完整的分镜制作功能：
 * - 场景分析结果展示
 * - 镜头列表和预览
 * - 图像生成和编辑
 * - 角色一致性检查
 */

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  Card,
  Button,
  Tabs,
  Modal,
  Input,
  TextArea,
  Select,
  SelectItem,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Image as ImageIcon,
  Play,
  User,
  Sparkles,
  Eye,
  Grid3x3,
  List,
} from 'lucide-react';
import {
  useStoryboard,
  useStoryboardShots,
  useAnalyzeScenes,
  useGenerateShotImages,
  useUpdateShot,
  useDeleteShot,
} from '@/hooks/use-storyboards';
import { useUIStore } from '@/stores';
import type { Shot, Scene } from '@/types/storyboard';

type ViewMode = 'grid' | 'timeline' | 'detail';

export default function StoryboardEditPage() {
  const router = useRouter();
  const params = useParams();
  const storyboardId = params.id as string;

  const { data: storyboard, isLoading } = useStoryboard(storyboardId);
  const { data: shots, refetch: refetchShots } = useStoryboardShots(storyboardId);
  const { mutate: analyzeScenes, isPending: isAnalyzing } = useAnalyzeScenes();
  const { mutate: generateImages, isPending: isGenerating } = useGenerateShotImages();
  const { mutate: updateShot, isPending: isUpdating } = useUpdateShot();
  const { mutate: deleteShot, isPending: isDeleting } = useDeleteShot();

  const { showNotification, showModal } = useUIStore();

  // UI状态
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedShot, setSelectedShot] = useState<Shot | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingShot, setEditingShot] = useState<Shot | null>(null);

  // 处理场景分析
  const handleAnalyzeScenes = () => {
    analyzeScenes(
      { storyboardId, chapterIds: [] },
      {
        onSuccess: () => {
          showNotification({
            type: 'success',
            title: '场景分析完成',
            message: '已为小说生成分镜场景',
          });
          refetchShots();
        },
        onError: (error) => {
          showNotification({
            type: 'error',
            title: '场景分析失败',
            message: error.message,
          });
        },
      }
    );
  };

  // 处理图像生成
  const handleGenerateImages = () => {
    // 如果选中了特定镜头，只生成选中的；否则生成所有镜头
    const shotsToGenerate = selectedShot ? [selectedShot] : shots;

    if (!shotsToGenerate || shotsToGenerate.length === 0) {
      showNotification({
        type: 'warning',
        title: '没有镜头',
        message: '请先创建镜头',
      });
      return;
    }

    const shotIds = shotsToGenerate.map((s) => s.id);
    generateImages(
      { storyboardId, shotIds },
      {
        onSuccess: () => {
          showNotification({
            type: 'success',
            title: '图像生成完成',
            message: selectedShot
              ? `已生成选中的镜头图像`
              : `已生成${shotsToGenerate.length}张镜头图像`,
          });
          refetchShots();
        },
        onError: (error) => {
          showNotification({
            type: 'error',
            title: '图像生成失败',
            message: error.message,
          });
        },
      }
    );
  };

  // 处理镜头编辑
  const handleEditShot = (shot: Shot) => {
    setEditingShot({ ...shot });
    setEditModalOpen(true);
  };

  // 保存镜头编辑
  const handleSaveShot = () => {
    if (!editingShot) return;

    updateShot(
      {
        storyboardId,
        shotId: editingShot.id,
        data: {
          shotType: editingShot.shotType,
          angle: editingShot.angle,
          movement: editingShot.movement,
          duration: editingShot.duration,
          description: editingShot.description,
          dialogue: editingShot.dialogue,
          audioPrompt: editingShot.audioPrompt,
          imagePrompt: editingShot.imagePrompt,
        },
      },
      {
        onSuccess: () => {
          setEditModalOpen(false);
          setEditingShot(null);
          refetchShots();
          showNotification({
            type: 'success',
            title: '镜头已保存',
            message: '镜头信息更新成功',
          });
        },
        onError: (error) => {
          showNotification({
            type: 'error',
            title: '保存失败',
            message: error.message,
          });
        },
      }
    );
  };

  // 删除镜头
  const handleDeleteShot = (shotId: string) => {
    showModal({
      title: '确认删除',
      content: '确定要删除这个镜头吗？',
      onConfirm: () => {
        deleteShot(
          { storyboardId, shotId },
          {
            onSuccess: () => {
              refetchShots();
              showNotification({
                type: 'success',
                title: '镜头已删除',
                message: '',
              });
            },
            onError: (error) => {
              showNotification({
                type: 'error',
                title: '删除失败',
                message: error.message,
              });
            },
          }
        );
      },
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-secondary">加载中...</p>
        </div>
      </div>
    );
  }

  if (!storyboard) {
    return <div className="p-6 text-center text-text-secondary">分镜不存在</div>;
  }

  return (
    <div className="pace-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-bg-secondary rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-text-secondary" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">
              {storyboard.visualStyle}风格分镜
            </h1>
            <p className="text-text-secondary mt-1">
              {storyboard.aspectRatio} · {shots?.length || 0}个镜头
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button icon={<Sparkles />} onClick={handleAnalyzeScenes} loading={isAnalyzing}>
            分析场景
          </Button>
          <Button
            icon={<ImageIcon />}
            onClick={handleGenerateImages}
            loading={isGenerating}
            disabled={!shots || shots.length === 0}
          >
            生成图像
          </Button>
        </div>
      </div>

      {/* 视图模式切换 */}
      <Card className="bg-bg-tertiary">
        <div className="flex items-center gap-2">
          <span className="text-text-secondary text-sm">视图模式:</span>
          <div className="flex bg-bg-secondary rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded ${viewMode === 'grid' ? 'bg-accent-primary text-white' : 'text-text-secondary hover:bg-bg-tertiary'}`}
            >
              <Grid3x3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`p-2 rounded ${viewMode === 'timeline' ? 'bg-accent-primary text-white' : 'text-text-secondary hover:bg-bg-tertiary'}`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('detail')}
              className={`p-2 rounded ${viewMode === 'detail' ? 'bg-accent-primary text-white' : 'text-text-secondary hover:bg-bg-tertiary'}`}
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>
          <div className="ml-auto text-text-secondary text-sm">{shots?.length || 0} 个镜头</div>
        </div>
      </Card>

      {/* 镜头列表 */}
      {shots && shots.length > 0 ? (
        <>
          {viewMode === 'grid' && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {shots.map((shot, index) => (
                <Card
                  key={shot.id}
                  hoverable
                  onClick={() => setSelectedShot(shot)}
                  className={`overflow-hidden ${selectedShot?.id === shot.id ? 'ring-2 ring-accent-primary' : ''}`}
                >
                  {shot.imageUrl ? (
                    <div className="aspect-video bg-bg-secondary relative">
                      <img
                        src={shot.imageUrl}
                        alt={shot.description}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-bg-secondary flex items-center justify-center">
                      <ImageIcon className="w-12 h-12 text-text-secondary" />
                    </div>
                  )}
                  <div className="p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-text-secondary">镜头 {index + 1}</span>
                      <span className="text-xs text-text-secondary">{shot.duration}s</span>
                    </div>
                    <div className="text-sm font-medium text-text-primary mb-1">
                      {shot.shotType}
                    </div>
                    <div className="text-xs text-text-secondary line-clamp-2">
                      {shot.description}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {viewMode === 'timeline' && (
            <Card>
              <div className="space-y-2">
                {shots.map((shot, index) => (
                  <div
                    key={shot.id}
                    onClick={() => setSelectedShot(shot)}
                    className={`flex items-center gap-4 p-3 rounded-lg cursor-pointer transition-colors ${selectedShot?.id === shot.id ? 'bg-accent-secondary' : 'hover:bg-bg-secondary'}`}
                  >
                    <div className="w-16 h-9 bg-bg-secondary rounded overflow-hidden shrink-0">
                      {shot.imageUrl ? (
                        <img src={shot.imageUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-text-secondary" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-text-primary">
                          镜头 {index + 1}
                        </span>
                        <span className="text-xs text-text-secondary">{shot.shotType}</span>
                      </div>
                      <div className="text-xs text-text-secondary truncate">{shot.description}</div>
                    </div>
                    <div className="text-xs text-text-secondary">{shot.duration}s</div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        icon={<Edit />}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditShot(shot);
                        }}
                      />
                      <Button
                        size="sm"
                        icon={<Trash2 />}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteShot(shot.id);
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {viewMode === 'detail' && selectedShot && (
            <Card title={`镜头 ${shots.indexOf(selectedShot) + 1}`}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 图像预览 */}
                <div>
                  {selectedShot.imageUrl ? (
                    <div className="aspect-video bg-bg-secondary rounded-lg overflow-hidden">
                      <img
                        src={selectedShot.imageUrl}
                        alt={selectedShot.description}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-bg-secondary rounded-lg flex items-center justify-center">
                      <ImageIcon className="w-16 h-16 text-text-secondary" />
                    </div>
                  )}
                </div>

                {/* 镜头信息 */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-text-secondary text-sm mb-1">镜头类型</label>
                    <div className="text-text-primary">{selectedShot.shotType}</div>
                  </div>

                  <div>
                    <label className="block text-text-secondary text-sm mb-1">镜头角度</label>
                    <div className="text-text-primary">{selectedShot.angle}</div>
                  </div>

                  <div>
                    <label className="block text-text-secondary text-sm mb-1">运镜方式</label>
                    <div className="text-text-primary">{selectedShot.movement}</div>
                  </div>

                  <div>
                    <label className="block text-text-secondary text-sm mb-1">时长</label>
                    <div className="text-text-primary">{selectedShot.duration}秒</div>
                  </div>

                  <div>
                    <label className="block text-text-secondary text-sm mb-1">描述</label>
                    <div className="text-text-primary">{selectedShot.description}</div>
                  </div>

                  {selectedShot.imagePrompt && (
                    <div>
                      <label className="block text-text-secondary text-sm mb-1">图像提示词</label>
                      <div className="text-text-secondary text-sm bg-bg-secondary p-2 rounded max-h-32 overflow-auto">
                        {selectedShot.imagePrompt}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button icon={<Edit />} onClick={() => handleEditShot(selectedShot)}>
                      编辑
                    </Button>
                    <Button
                      icon={<Trash2 />}
                      variant="default"
                      onClick={() => handleDeleteShot(selectedShot.id)}
                    >
                      删除
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </>
      ) : (
        <Card className="text-center py-12 text-text-secondary">
          <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="mb-4">暂无镜头，请先分析场景生成分镜</p>
          <Button icon={<Sparkles />} onClick={handleAnalyzeScenes}>
            开始分析场景
          </Button>
        </Card>
      )}

      {/* 编辑模态框 */}
      <Modal
        title="编辑镜头"
        open={editModalOpen}
        onCancel={() => {
          setEditModalOpen(false);
          setEditingShot(null);
        }}
        onOk={handleSaveShot}
        width={600}
      >
        {editingShot && (
          <div className="space-y-4">
            <div>
              <label className="block text-text-secondary text-sm mb-1">镜头类型</label>
              <Select
                value={editingShot.shotType}
                onValueChange={(value) =>
                  setEditingShot({ ...editingShot, shotType: value as any })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择镜头类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="全景">全景</SelectItem>
                  <SelectItem value="中景">中景</SelectItem>
                  <SelectItem value="特写">特写</SelectItem>
                  <SelectItem value="大特写">大特写</SelectItem>
                  <SelectItem value="俯视">俯视</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-text-secondary text-sm mb-1">运镜方式</label>
              <Select
                value={editingShot.movement ?? undefined}
                onValueChange={(value) => setEditingShot({ ...editingShot, movement: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择运镜方式" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="固定">固定</SelectItem>
                  <SelectItem value="摇镜">摇镜</SelectItem>
                  <SelectItem value="倾斜">倾斜</SelectItem>
                  <SelectItem value="推拉">推拉</SelectItem>
                  <SelectItem value="移动">移动</SelectItem>
                  <SelectItem value="跟拍">跟拍</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-text-secondary text-sm mb-1">时长（秒）</label>
              <Input
                type="number"
                value={editingShot.duration}
                onChange={(e) =>
                  setEditingShot({ ...editingShot, duration: parseFloat(e.target.value) })
                }
                min={0.5}
                max={30}
                step={0.5}
              />
            </div>

            <div>
              <label className="block text-text-secondary text-sm mb-1">描述</label>
              <TextArea
                value={editingShot.description}
                onChange={(e) => setEditingShot({ ...editingShot, description: e.target.value })}
                rows={3}
              />
            </div>

            <div>
              <label className="block text-text-secondary text-sm mb-1">图像提示词</label>
              <TextArea
                value={editingShot.imagePrompt || ''}
                onChange={(e) => setEditingShot({ ...editingShot, imagePrompt: e.target.value })}
                rows={4}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

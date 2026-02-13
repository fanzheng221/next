'use client';

import React, { useState } from 'react';
import { Card, Button, Tag, Modal, Spin } from '@/components/ui';
import { Edit, Trash2, User, Eye, Image as ImageIcon, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import type { Character } from '@/types/novel';
import { cn } from '@/lib/utils';

interface CharacterCardProps {
  character: Character & {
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
  };
  onEdit?: (character: Character) => void;
  onDelete?: (characterId: string) => void;
  onGenerateAvatars?: (characterId: string) => void;
}

export const CharacterCard: React.FC<CharacterCardProps> = ({
  character,
  onEdit,
  onDelete,
  onGenerateAvatars,
}) => {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState('');
  const [generating, setGenerating] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const handlePreview = (imageUrl: string) => {
    setPreviewImage(imageUrl);
    setPreviewOpen(true);
  };

  const handleDelete = () => {
    onDelete?.(character.id);
    setDeleteOpen(false);
    toast.success('删除成功');
  };

  const handleGenerateAvatars = async () => {
    setGenerating(true);
    try {
      await onGenerateAvatars?.(character.id);
      toast.success('头像生成完成');
    } catch {
      toast.error('头像生成失败');
    } finally {
      setGenerating(false);
    }
  };

  const hasAvatars =
    character.avatarUrls?.front || (character as any).avatarFrontUrl || character.avatarUrl;

  const avatarUrl =
    character.avatarUrls?.front || (character as any).avatarFrontUrl || character.avatarUrl;

  const expressions = character.avatarUrls?.expressions || {};

  return (
    <>
      <Card hoverable className="h-full flex flex-col">
        {/* Cover Image */}
        <div className="relative h-48 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-900 flex items-center justify-center overflow-hidden">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={character.name}
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => handlePreview(avatarUrl)}
            />
          ) : (
            <User className="w-16 h-16 text-gray-400" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-text-primary">{character.name}</h3>
            <Tag color="info">{character.role}</Tag>
          </div>

          {/* Description */}
          <div className="space-y-2 text-sm">
            <div className="line-clamp-2">
              <span className="font-medium text-text-primary">外貌：</span>
              <span className="text-text-secondary">{character.appearance}</span>
            </div>
            <div className="line-clamp-2">
              <span className="font-medium text-text-primary">性格：</span>
              <span className="text-text-secondary">{character.personality}</span>
            </div>
            {character.background && (
              <div className="line-clamp-2">
                <span className="font-medium text-text-primary">背景：</span>
                <span className="text-text-secondary">{character.background}</span>
              </div>
            )}
          </div>

          {/* Avatar Generation Button */}
          <div className="pt-2 border-t border-glass-border">
            <Button
              variant={hasAvatars ? 'outline' : 'primary'}
              size="sm"
              icon={<ImageIcon className="w-4 h-4" />}
              onClick={handleGenerateAvatars}
              loading={generating}
              block
              className="w-full"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  生成中...
                </>
              ) : hasAvatars ? (
                '重新生成头像'
              ) : (
                '生成角色头像'
              )}
            </Button>
          </div>

          {/* Expression Avatars */}
          {expressions.neutral && (
            <div className="pt-2">
              <div className="text-xs text-text-secondary mb-2">表情头像：</div>
              <div className="flex flex-wrap gap-2">
                {expressions.neutral && (
                  <div
                    className="w-10 h-10 rounded overflow-hidden cursor-pointer border border-border hover:border-cta transition-colors"
                    onClick={() => handlePreview(expressions.neutral!)}
                  >
                    <img
                      src={expressions.neutral}
                      alt="neutral"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                {expressions.happy && (
                  <div
                    className="w-10 h-10 rounded overflow-hidden cursor-pointer border border-border hover:border-cta transition-colors"
                    onClick={() => handlePreview(expressions.happy!)}
                  >
                    <img
                      src={expressions.happy}
                      alt="happy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                {expressions.sad && (
                  <div
                    className="w-10 h-10 rounded overflow-hidden cursor-pointer border border-border hover:border-cta transition-colors"
                    onClick={() => handlePreview(expressions.sad!)}
                  >
                    <img src={expressions.sad} alt="sad" className="w-full h-full object-cover" />
                  </div>
                )}
                {expressions.angry && (
                  <div
                    className="w-10 h-10 rounded overflow-hidden cursor-pointer border border-border hover:border-cta transition-colors"
                    onClick={() => handlePreview(expressions.angry!)}
                  >
                    <img
                      src={expressions.angry}
                      alt="angry"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                {expressions.surprised && (
                  <div
                    className="w-10 h-10 rounded overflow-hidden cursor-pointer border border-border hover:border-cta transition-colors"
                    onClick={() => handlePreview(expressions.surprised!)}
                  >
                    <img
                      src={expressions.surprised}
                      alt="surprised"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-2 border-t border-glass-border">
            <Button
              variant="ghost"
              size="icon-sm"
              icon={<Eye className="w-4 h-4" />}
              onClick={() => avatarUrl && handlePreview(avatarUrl)}
              disabled={!hasAvatars}
              className="flex-1"
            />
            <Button
              variant="ghost"
              size="icon-sm"
              icon={<Edit className="w-4 h-4" />}
              onClick={() => onEdit?.(character)}
              className="flex-1"
            />
            <Button
              variant="ghost"
              size="icon-sm"
              icon={<Trash2 className="w-4 h-4" />}
              onClick={() => setDeleteOpen(true)}
              className="flex-1"
            />
          </div>
        </div>
      </Card>

      {/* Preview Modal */}
      <Modal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title={character.name}
        width={800}
        footer={null}
      >
        <img src={previewImage} alt={character.name} className="w-full rounded-lg" />
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="确认删除"
        description={`确定要删除角色「${character.name}」吗？此操作不可撤销。`}
        onCancel={() => setDeleteOpen(false)}
        onOk={handleDelete}
        cancelText="取消"
        okText="确认删除"
        width={400}
      />
    </>
  );
};

export default CharacterCard

'use client';

import React, { useEffect } from 'react';
import { Input, TextArea, Button, Field, Label } from '@/components/ui';
import { toast } from 'sonner';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

// 角色表单验证 Schema
const characterSchema = z.object({
  name: z.string().min(1, '角色名称不能为空'),
  role: z.string().min(1, '角色定位不能为空'),
  appearance: z.string().min(1, '外貌描述不能为空'),
  personality: z.string().min(1, '性格特点不能为空'),
  background: z.string().optional(),
  avatarPrompt: z.string().optional(),
});

export type CharacterFormData = z.infer<typeof characterSchema>;

interface CharacterFormProps {
  novelId: string;
  initialValues?: Partial<CharacterFormData>;
  onSubmit: (data: CharacterFormData) => Promise<void>;
  onCancel?: () => void;
  loading?: boolean;
}

const roleOptions = [
  { label: '主角', value: '主角' },
  { label: '反派', value: '反派' },
  { label: '配角', value: '配角' },
  { label: '导师', value: '导师' },
  { label: '助手', value: '助手' },
  { label: '路人', value: '路人' },
  { label: '其他', value: '其他' },
];

export const CharacterForm: React.FC<CharacterFormProps> = ({
  novelId,
  initialValues,
  onSubmit,
  onCancel,
  loading = false,
}) => {
  const form = useForm<CharacterFormData>({
    resolver: zodResolver(characterSchema),
    defaultValues: initialValues || {
      name: '',
      role: '配角',
      appearance: '',
      personality: '',
      background: '',
      avatarPrompt: '',
    },
  });

  useEffect(() => {
    if (initialValues) {
      Object.entries(initialValues).forEach(([key, value]) => {
        if (value !== undefined) {
          form.setValue(key as keyof CharacterFormData, value as any);
        }
      });
    }
  }, [initialValues, form]);

  const handleSubmit = async (data: CharacterFormData) => {
    try {
      await onSubmit(data);
      form.reset();
    } catch {
      toast.error('提交失败');
    }
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
      {/* 角色名称 */}
      <Field>
        <Label htmlFor="name">角色名称</Label>
        <Input id="name" placeholder="例如：张三、李四" {...form.register('name')} />
        {form.formState.errors.name && (
          <p className="text-sm text-error mt-1">{form.formState.errors.name.message}</p>
        )}
      </Field>

      {/* 角色定位 */}
      <Field>
        <Label htmlFor="role">角色定位</Label>
        <select
          id="role"
          className="w-full px-4 py-3 rounded-lg border border-glass-border bg-bg-card text-text-primary focus:outline-none focus:ring-2 focus:ring-cta/50"
          {...form.register('role')}
        >
          {roleOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {form.formState.errors.role && (
          <p className="text-sm text-error mt-1">{form.formState.errors.role.message}</p>
        )}
      </Field>

      {/* 外貌描述 */}
      <Field>
        <Label htmlFor="appearance">外貌描述</Label>
        <TextArea
          id="appearance"
          rows={4}
          placeholder="例如：身材高大，约180cm，黑色短发，眼神坚毅，身穿黑色长袍，腰间佩剑..."
          {...form.register('appearance')}
        />
        <p className="text-xs text-text-secondary mt-1">
          详细描述角色的身高、体型、发型、五官、穿着等特征
        </p>
        {form.formState.errors.appearance && (
          <p className="text-sm text-error mt-1">{form.formState.errors.appearance.message}</p>
        )}
      </Field>

      {/* 性格特点 */}
      <Field>
        <Label htmlFor="personality">性格特点</Label>
        <TextArea
          id="personality"
          rows={4}
          placeholder="例如：坚毅勇敢，重情重义，不畏强权，但也有时会冲动行事..."
          {...form.register('personality')}
        />
        <p className="text-xs text-text-secondary mt-1">描述角色的性格、价值观、行为方式等</p>
        {form.formState.errors.personality && (
          <p className="text-sm text-error mt-1">{form.formState.errors.personality.message}</p>
        )}
      </Field>

      {/* 背景故事 */}
      <Field>
        <Label htmlFor="background">背景故事（可选）</Label>
        <TextArea
          id="background"
          rows={4}
          placeholder="例如：出身名门，家族被灭门后独自流浪，为了复仇而苦练剑术..."
          {...form.register('background')}
        />
        <p className="text-xs text-text-secondary mt-1">描述角色的出身、经历、动机等背景信息</p>
      </Field>

      {/* 头像生成提示词 */}
      <Field>
        <Label htmlFor="avatarPrompt">头像生成提示词（可选）</Label>
        <TextArea
          id="avatarPrompt"
          rows={3}
          placeholder="例如：年轻英俊剑客，黑色长发，身穿古代长袍，手持长剑，英气逼人..."
          {...form.register('avatarPrompt')}
        />
        <p className="text-xs text-text-secondary mt-1">
          如果需要自定义头像生成提示词，可以在这里输入（留空则自动生成）
        </p>
      </Field>

      {/* Actions */}
      <div className="flex gap-3 pt-4">
        <Button type="submit" loading={loading}>
          保存角色
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            取消
          </Button>
        )}
      </div>
    </form>
  );
};

export default CharacterForm

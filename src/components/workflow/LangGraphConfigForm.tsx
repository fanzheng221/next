/**
 * LangGraph 配置表单组件
 *
 * 用于配置 LangGraph 工作流参数
 */

"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea as TextArea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LangGraphWorkflowConfig } from "@/lib/api/langgraph-client";

// ============ 验证 Schema ============

const langGraphConfigSchema = z.object({
  title: z.string().min(1, "小说标题不能为空"),
  genre: z.string().min(1, "类型不能为空"),
  theme: z.string().min(1, "主题不能为空"),
  chapterCount: z.number().min(1, "章节数量至少为1").max(100, "章节数量最多为100"),
  visualStyle: z.string().optional(),
  aspectRatio: z.enum(["16:9", "9:16", "4:3", "1:1"]).optional(),
  useVeo: z.boolean().optional(),
  voice: z.string().optional(),
  rate: z.number().min(0.5, "语速至少为0.5").max(2.0, "语速最多为2.0").optional(),
});

type LangGraphConfigFormData = z.infer<typeof langGraphConfigSchema>;

// ============ 常量 ============

const GENRE_OPTIONS = [
  { value: "奇幻", label: "奇幻" },
  { value: "科幻", label: "科幻" },
  { value: "玄幻", label: "玄幻" },
  { value: "武侠", label: "武侠" },
  { value: "都市", label: "都市" },
  { value: "历史", label: "历史" },
  { value: "军事", label: "军事" },
  { value: "悬疑", label: "悬疑" },
  { value: "爱情", label: "爱情" },
  { value: "其他", label: "其他" },
];

const ASPECT_RATIO_OPTIONS = [
  { value: "16:9", label: "16:9 (横屏)" },
  { value: "9:16", label: "9:16 (竖屏)" },
  { value: "4:3", label: "4:3 (标清)" },
  { value: "1:1", label: "1:1 (方形)" },
];

const VOICE_OPTIONS = [
  { value: "zh-CN-XiaoxiaoNeural", label: "晓晓 (女声)" },
  { value: "zh-CN-YunyangNeural", label: "云扬 (男声)" },
  { value: "zh-CN-XiaoyiNeural", label: "晓伊 (女声-温柔)" },
  { value: "zh-CN-YunjianNeural", label: "云健 (男声-沉稳)" },
];

// ============ 类型定义 ============

export interface LangGraphConfigFormProps {
  /** 初始配置 */
  initialValues?: Partial<LangGraphWorkflowConfig>;
  /** 提交回调 */
  onSubmit: (config: LangGraphWorkflowConfig) => void;
  /** 是否正在提交 */
  isSubmitting?: boolean;
}

// ============ 组件 ============

export function LangGraphConfigForm({
  initialValues,
  onSubmit,
  isSubmitting = false,
}: LangGraphConfigFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<LangGraphConfigFormData>({
    resolver: zodResolver(langGraphConfigSchema),
    defaultValues: {
      title: initialValues?.title || "",
      genre: initialValues?.genre || "",
      theme: initialValues?.theme || "",
      chapterCount: initialValues?.chapterCount || 5,
      visualStyle: initialValues?.visualStyle || "",
      aspectRatio: (initialValues?.aspectRatio || "16:9") as "16:9" | "9:16" | "4:3" | "1:1",
      useVeo: initialValues?.useVeo ?? true,
      voice: initialValues?.voice || "zh-CN-XiaoxiaoNeural",
      rate: initialValues?.rate || 1.0,
    },
  });

  const useVeo = watch("useVeo");
  const rate = watch("rate");

  const onFormSubmit = (data: LangGraphConfigFormData) => {
    const config: LangGraphWorkflowConfig = {
      userId: initialValues?.userId || "current-user", // 应该从认证上下文获取
      ...data,
    };
    onSubmit(config);
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleSubmit(onFormSubmit)(e);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      <FieldGroup>
        {/* 基本信息 */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">基本信息</h3>

          <Field data-invalid={!!errors.title}>
            <FieldLabel htmlFor="title">小说标题</FieldLabel>
            <Input
              id="title"
              placeholder="请输入小说标题"
              disabled={isSubmitting}
              {...register("title")}
            />
            {errors.title && <FieldError>{errors.title.message}</FieldError>}
          </Field>

          <Field data-invalid={!!errors.genre}>
            <FieldLabel htmlFor="genre">类型</FieldLabel>
            <Select
              value={watch("genre")}
              onValueChange={(value) => setValue("genre", value)}
              disabled={isSubmitting}
            >
              <SelectTrigger id="genre">
                <SelectValue placeholder="请选择小说类型" />
              </SelectTrigger>
              <SelectContent>
                {GENRE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.genre && <FieldError>{errors.genre.message}</FieldError>}
          </Field>

          <Field data-invalid={!!errors.theme}>
            <FieldLabel htmlFor="theme">主题</FieldLabel>
            <Input
              id="theme"
              placeholder="例如：冒险、成长、友谊..."
              disabled={isSubmitting}
              {...register("theme")}
            />
            {errors.theme && <FieldError>{errors.theme.message}</FieldError>}
          </Field>

          <Field data-invalid={!!errors.chapterCount}>
            <FieldLabel htmlFor="chapterCount">章节数量</FieldLabel>
            <div className="flex items-center gap-4">
              <Input
                id="chapterCount"
                type="number"
                min={1}
                max={100}
                disabled={isSubmitting}
                {...register("chapterCount", { valueAsNumber: true })}
                className="w-24"
              />
              <span className="text-sm text-muted-foreground">
                共 {watch("chapterCount")} 章
              </span>
            </div>
            {errors.chapterCount && <FieldError>{errors.chapterCount.message}</FieldError>}
          </Field>
        </div>

        {/* 视觉配置 */}
        <div className="space-y-4 pt-4 border-t">
          <h3 className="text-lg font-semibold">视觉配置</h3>

          <Field>
            <FieldLabel htmlFor="visualStyle">视觉风格</FieldLabel>
            <Input
              id="visualStyle"
              placeholder="例如：电影感、动漫风、写实风格..."
              disabled={isSubmitting}
              {...register("visualStyle")}
            />
            <FieldDescription>
              描述你期望的视觉风格，这会影响画面生成效果
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="aspectRatio">宽高比</FieldLabel>
            <Select
              value={watch("aspectRatio")}
              onValueChange={(value) => setValue("aspectRatio", value as any)}
              disabled={isSubmitting}
            >
              <SelectTrigger id="aspectRatio">
                <SelectValue placeholder="请选择宽高比" />
              </SelectTrigger>
              <SelectContent>
                {ASPECT_RATIO_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="useVeo"
                disabled={isSubmitting}
                {...register("useVeo")}
                className="w-4 h-4 rounded border-gray-300"
              />
              <FieldLabel htmlFor="useVeo" className="cursor-pointer">
                使用 Veo 生成视频
              </FieldLabel>
            </div>
            <FieldDescription>
              启用后将使用 Google Veo 模型生成高质量视频
            </FieldDescription>
          </Field>
        </div>

        {/* TTS 配置 */}
        <div className="space-y-4 pt-4 border-t">
          <h3 className="text-lg font-semibold">语音配音</h3>

          <Field>
            <FieldLabel htmlFor="voice">音色</FieldLabel>
            <Select
              value={watch("voice")}
              onValueChange={(value) => setValue("voice", value)}
              disabled={isSubmitting}
            >
              <SelectTrigger id="voice">
                <SelectValue placeholder="请选择音色" />
              </SelectTrigger>
              <SelectContent>
                {VOICE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field data-invalid={!!errors.rate}>
            <FieldLabel htmlFor="rate">语速</FieldLabel>
            <div className="flex items-center gap-4">
              <Slider
                id="rate"
                value={[rate || 1.0]}
                onValueChange={([value]) => setValue("rate", value)}
                min={0.5}
                max={2.0}
                step={0.1}
                disabled={isSubmitting}
                className="flex-1"
                aria-label="语速"
              />
              <span className="text-sm text-muted-foreground w-12 text-right">
                {rate?.toFixed(1)}x
              </span>
            </div>
            {errors.rate && <FieldError>{errors.rate.message}</FieldError>}
            <FieldDescription>
              调整语音播放速度，1.0 为正常速度
            </FieldDescription>
          </Field>
        </div>
      </FieldGroup>

      {/* 提交按钮 */}
      <div className="flex justify-end gap-3">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="min-w-32"
        >
          {isSubmitting ? "启动中..." : "启动工作流"}
        </Button>
      </div>
    </form>
  );
}

// ============ 导出 ============

export default LangGraphConfigForm;

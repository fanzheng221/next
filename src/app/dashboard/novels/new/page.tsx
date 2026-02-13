'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Sparkles, Lightbulb, ArrowLeft, Wand2 } from 'lucide-react';
import {
  Button,
  Modal,
  Progress,
  Input,
  TextArea,
  Card,
  useForm,
  zodResolver,
  z,
} from '@/components/ui';
import { Controller } from 'react-hook-form';
import { Field, FieldLabel, FieldError, FieldDescription, FieldGroup } from '@/components/ui';
import { message } from '@/lib/message';

// ============ 表单 Schema 定义 ============

const novelFormSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(100, '标题不能超过100字符'),
  subtitle: z.string().max(100, '副标题不能超过100字符').optional(),
  description: z.string().max(500, '简介不能超过500字符').optional(),
  genre: z.enum(
    [
      '玄幻',
      '仙侠',
      '都市',
      '科幻',
      '武侠',
      '历史',
      '军事',
      '悬疑',
      '恐怖',
      '言情',
      '青春',
      '其他',
    ],
    {
      message: '请选择小说类型',
    }
  ),
  style: z.enum(
    ['轻松幽默', '严肃沉重', '热血爽文', '温馨治愈', '黑暗压抑', '史诗宏大', '日常流水', '其他'],
    {
      message: '请选择写作风格',
    }
  ),
  idea: z.string().min(10, '创作想法至少需要10个字符').max(5000, '创作想法不能超过5000字符'),
  chapterCount: z.number().int().min(1, '至少1章').max(100, '最多100章'),
});

type NovelFormValues = z.infer<typeof novelFormSchema>;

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
];

const styleOptions = [
  { label: '😄 轻松幽默', value: '轻松幽默' },
  { label: '😔 严肃沉重', value: '严肃沉重' },
  { label: '🔥 热血爽文', value: '热血爽文' },
  { label: '💊 温馨治愈', value: '温馨治愈' },
  { label: '🌑 黑暗压抑', value: '黑暗压抑' },
  { label: '🏰 史诗宏大', value: '史诗宏大' },
  { label: '📖 日常流水', value: '日常流水' },
  { label: '🎨 其他', value: '其他' },
];

export default function NewNovelPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');

  // Set page title on mount
  useEffect(() => {
    document.title = '创建新小说 | StoryForge AI';
  }, []);

  const form = useForm<NovelFormValues>({
    defaultValues: {
      title: '',
      subtitle: '',
      description: '',
      genre: '玄幻',
      style: '轻松幽默',
      idea: '',
      chapterCount: 20,
    },
    resolver: zodResolver(novelFormSchema),
  });

  const watchedChapterCount = form.watch('chapterCount');

  const onFinish = async (values: NovelFormValues) => {
    setLoading(true);

    try {
      const response = await fetch('/api/novels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        throw new Error('创建小说失败');
      }

      const novelResponse = await response.json();
      const novel = novelResponse.data;
      message.success('小说创建成功！正在生成大纲...');

      // 开始生成大纲
      setGenerating(true);
      setCurrentStep('正在连接智谱AI...');
      setProgress(10);

      await new Promise((resolve) => setTimeout(resolve, 500));
      setCurrentStep('AI 正在分析您的创意...');
      setProgress(30);

      await new Promise((resolve) => setTimeout(resolve, 1000));
      setCurrentStep('正在生成故事大纲...');
      setProgress(60);

      const outlineResponse = await fetch(`/api/novels/${novel.id}/outline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: values.idea,
          chapterCount: values.chapterCount,
          worldBuilding: values.description || '',
        }),
      });

      if (!outlineResponse.ok) {
        throw new Error('生成大纲失败');
      }

      setCurrentStep('正在完善章节规划...');
      setProgress(80);

      await new Promise((resolve) => setTimeout(resolve, 800));
      setProgress(100);
      setCurrentStep('大纲生成完成！');

      await new Promise((resolve) => setTimeout(resolve, 500));
      message.success('小说创建并生成大纲成功！');
      router.push(`/dashboard/novels/${novel.id}`);
    } catch (error: any) {
      message.error(error.message || '创建失败，请重试');
      setGenerating(false);
      setProgress(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="border-b border-white/5 bg-bg-secondary/50 backdrop-blur-sm sticky -top-6 z-10">
        <div className="max-w-4xl mx-auto py-4">
          <Link href="/dashboard/novels">
            <button
              type="button"
              className="flex items-center gap-2 text-text-secondary hover:text-accent-primary transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>返回小说列表</span>
            </button>
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto">
        {/* Page Title */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-xl glass-card border border-accent-primary/20 mb-6">
            <Sparkles className="w-5 h-5 text-accent-primary" />
            <span className="text-sm font-medium text-text-secondary tracking-wide">
              AI 创作助手
            </span>
          </div>
          <h1 className="text-display-sm font-display font-bold text-text-primary mb-4">
            创建您的<span className="gradient-text"> AI 小说</span>
          </h1>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto">
            描述您的创意想法，AI 将为您生成完整的小说大纲和章节内容
          </p>
        </div>

        {/* Form Card */}
        <Card className="mb-8">
          <form id="novel-form" onSubmit={form.handleSubmit(onFinish)} className="space-y-6">
            <FieldGroup>
              {/* Title */}
              <Controller
                control={form.control}
                name="title"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>
                      小说标题 <span className="text-error">*</span>
                    </FieldLabel>
                    <Input
                      id={field.name}
                      placeholder="为您的小说起一个吸引人的名字"
                      aria-invalid={fieldState.invalid}
                      {...field}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={fieldState.error ? [fieldState.error] : []} />
                    )}
                  </Field>
                )}
              />

              {/* Subtitle */}
              <Controller
                control={form.control}
                name="subtitle"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>副标题（可选）</FieldLabel>
                    <Input
                      id={field.name}
                      placeholder="简短的副标题或标语，让读者更了解您的作品"
                      aria-invalid={fieldState.invalid}
                      {...field}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={fieldState.error ? [fieldState.error] : []} />
                    )}
                  </Field>
                )}
              />

              {/* Description */}
              <Controller
                control={form.control}
                name="description"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>小说简介（可选）</FieldLabel>
                    <TextArea
                      id={field.name}
                      rows={3}
                      placeholder="简要描述小说的主要内容、主题或亮点..."
                      aria-invalid={fieldState.invalid}
                      {...field}
                    />
                    <FieldDescription>{field.value?.length || 0}/500</FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={fieldState.error ? [fieldState.error] : []} />
                    )}
                  </Field>
                )}
              />

              {/* Genre and Style Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Controller
                  control={form.control}
                  name="genre"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>
                        小说类型 <span className="text-error">*</span>
                      </FieldLabel>
                      <select
                        id={field.name}
                        {...field}
                        aria-invalid={fieldState.invalid}
                        className="w-full px-4 py-3 bg-bg-tertiary border border-border rounded-xl text-text-primary focus:outline-none focus:border-cta focus:ring-2 focus:ring-cta/50 transition-all appearance-none cursor-pointer"
                      >
                        {genreOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      {fieldState.invalid && (
                        <FieldError errors={fieldState.error ? [fieldState.error] : []} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  control={form.control}
                  name="style"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>
                        写作风格 <span className="text-error">*</span>
                      </FieldLabel>
                      <select
                        id={field.name}
                        {...field}
                        aria-invalid={fieldState.invalid}
                        className="w-full px-4 py-3 bg-bg-tertiary border border-border rounded-xl text-text-primary focus:outline-none focus:border-cta focus:ring-2 focus:ring-cta/50 transition-all appearance-none cursor-pointer"
                      >
                        {styleOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      {fieldState.invalid && (
                        <FieldError errors={fieldState.error ? [fieldState.error] : []} />
                      )}
                    </Field>
                  )}
                />
              </div>

              {/* Creative Idea */}
              <Controller
                control={form.control}
                name="idea"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="flex items-center gap-2">
                      <Lightbulb className="w-5 h-5 text-accent-tertiary" />
                      创作想法 <span className="text-error">*</span>
                    </FieldLabel>
                    <TextArea
                      id={field.name}
                      rows={8}
                      placeholder="例如：一个现代程序员穿越到古代，利用现代知识改变历史的故事。主角性格冷静理性，在古代商业、科技方面大展身手，同时也面临古代社会的各种挑战和危险..."
                      aria-invalid={fieldState.invalid}
                      {...field}
                    />
                    <FieldDescription>
                      💡 提示：描述您想要创作的小说内容、主题、情节、角色设定等，越详细越好（
                      {field.value?.length || 0}/5000）
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={fieldState.error ? [fieldState.error] : []} />
                    )}
                  </Field>
                )}
              />

              {/* Chapter Count Slider */}
              <Controller
                control={form.control}
                name="chapterCount"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>
                      计划章节数:{' '}
                      <span className="text-accent-primary font-semibold">
                        {watchedChapterCount}
                      </span>{' '}
                      章
                    </FieldLabel>
                    <input
                      id={field.name}
                      type="range"
                      min={1}
                      max={100}
                      value={field.value}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                      className="w-full h-2 bg-bg-tertiary rounded-full appearance-none cursor-pointer accent-accent-primary"
                    />
                    <div className="flex justify-between text-xs text-text-tertiary mt-1">
                      <span>1章</span>
                      <span>10章</span>
                      <span>20章</span>
                      <span>30章</span>
                      <span>40章</span>
                      <span>50章</span>
                      <span>60章</span>
                      <span>70章</span>
                      <span>80章</span>
                      <span>90章</span>
                      <span>100章</span>
                    </div>
                    {fieldState.invalid && (
                      <FieldError errors={fieldState.error ? [fieldState.error] : []} />
                    )}
                  </Field>
                )}
              />

              {/* Submit Button */}
              <Button
                form="novel-form"
                type="submit"
                disabled={loading}
                loading={loading}
                variant="primary"
                className="w-full py-4"
                icon={<Wand2 className="w-5 h-5" />}
              >
                开始创作 AI 小说
              </Button>
            </FieldGroup>
          </form>
        </Card>

        {/* Tips */}
        <Card>
          <h3 className="text-lg font-display font-semibold text-text-primary mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent-primary" />
            创作小贴士
          </h3>
          <ul className="space-y-3 text-sm text-text-secondary">
            <li className="flex items-start gap-3">
              <span className="text-accent-primary mt-1">✦</span>
              <span>详细的创意描述能帮助 AI 生成更符合您预期的内容</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-accent-primary mt-1">✦</span>
              <span>可以设定主角性格、世界背景、主要冲突等元素</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-accent-primary mt-1">✦</span>
              <span>AI 将根据您的设定自动生成角色、情节和对话</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-accent-primary mt-1">✦</span>
              <span>生成后您还可以继续编辑和完善每个章节</span>
            </li>
          </ul>
        </Card>
      </div>

      {/* Generation Modal */}
      <Modal
        open={generating}
        size="md"
        closable={false}
        title="AI 创作中" // 屏幕阅读器可访问标题
        description={currentStep}
      >
        <div className="py-8 text-center">
          <div className="w-20 h-20 mx-auto mb-6 relative">
            <div className="absolute inset-0 rounded-full bg-accent-primary/20 animate-ping" />
            <div className="relative w-20 h-20 rounded-full bg-linear-to-br from-accent-primary to-accent-primary/70 flex items-center justify-center">
              <Wand2 className="w-10 h-10 text-white animate-pulse" />
            </div>
          </div>

          <h3 className="text-xl font-display font-semibold text-text-primary mb-2">
            AI 正在为您创作
          </h3>
          <p className="text-text-secondary mb-6">{currentStep}</p>

          <Progress percent={progress} className="mb-4" />

          <p className="text-xs text-text-muted">这可能需要几秒钟时间，请稍候...</p>
        </div>
      </Modal>
    </div>
  );
}

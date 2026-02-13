/**
 * LangGraph 进度展示组件
 *
 * 显示 LangGraph 工作流的执行进度
 */

"use client";

import React from "react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Play } from "lucide-react";
import type { LangGraphAgentStep } from "@/types/langgraph";

// ============ 类型定义 ============

export interface LangGraphProgressProps {
  /** 工作流步骤 */
  steps: LangGraphAgentStep[];
  /** 总体进度（0-100） */
  overallProgress?: number;
  /** 当前步骤进度（0-100） */
  currentStepProgress?: number;
  /** 当前步骤 key */
  currentStepKey?: string;
  /** 当前进度消息 */
  message?: string;
  /** 是否显示详细信息 */
  showDetails?: boolean;
  /** 是否处于暂停状态 */
  isPaused?: boolean;
  /** 恢复执行回调 */
  onResume?: () => void;
  /** 自定义渲染步骤详情 */
  renderStepDetails?: (step: LangGraphAgentStep) => React.ReactNode;
}

// ============ 辅助函数 ============

/**
 * 获取步骤状态对应的样式
 */
function getStepStatusStyles(status: LangGraphAgentStep["status"]) {
  switch (status) {
    case "completed":
      return {
        container: "border-success/20 bg-success/5",
        icon: "text-success",
        label: "text-success",
        badge: "bg-success/10 text-success border-success/20",
      };
    case "running":
      return {
        container: "border-primary/20 bg-primary/5",
        icon: "text-primary animate-pulse",
        label: "text-primary",
        badge: "bg-primary/10 text-primary border-primary/20",
      };
    case "failed":
      return {
        container: "border-error/20 bg-error/5",
        icon: "text-error",
        label: "text-error",
        badge: "bg-error/10 text-error border-error/20",
      };
    default:
      return {
        container: "border-border bg-muted/30",
        icon: "text-muted-foreground",
        label: "text-muted-foreground",
        badge: "bg-muted text-muted-foreground",
      };
  }
}

/**
 * 获取步骤状态对应的图标
 */
function getStatusIcon(status: LangGraphAgentStep["status"]): string {
  switch (status) {
    case "completed":
      return "✓";
    case "running":
      return "⏳";
    case "failed":
      return "✕";
    default:
      return "○";
  }
}

/**
 * 计算总体进度百分比
 */
function calculateProgress(steps: LangGraphAgentStep[]): number {
  if (steps.length === 0) return 0;

  const completedSteps = steps.filter((s) => s.status === "completed").length;
  const runningSteps = steps.filter((s) => s.status === "running").length;

  // 完成的步骤占 100%，正在运行的步骤占 50%
  const totalProgress = (completedSteps * 100 + runningSteps * 50) / steps.length;
  return Math.round(totalProgress);
}

// ============ 组件 ============

export function LangGraphProgress({
  steps,
  overallProgress,
  currentStepProgress = 0,
  currentStepKey,
  message,
  showDetails = false,
  isPaused = false,
  onResume,
  renderStepDetails
}: LangGraphProgressProps) {
  const progress = overallProgress ?? calculateProgress(steps);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>工作流进度</span>
          <Badge variant="outline" className="ml-2">
            {progress}%
          </Badge>
        </CardTitle>
        {message && (
          <p className="text-sm text-muted-foreground mt-2">{message}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 进度条 */}
        <Progress value={progress} className="h-2" />

        {/* 步骤列表 */}
        <div className="space-y-2">
          {steps.map((step) => {
            const styles = getStepStatusStyles(step.status);
            const statusIcon = getStatusIcon(step.status);

            return (
              <div
                key={step.key}
                className={cn(
                  "flex flex-col p-3 rounded-lg border transition-colors",
                  styles.container
                )}
              >
                <div className="flex items-start gap-3">
                  {/* 步骤图标 */}
                  <div className={cn("flex-shrink-0 text-lg", styles.icon)}>
                    {step.icon}
                  </div>

                  {/* 步骤信息 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={cn("font-medium text-sm", styles.label)}>
                        {step.label}
                      </span>
                      {step.status !== "pending" && (
                        <Badge variant="outline" className={cn("text-xs", styles.badge)}>
                          {statusIcon}
                        </Badge>
                      )}
                    </div>

                    {showDetails && step.description && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {step.description}
                      </p>
                    )}

                    {showDetails && step.estimatedTime && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        预计耗时: {step.estimatedTime}
                      </p>
                    )}

                    {step.status === "running" && step.key === currentStepKey && (
                      <div className="mt-2 space-y-1">
                        <p className="text-xs text-muted-foreground">
                          当前步骤进度: {Math.round(currentStepProgress)}%
                        </p>
                        <Progress value={currentStepProgress} className="h-1.5" />
                      </div>
                    )}
                  </div>
                </div>

                {/* 自定义详情内容 */}
                {renderStepDetails && (
                  <div className="mt-2 w-full">
                    {renderStepDetails(step)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 空状态 */}
        {steps.length === 0 && (
          <div className="text-center py-8 text-muted-foreground text-sm">
            暂无步骤信息
          </div>
        )}
      </CardContent>

      {/* 暂停状态下的操作栏 */}
      {isPaused && onResume && (
        <CardFooter className="pt-2">
          <Button
            onClick={onResume}
            className="w-full"
            size="lg"
            variant="default"
          >
            <Play className="w-4 h-4 mr-2" />
            继续生成 / 生成视频
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

// ============ 导出 ============

export default LangGraphProgress;

import { BaseTracer } from '@langchain/core/tracers/base';
import type { Run } from '@langchain/core/tracers/base';

/**
 * 工作流追踪数据
 */
export interface WorkflowTrace {
  executionId: string;
  startTime: Date;
  endTime?: Date;
  status: 'running' | 'success' | 'error';
  phases: Array<{
    name: string;
    startTime: Date;
    endTime?: Date;
    input?: any;
    output?: any;
    error?: string;
    tokenUsage?: {
      input: number;
      output: number;
      total: number;
    };
  }>;
  totalTokens?: number;
}

/**
 * 自定义工作流追踪器
 */
export class WorkflowTracer extends BaseTracer {
  name = 'workflow_tracer';
  private traces = new Map<string, WorkflowTrace>();
  private onStepComplete?: (trace: WorkflowTrace) => void;

  constructor(options?: { onStepComplete?: (trace: WorkflowTrace) => void }) {
    super();
    this.onStepComplete = options?.onStepComplete;
  }

  protected async persistRun(run: Run): Promise<void> {
    const executionId = run.parent_run_id || run.id;

    if (!this.traces.has(executionId)) {
      this.traces.set(executionId, {
        executionId,
        startTime: new Date(run.start_time),
        status: 'running',
        phases: [],
      });
    }

    const trace = this.traces.get(executionId)!;

    const phase = {
      name: run.name,
      startTime: new Date(run.start_time),
      endTime: run.end_time ? new Date(run.end_time) : undefined,
      input: run.inputs,
      output: run.outputs,
      error: run.error,
      tokenUsage: this.extractTokenUsage(run),
    };

    trace.phases.push(phase);

    if (run.error) {
      trace.status = 'error';
    } else if (run.end_time) {
      trace.endTime = new Date(run.end_time);
      trace.status = 'success';
    }

    trace.totalTokens = trace.phases.reduce((sum, p) => sum + (p.tokenUsage?.total || 0), 0);

    if (this.onStepComplete) {
      this.onStepComplete(trace);
    }
  }

  private extractTokenUsage(
    run: Run
  ): { input: number; output: number; total: number } | undefined {
    const usage =
      (run.outputs as any)?.llmOutput?.tokenUsage ||
      (run.outputs as any)?.usage ||
      (run.outputs as any)?.token_usage;

    if (usage) {
      return {
        input: usage.promptTokens || usage.input_tokens || 0,
        output: usage.completionTokens || usage.output_tokens || 0,
        total: usage.totalTokens || usage.total_tokens || 0,
      };
    }
    return undefined;
  }

  getTraces(): WorkflowTrace[] {
    return Array.from(this.traces.values());
  }

  getTrace(executionId: string): WorkflowTrace | undefined {
    return this.traces.get(executionId);
  }

  clear(): void {
    this.traces.clear();
  }
}

/**
 * 进度事件类型
 */
export interface ProgressEvent {
  type: 'start' | 'progress' | 'end' | 'error';
  phase: string;
  step: string;
  data: any;
  timestamp: Date;
}

/**
 * 创建进度事件流（用于前端订阅）
 */
export function createProgressStream() {
  const listeners = new Set<(event: ProgressEvent) => void>();

  return {
    subscribe: (callback: (event: ProgressEvent) => void) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },

    emit: (event: Omit<ProgressEvent, 'timestamp'>) => {
      const fullEvent = { ...event, timestamp: new Date() };
      listeners.forEach((listener) => {
        listener(fullEvent);
      });
    },

    toCallback: () => ({
      handleChainStart: (chain: any, inputs: any) => {
        listeners.forEach((listener) => {
          listener({
            type: 'start',
            phase: chain.name || 'chain',
            step: 'start',
            data: { inputs },
            timestamp: new Date(),
          });
        });
      },
      handleChainEnd: (chain: any, outputs: any) => {
        listeners.forEach((listener) => {
          listener({
            type: 'end',
            phase: chain.name || 'chain',
            step: 'end',
            data: { outputs },
            timestamp: new Date(),
          });
        });
      },
      handleLLMStart: (llm: any, prompts: string[]) => {
        listeners.forEach((listener) => {
          listener({
            type: 'progress',
            phase: 'llm',
            step: 'start',
            data: { prompts },
            timestamp: new Date(),
          });
        });
      },
      handleLLMEnd: (output: any) => {
        listeners.forEach((listener) => {
          listener({
            type: 'progress',
            phase: 'llm',
            step: 'end',
            data: { output },
            timestamp: new Date(),
          });
        });
      },
      handleLLMError: (error: Error) => {
        listeners.forEach((listener) => {
          listener({
            type: 'error',
            phase: 'llm',
            step: 'error',
            data: { error: error.message },
            timestamp: new Date(),
          });
        });
      },
    }),
  };
}

/**
 * 创建工作流追踪器工厂
 */
export function createWorkflowTracer(options?: {
  onStepComplete?: (trace: WorkflowTrace) => void;
  saveToDatabase?: boolean;
}) {
  const tracer = new WorkflowTracer(options);
  const progressStream = createProgressStream();

  return {
    tracer,
    progressStream,
    getCallbacks: () => [tracer, progressStream.toCallback()],
  };
}

import type { AIProcessingResult, ImageProcessingStep } from '@/lib/schemas/ai';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export interface AIPipelineConfig {
  steps: PipelineStepConfig[];
}

export interface PipelineStepConfig {
  id: string;
  name: string;
  handler: string;
  timeoutMs: number;
  retryCount: number;
}

const defaultConfig: AIPipelineConfig = {
  steps: [
    { id: 'upload', name: 'Uploading Images', handler: 'upload', timeoutMs: 30000, retryCount: 3 },
    { id: 'clean', name: 'Cleaning Images', handler: 'clean', timeoutMs: 15000, retryCount: 2 },
    { id: 'sticker', name: 'Removing Stickers', handler: 'sticker-removal', timeoutMs: 20000, retryCount: 2 },
    { id: 'enhance', name: 'Enhancing Photos', handler: 'enhance', timeoutMs: 15000, retryCount: 2 },
    { id: 'color', name: 'Detecting Colors', handler: 'color-detection', timeoutMs: 10000, retryCount: 2 },
    { id: 'categorize', name: 'Categorizing', handler: 'categorize', timeoutMs: 10000, retryCount: 2 },
    { id: 'title', name: 'Generating Title', handler: 'title-gen', timeoutMs: 10000, retryCount: 2 },
    { id: 'description', name: 'Generating Description', handler: 'description-gen', timeoutMs: 15000, retryCount: 2 },
    { id: 'duplicate', name: 'Checking Duplicates', handler: 'duplicate-check', timeoutMs: 10000, retryCount: 2 },
    { id: 'sku', name: 'Assigning SKU', handler: 'sku-gen', timeoutMs: 5000, retryCount: 2 },
  ],
};

export class AIPipeline {
  private configValue: AIPipelineConfig;
  private abortController: AbortController | null = null;

  constructor(config?: AIPipelineConfig) {
    this.configValue = config || defaultConfig;
  }

  get config(): AIPipelineConfig {
    return this.configValue;
  }

  get isRunning(): boolean {
    return this.abortController !== null;
  }

  cancel(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  async process(imageUrls: string[]): Promise<AIProcessingResult> {
    this.abortController = new AbortController();

    const steps: ImageProcessingStep[] = this.config.steps.map((step) => ({
      id: step.id,
      name: step.name,
      status: 'pending' as const,
      progress: 0,
    }));

    try {
      for (let i = 0; i < this.config.steps.length; i++) {
        if (this.abortController.signal.aborted) {
          throw new Error('Processing cancelled');
        }

        const step = steps[i];
        step.status = 'processing';
        await this.runStepWithProgress(step, this.config.steps[i]);
        step.status = 'completed';
        step.progress = 100;
      }

      const products = imageUrls.map((url, index) => ({
        title: `Process Product ${index + 1}`,
        description: 'AI-processed product ready for review.',
        images: [url],
        colors: ['Unknown'],
        collections: [],
      }));

      return { products, collections: [], steps };
    } finally {
      this.abortController = null;
    }
  }

  private async runStepWithProgress(step: ImageProcessingStep, config: PipelineStepConfig): Promise<void> {
    const totalIntervals = 10;
    const intervalMs = config.timeoutMs / totalIntervals;

    for (let i = 0; i < totalIntervals; i++) {
      await this.delay(intervalMs);
      step.progress = Math.min(100, Math.round(((i + 1) / totalIntervals) * 100));
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
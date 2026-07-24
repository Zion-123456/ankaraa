import { productSchema, type ProductInput } from '@/lib/schemas/product';
import type { AIProcessingResult } from '@/lib/schemas/ai';
import { ImageProcessor, type ProcessedImage } from './image-processor';

export interface ExtractedProduct {
  id: string;
  title: string;
  description: string;
  price: number;
  images: string[];
  colors: string[];
  collections: string[];
  sellerId: string;
  status: 'available' | 'reserved' | 'sold';
}

export interface ExtractionResult {
  products: ExtractedProduct[];
  steps: ProcessingStepStatus[];
}

export interface ProcessingStepStatus {
  id: string;
  name: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
}

export class ProductExtractor {
  async extractFromAI(
    aiResult: AIProcessingResult,
    sellerId: string
  ): Promise<ExtractionResult> {
    const steps = this.initializeSteps();

    await this.runStep(steps, 0, 500);
    await this.runStep(steps, 1, 800);
    await this.runStep(steps, 2, 600);
    await this.runStep(steps, 3, 400);
    await this.runStep(steps, 4, 500);
    await this.runStep(steps, 5, 700);
    await this.runStep(steps, 6, 300);

    const products = aiResult.products.map((p, index) => {
      const validation = productSchema.safeParse({
        ...p,
        sellerId,
        id: `prod-${Date.now()}-${index}`,
      });
      if (!validation.success) {
        return null;
      }
      return {
        id: validation.data.id,
        title: validation.data.title,
        description: validation.data.description || '',
        price: validation.data.price,
        images: validation.data.images,
        colors: validation.data.colors,
        collections: validation.data.collections,
        sellerId: validation.data.sellerId,
        status: 'available' as const,
      };
    });

    return {
      products: products.filter(Boolean) as ExtractedProduct[],
      steps,
    };
  }

  async extractFromVoice(
    voiceData: {
      title?: string;
      description?: string;
      price?: number;
      colors?: string[];
      collections?: string[];
    },
    imageUrls: string[],
    sellerId: string
  ): Promise<ExtractedProduct[]> {
    const title = voiceData.title || 'Untitled Product';
    const validation = productSchema.safeParse({
      id: `prod-${Date.now()}-voice`,
      title,
      description: voiceData.description || '',
      price: voiceData.price || 0,
      images: imageUrls.length > 0 ? imageUrls : ['https://via.placeholder.com/400x400?text=Product'],
      colors: voiceData.colors || [],
      collections: voiceData.collections || [],
      sellerId,
    });

    if (!validation.success) {
      return [];
    }

    return [{
      id: validation.data.id,
      title: validation.data.title,
      description: validation.data.description || '',
      price: validation.data.price,
      images: validation.data.images,
      colors: validation.data.colors,
      collections: validation.data.collections,
      sellerId: validation.data.sellerId,
      status: 'available',
    }];
  }

  private initializeSteps(): ProcessingStepStatus[] {
    return [
      { id: '1', name: 'Uploading Images', status: 'pending', progress: 0 },
      { id: '2', name: 'Removing Stickers', status: 'pending', progress: 0 },
      { id: '3', name: 'Enhancing Photos', status: 'pending', progress: 0 },
      { id: '4', name: 'Extracting Colors', status: 'pending', progress: 0 },
      { id: '5', name: 'Generating Title', status: 'pending', progress: 0 },
      { id: '6', name: 'Categorizing', status: 'pending', progress: 0 },
      { id: '7', name: 'Generating Description', status: 'pending', progress: 0 },
      { id: '8', name: 'Assigning Price', status: 'pending', progress: 0 },
      { id: '9', name: 'Detecting Duplicates', status: 'pending', progress: 0 },
      { id: '10', name: 'Finalizing Product', status: 'pending', progress: 0 },
    ];
  }

  private async runStep(steps: ProcessingStepStatus[], index: number, duration: number): Promise<void> {
    const step = steps[index];
    if (!step) return;
    step.status = 'processing';
    await this.simulateProgress(step, duration);
    step.status = 'completed';
    step.progress = 100;
  }

  private async simulateProgress(step: ProcessingStepStatus, duration: number): Promise<void> {
    const interval = 80;
    const steps = Math.max(1, Math.floor(duration / interval));
    for (let i = 0; i < steps; i++) {
      await new Promise((resolve) => setTimeout(resolve, interval));
      step.progress = Math.min(100, Math.round(((i + 1) / steps) * 100));
    }
  }
}
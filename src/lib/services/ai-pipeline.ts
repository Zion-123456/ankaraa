import type { Product, Collection } from '@/types';

export interface ImageProcessor {
  compress(imageDataUrl: string, maxDim?: number, quality?: number): Promise<string>;
  removeSticker(imageDataUrl: string, region?: { x: number; y: number; width: number; height: number }): Promise<string>;
  enhance(imageDataUrl: string): Promise<string>;
}

export interface VisionAnalyzer {
  detectColors(imageDataUrl: string): Promise<string[]>;
  detectObjects(imageDataUrl: string): Promise<{ label: string; confidence: number }[]>;
}

export interface ProductGenerator {
  generateTitle(imageDataUrl: string, colors: string[], context?: string): Promise<{ title: string; confidence: number }>;
  generateDescription(imageDataUrl: string, title: string, colors: string[]): Promise<{ description: string; confidence: number }>;
  generateCategory(imageDataUrl: string, title: string): Promise<{ category: string; confidence: number }>;
  generateTags(imageDataUrl: string, title: string, category: string): Promise<string[]>;
  generateSku(title: string, category: string): Promise<string>;
  generatePrice(title: string, category: string, description?: string): Promise<{ price: number; confidence: number }>;
}

export interface VoiceParser {
  parse(transcript: string): Promise<{
    title?: string;
    description?: string;
    price?: number;
    colors?: string[];
    collections?: string[];
    confidence: number;
  }>;
}

export interface PipelineStage {
  id: string;
  name: string;
  run: (context: PipelineContext) => Promise<void>;
}

export interface PipelineContext {
  images: string[];
  voiceTranscript?: string;
  sellerId: string;
  signal: AbortSignal;
  onProgress: (stageId: string, progress: number) => void;
  onStageComplete: (stageId: string) => void;
  onStageError: (stageId: string, error: string) => void;
}

export interface PipelineResult {
  products: Partial<Product>[];
  collections: Partial<Collection>[];
  skippedStages: string[];
}

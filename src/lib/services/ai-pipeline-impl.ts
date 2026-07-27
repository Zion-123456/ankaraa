import type { ImageProcessor, VisionAnalyzer, ProductGenerator, VoiceParser, PipelineStage, PipelineContext, PipelineResult } from './ai-pipeline';
import type { Product } from '@/types';
import { ImageProcessor as BaseImageProcessor } from './image-processor';

export class StickerRemovalStage implements PipelineStage {
  id = 'sticker';
  name = 'Preparing Images';
  private baseProcessor: ImageProcessor;

  constructor(baseProcessor: ImageProcessor) {
    this.baseProcessor = baseProcessor;
  }

  async run(context: PipelineContext): Promise<void> {
    context.onProgress(this.id, 0);
    const enhanced: string[] = [];
    for (let i = 0; i < context.images.length; i++) {
      if (context.signal.aborted) return;
      try {
        const result = await this.baseProcessor.enhance(context.images[i]);
        enhanced.push(result);
      } catch {
        enhanced.push(context.images[i]);
      }
      context.onProgress(this.id, Math.round(((i + 1) / context.images.length) * 100));
    }
    context.images = enhanced;
    context.onStageComplete(this.id);
  }
}

export class ColorDetectionStage implements PipelineStage {
  id = 'color';
  name = 'Detecting Colors';
  private analyzer: VisionAnalyzer;

  constructor(analyzer: VisionAnalyzer) {
    this.analyzer = analyzer;
  }

  async run(context: PipelineContext & { detectedColors?: Map<string, string[]> }): Promise<void> {
    context.onProgress(this.id, 0);
    const colorMap = new Map<string, string[]>();
    for (let i = 0; i < context.images.length; i++) {
      if (context.signal.aborted) return;
      const colors = await this.analyzer.detectColors(context.images[i]);
      colorMap.set(context.images[i], colors);
      context.onProgress(this.id, Math.round(((i + 1) / context.images.length) * 100));
    }
    (context as PipelineContext & { detectedColors?: Map<string, string[]> }).detectedColors = colorMap;
    context.onStageComplete(this.id);
  }
}

export class ProductGenerationStage implements PipelineStage {
  id = 'product-gen';
  name = 'Generating Listings';
  private generator: ProductGenerator;
  private colorMap: Map<string, string[]>;

  constructor(generator: ProductGenerator, colorMap: Map<string, string[]>) {
    this.generator = generator;
    this.colorMap = colorMap;
  }

  async run(context: PipelineContext): Promise<void> {
    context.onProgress(this.id, 0);
    const products: Partial<Product>[] = [];
    for (let i = 0; i < context.images.length; i++) {
      if (context.signal.aborted) return;
      const image = context.images[i];
      const colors = this.colorMap.get(image) || [];
      const [titleResult, descResult, categoryResult, priceResult, sku] = await Promise.all([
        this.generator.generateTitle(image, colors, context.voiceTranscript),
        this.generator.generateDescription(image, '', colors),
        this.generator.generateCategory(image, ''),
        this.generator.generatePrice('', '', ''),
        this.generator.generateSku('', ''),
      ]);
      const tags = await this.generator.generateTags(image, titleResult.title, categoryResult.category);
      products.push({
        title: titleResult.title,
        description: descResult.description,
        price: priceResult.price,
        images: [image],
        colors,
        collections: [categoryResult.category],
        tags,
        sku,
        confidence: Math.min(titleResult.confidence, descResult.confidence, categoryResult.confidence),
      });
      context.onProgress(this.id, Math.round(((i + 1) / context.images.length) * 100));
    }
    (context as any).generatedProducts = products;
    context.onStageComplete(this.id);
  }
}

export class VoiceExtractionStage implements PipelineStage {
  id = 'voice-extract';
  name = 'Extracting Voice Details';
  private parser: VoiceParser;

  constructor(parser: VoiceParser) {
    this.parser = parser;
  }

  async run(context: PipelineContext & { voiceData?: { price?: number; colors?: string[]; collections?: string[]; title?: string } }): Promise<void> {
    if (!context.voiceTranscript) {
      context.onStageComplete(this.id);
      return;
    }
    context.onProgress(this.id, 0);
    const result = await this.parser.parse(context.voiceTranscript);
    (context as PipelineContext & { voiceData?: { price?: number; colors?: string[]; collections?: string[]; title?: string } }).voiceData = {
      price: result.price,
      colors: result.colors,
      collections: result.collections,
      title: result.title,
    };
    context.onProgress(this.id, 100);
    context.onStageComplete(this.id);
  }
}

export class DefaultProductStage implements PipelineStage {
  id = 'default-products';
  name = 'Creating Products';

  async run(context: PipelineContext & { voiceData?: { price?: number; colors?: string[]; collections?: string[]; title?: string }; generatedProducts?: Partial<Product>[] }): Promise<void> {
    context.onProgress(this.id, 0);
    const voiceData = (context as any).voiceData;
    const generated = (context as any).generatedProducts || [];
    const products: Partial<Product>[] = [];

    for (let i = 0; i < context.images.length; i++) {
      const image = context.images[i];
      const generatedProduct = generated[i];
      const title = voiceData?.title || generatedProduct?.title || `Fabric Product ${i + 1}`;
      const price = voiceData?.price ?? generatedProduct?.price ?? 0;
      const colors = voiceData?.colors && voiceData.colors.length > 0 ? voiceData.colors : (generatedProduct?.colors || []);
      const collections = voiceData?.collections && voiceData.collections.length > 0 ? voiceData.collections : (generatedProduct?.collections || ["Today's Arrivals"]);
      const description = generatedProduct?.description || 'Captured fabric product ready for review';
      const sku = generatedProduct?.sku || `SKU-${Date.now().toString(36).toUpperCase()}-${i}`;
      const confidence = generatedProduct?.confidence ?? 0.5;

      products.push({
        title,
        description,
        price,
        images: [image],
        colors,
        collections,
        sku,
        confidence,
        sellerId: context.sellerId,
        status: 'available',
        isNewArrival: true,
        intakeDate: new Date(),
      });
    }

    (context as any).finalProducts = products;
    context.onProgress(this.id, 100);
    context.onStageComplete(this.id);
  }
}

export class StickerRemovalImageProcessor implements ImageProcessor {
  private base: ImageProcessor;

  constructor(base: ImageProcessor) {
    this.base = base;
  }

  async compress(imageDataUrl: string, maxDim = 1280, quality = 0.85): Promise<string> {
    return this.base.compress(imageDataUrl, maxDim, quality);
  }

  async removeSticker(imageDataUrl: string, _region?: { x: number; y: number; width: number; height: number }): Promise<string> {
    return this.base.enhance(imageDataUrl);
  }

  async enhance(imageDataUrl: string): Promise<string> {
    return this.base.enhance(imageDataUrl);
  }
}

export class MockVisionAnalyzer implements VisionAnalyzer {
  async detectColors(_imageDataUrl: string): Promise<string[]> {
    return ['Unknown'];
  }

  async detectObjects(_imageDataUrl: string): Promise<{ label: string; confidence: number }[]> {
    return [];
  }
}

export class MockProductGenerator implements ProductGenerator {
  async generateTitle(_imageDataUrl: string, colors: string[], _context?: string): Promise<{ title: string; confidence: number }> {
    const colorStr = colors.length > 0 ? colors.join(' ') : 'Premium';
    return { title: `${colorStr} Fabric`, confidence: 0.6 };
  }

  async generateDescription(_imageDataUrl: string, title: string, _colors: string[]): Promise<{ description: string; confidence: number }> {
    return { description: `${title} - high quality fabric perfect for your next creation.`, confidence: 0.5 };
  }

  async generateCategory(_imageDataUrl: string, _title: string): Promise<{ category: string; confidence: number }> {
    return { category: "Today's Arrivals", confidence: 0.5 };
  }

  async generateTags(_imageDataUrl: string, _title: string, _category: string): Promise<string[]> {
    return ['fabric', 'new'];
  }

  async generateSku(_title: string, _category: string): Promise<string> {
    return `SKU-${Date.now().toString(36).toUpperCase()}`;
  }

  async generatePrice(_title: string, _category: string, _description?: string): Promise<{ price: number; confidence: number }> {
    return { price: 0, confidence: 0.3 };
  }
}

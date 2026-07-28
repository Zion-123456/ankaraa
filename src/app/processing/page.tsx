'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Sparkles, AlertCircle, Loader2, X, Mic } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { getImagesByProduct, putProduct, getAllSellers, type ProductRecord } from '@/lib/storage/indexeddb';
import { ImageProcessor } from '@/lib/services/image-processor';
import { MockVisionAnalyzer, MockProductGenerator, StickerRemovalStage, ColorDetectionStage, ProductGenerationStage, VoiceExtractionStage, DefaultProductStage } from '@/lib/services/ai-pipeline-impl';
import { VoiceParser } from '@/lib/services/voice-parser';
import { Button } from '@/components/ui/button';
import { recordDropOff, setProcessingStart, recordVoiceUsed } from '@/lib/services/analytics';

interface ProcessingStep {
  id: string;
  name: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
}

const PIPELINE_STEPS: ProcessingStep[] = [
  { id: 'compress', name: 'Compressing images', status: 'pending', progress: 0 },
  { id: 'enhance', name: 'Preparing images', status: 'pending', progress: 0 },
  { id: 'analyze', name: 'Analyzing images', status: 'pending', progress: 0 },
  { id: 'generate', name: 'Generating listings', status: 'pending', progress: 0 },
  { id: 'voice', name: 'Extracting voice details', status: 'pending', progress: 0 },
  { id: 'create', name: 'Creating products', status: 'pending', progress: 0 },
];

export default function ProcessingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [steps, setSteps] = useState<ProcessingStep[]>(PIPELINE_STEPS);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [productIds, setProductIds] = useState<string[]>([]);
  const [voiceText, setVoiceText] = useState<string | null>(null);
  const abortRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const imageIds = params.get('ids')?.split(',').filter(Boolean) || [];
    const voice = params.get('voice') || undefined;
    setVoiceText(voice || null);
    setProcessingStart();
    if (voice) recordVoiceUsed();

    if (imageIds.length === 0) {
      setError('No images to process. Please capture or upload images first.');
      return;
    }

    runPipeline(imageIds, voice);

    return () => {
      abortRef.current = true;
    };
  }, []);

  async function runPipeline(imageIds: string[], voice: string | null | undefined) {
    try {
      const allImages = await getImagesByProduct('');
      const imagesToProcess = allImages.filter(img => imageIds.includes(img.id));

      if (imagesToProcess.length === 0) {
        setError('No images found to process.');
        return;
      }

      const createdProductIds: string[] = [];
      let compressedImages: { id: string; url: string }[] = imagesToProcess;
      let detectedColors = new Map<string, string[]>();
      let generatedProducts: any[] = [];
      let voiceData: any = {};

      const sellers = await getAllSellers();
      const sellerId = sellers[0]?.id || 'default';

      for (let i = 0; i < steps.length; i++) {
        if (abortRef.current) throw new Error('Processing cancelled');
        setCurrentStep(i);
        updateStep(i, 'processing');

        try {
          if (i === 0) {
            compressedImages = await runCompressStage(imagesToProcess, i);
          } else if (i === 1) {
            compressedImages = await runEnhanceStage(compressedImages, i);
          } else if (i === 2) {
            detectedColors = await runAnalyzeStage(compressedImages, i);
          } else if (i === 3) {
            generatedProducts = await runGenerateStage(compressedImages, detectedColors, voice, i);
          } else if (i === 4) {
            voiceData = await runVoiceStage(voice, i);
          } else if (i === 5) {
            createdProductIds.push(...await runCreateStage(compressedImages, generatedProducts, voiceData, sellerId, i));
          }

          updateStep(i, 'completed', 100);
        } catch (err) {
          updateStep(i, 'error', 0, (err as Error).message);
          setError(`Step "${steps[i].name}" failed.`);
          recordDropOff(steps[i].name);
          return;
        }
      }

      setProductIds(createdProductIds);
      setIsComplete(true);
      queryClient.invalidateQueries({ queryKey: ['products'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed');
      recordDropOff('pipeline');
    }
  }

  async function runCompressStage(images: { id: string; url: string }[], stepIndex: number): Promise<{ id: string; url: string }[]> {
    const total = images.length;
    const compressed: { id: string; url: string }[] = [];
    for (let i = 0; i < total; i++) {
      if (abortRef.current) throw new Error('Processing cancelled');
      const compressedUrl = await ImageProcessor.compressDataUrl(images[i].url, 1280, 0.85);
      compressed.push({ id: images[i].id, url: compressedUrl });
      updateStep(stepIndex, 'processing', Math.round(((i + 1) / total) * 100));
    }
    return compressed;
  }

  async function runEnhanceStage(images: { id: string; url: string }[], stepIndex: number): Promise<{ id: string; url: string }[]> {
    const total = images.length;
    const enhanced: { id: string; url: string }[] = [];
    for (let i = 0; i < total; i++) {
      if (abortRef.current) throw new Error('Processing cancelled');
      const enhancedUrl = await ImageProcessor.enhance(images[i].url);
      enhanced.push({ id: images[i].id, url: enhancedUrl });
      updateStep(stepIndex, 'processing', Math.round(((i + 1) / total) * 100));
    }
    return enhanced;
  }

  async function runAnalyzeStage(images: { id: string; url: string }[], stepIndex: number): Promise<Map<string, string[]>> {
    const analyzer = new MockVisionAnalyzer();
    const colorMap = new Map<string, string[]>();
    const total = images.length;
    for (let i = 0; i < total; i++) {
      if (abortRef.current) throw new Error('Processing cancelled');
      const colors = await analyzer.detectColors(images[i].url);
      colorMap.set(images[i].url, colors);
      updateStep(stepIndex, 'processing', Math.round(((i + 1) / total) * 100));
    }
    return colorMap;
  }

  async function runGenerateStage(images: { id: string; url: string }[], colorMap: Map<string, string[]>, voice: string | null | undefined, stepIndex: number): Promise<any[]> {
    const generator = new MockProductGenerator();
    const products: any[] = [];
    const total = images.length;
    for (let i = 0; i < total; i++) {
      if (abortRef.current) throw new Error('Processing cancelled');
      const colors = colorMap.get(images[i].url) || [];
      const [title, desc, category, price, sku, tags] = await Promise.all([
        generator.generateTitle(images[i].url, colors, voice ?? undefined),
        generator.generateDescription(images[i].url, '', colors),
        generator.generateCategory(images[i].url, ''),
        generator.generatePrice('', '', ''),
        generator.generateSku('', ''),
        generator.generateTags(images[i].url, '', ''),
      ]);
      products.push({
        title: title.title,
        description: desc.description,
        price: price.price,
        images: [images[i].url],
        colors,
        collections: [category.category],
        sku,
        tags,
        confidence: Math.min(title.confidence, desc.confidence, category.confidence),
      });
      updateStep(stepIndex, 'processing', Math.round(((i + 1) / total) * 100));
    }
    return products;
  }

  async function runVoiceStage(voice: string | null | undefined, stepIndex: number): Promise<any> {
    updateStep(stepIndex, 'processing', 50);
    if (!voice || voice.trim().length === 0) return {};
    try {
      const parser = new VoiceParser();
      const result = await (parser as any).parse?.(voice) || { success: false };
      if (result.success) {
        return {
          price: result.data?.price,
          colors: result.data?.colors,
          collections: result.data?.collections,
          title: result.data?.title,
        };
      }
    } catch {
    }
    return {};
  }

  async function runCreateStage(images: { id: string; url: string }[], generatedProducts: any[], voiceData: any, sellerId: string, stepIndex: number): Promise<string[]> {
    const total = images.length;
    const createdProductIds: string[] = [];
    for (let i = 0; i < total; i++) {
      if (abortRef.current) throw new Error('Processing cancelled');
      const generated = generatedProducts[i] || {};
      const title = voiceData.title || generated.title || `Fabric Product ${i + 1}`;
      const price = voiceData.price ?? generated.price ?? 0;
      const colors = (voiceData.colors && voiceData.colors.length > 0) ? voiceData.colors : (generated.colors || []);
      const collections = (voiceData.collections && voiceData.collections.length > 0) ? voiceData.collections : (generated.collections || ["Today's Arrivals"]);
      const description = generated.description || 'Captured fabric product ready for review';
      const sku = generated.sku || `SKU-${Date.now().toString(36).toUpperCase()}-${i}`;
      const confidence = generated.confidence ?? 0.5;

      const productId = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const product: ProductRecord = {
        id: productId,
        title,
        description,
        price,
        images: [images[i].url],
        colors,
        collections,
        sku,
        confidence,
        sellerId,
        status: 'available',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        synced: false,
        isNewArrival: true,
        intakeDate: Date.now(),
      };

      await putProduct(product);
      createdProductIds.push(productId);
      updateStep(stepIndex, 'processing', Math.round(((i + 1) / total) * 100));
    }
    return createdProductIds;
  }

  function updateStep(index: number, status: ProcessingStep['status'], progress?: number, error?: string) {
    setSteps(prev => prev.map((step, idx) => {
      if (idx !== index) return step;
      return {
        ...step,
        status,
        progress: progress ?? step.progress,
        error: error || step.error,
      };
    }));
  }

  const handleRetry = () => {
    setError(null);
    window.location.reload();
  };

  const handleCancel = () => {
    abortRef.current = true;
    setError('Processing cancelled');
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-8"
        >
          <div className="w-16 h-16 bg-primary/10 rounded-2xl mx-auto mb-4 flex items-center justify-center">
            <Sparkles className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight mb-2">Preparing your catalogue</h1>
          <p className="text-muted-foreground text-lg">Ankaraa is processing your images</p>
          {voiceText && (
            <div className="mt-3 px-4 py-2 bg-accent/30 rounded-xl inline-flex items-center gap-2">
              <Mic className="h-4 w-4 text-primary" />
              <p className="text-sm text-muted-foreground">&quot;{voiceText}&quot;</p>
            </div>
          )}
        </motion.div>

        {error && !isComplete && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-xl mb-6"
          >
            <AlertCircle className="h-5 w-5 text-red-500" />
            <p className="text-red-700 text-sm">{error}</p>
          </motion.div>
        )}
        {error && !isComplete && (
          <Button className="w-full mb-6" onClick={handleRetry}>
            Retry
          </Button>
        )}
        {!error && !isComplete && (
          <Button variant="outline" className="w-full mb-6" onClick={handleCancel}>
            Cancel
          </Button>
        )}

        {isComplete ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <div className="w-16 h-16 bg-green-500/10 rounded-2xl mx-auto mb-4 flex items-center justify-center">
              <Check className="h-8 w-8 text-green-500" />
            </div>
            <h2 className="text-2xl font-semibold mb-2">Processing Complete</h2>
            <p className="text-muted-foreground mb-6">
              {productIds.length} product{productIds.length !== 1 ? 's' : ''} ready for review
            </p>
            <button
              onClick={() => {
                const params = new URLSearchParams();
                params.set('ids', productIds.join(','));
                router.push(`/review?${params.toString()}`);
              }}
              className="w-full h-14 text-base bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl font-medium"
            >
              Review Products
            </button>
          </motion.div>
        ) : (
          <div className="space-y-6">
            <AnimatePresence>
              {steps.map((step, index) => {
                const isCompleted = step.status === 'completed';
                const isProcessing = step.status === 'processing';
                const isError = step.status === 'error';
                const isActive = index === currentStep || isCompleted;

                return (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`relative pl-8 ${!isActive ? 'opacity-40' : ''}`}
                  >
                    {index !== steps.length - 1 && (
                      <div className="absolute left-3 top-8 bottom-0 w-px bg-border/30" />
                    )}

                    <div className="absolute left-0 top-0">
                      {isCompleted ? (
                        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                          <Check className="h-4 w-4 text-primary-foreground" />
                        </div>
                      ) : isProcessing ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                          className="w-6 h-6 rounded-full bg-primary flex items-center justify-center"
                        >
                          <Loader2 className="h-4 w-4 text-primary-foreground" />
                        </motion.div>
                      ) : isError ? (
                        <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
                          <AlertCircle className="h-4 w-4 text-red-foreground" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-border" />
                      )}
                    </div>

                    <div className="space-y-2">
                      <p className={`text-lg ${isCompleted || isProcessing ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                        {step.name}
                      </p>

                      {isProcessing && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="h-1 bg-accent rounded-full overflow-hidden w-32"
                        >
                          <motion.div
                            className="h-full bg-primary rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${step.progress}%` }}
                            transition={{ duration: 0.3 }}
                          />
                        </motion.div>
                      )}

                      {isError && step.error && (
                        <p className="text-xs text-red-500">{step.error}</p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

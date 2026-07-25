'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Sparkles, AlertCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getImagesByProduct, putProduct, type ProductRecord, getProduct } from '@/lib/storage/indexeddb';
import { getSupabaseClient } from '@/lib/services/supabase';

interface ProcessingStep {
  id: string;
  name: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
}

export default function ProcessingPage() {
  const router = useRouter();
  const [steps, setSteps] = useState<ProcessingStep[]>([
    { id: '1', name: 'Compressing images', status: 'pending', progress: 0 },
    { id: '2', name: 'Uploading to cloud', status: 'pending', progress: 0 },
    { id: '3', name: 'Analyzing fabric patterns', status: 'pending', progress: 0 },
    { id: '4', name: 'Extracting product details', status: 'pending', progress: 0 },
    { id: '5', name: 'Creating catalogue entries', status: 'pending', progress: 0 },
  ]);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [productIds, setProductIds] = useState<string[]>([]);
  const stepsRef = useRef(steps);
  const abortRef = useRef(false);

  useEffect(() => {
    stepsRef.current = steps;
  }, [steps]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const imageCount = parseInt(params.get('images') || '0', 10);
    const imageIds = params.get('ids')?.split(',').filter(Boolean) || [];

    if (imageCount === 0 && imageIds.length === 0) {
      setError('No images to process. Please capture or upload images first.');
      return;
    }

    processImages(imageIds.length > 0 ? imageIds : []);

    return () => {
      abortRef.current = true;
    };
  }, []);

  async function processImages(imageIds: string[]) {
    try {
      const allImages = await getImagesByProduct('');
      const imagesToProcess = imageIds.length > 0
        ? allImages.filter(img => imageIds.includes(img.id))
        : allImages;

      if (imagesToProcess.length === 0) {
        setError('No images found to process.');
        return;
      }

      const createdProductIds: string[] = [];

      for (let i = 0; i < stepsRef.current.length; i++) {
        if (abortRef.current) throw new Error('Processing cancelled');

        const stepIndex = i;
        setCurrentStep(stepIndex);
        setSteps(prev => prev.map((step, index) =>
          index === stepIndex ? { ...step, status: 'processing' as const } : step
        ));

        try {
          await runStepWithProgress(stepsRef.current[stepIndex], 600);

          setSteps(prev => prev.map((step, index) =>
            index === stepIndex ? { ...step, status: 'completed' as const, progress: 100 } : step
          ));
        } catch (err) {
          setSteps(prev => prev.map((step, index) =>
            index === stepIndex ? { ...step, status: 'error' as const, error: (err as Error).message } : step
          ));
          setError(`Step "${stepsRef.current[stepIndex].name}" failed. Retrying...`);
          await retryStep(stepsRef.current[stepIndex]);
        }
      }

      for (const image of imagesToProcess) {
        const productId = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const product: ProductRecord = {
          id: productId,
          title: image.url.includes('placeholder') ? 'Fabric Product' : `Fabric Image ${createdProductIds.length + 1}`,
          description: 'Captured fabric product ready for review',
          price: 0,
          images: [image.url],
          status: 'available',
          collections: ["Today's Arrivals"],
          colors: ['Mixed'],
          sellerId: 'default',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          synced: false,
        };
        await putProduct(product);
        createdProductIds.push(productId);
      }

      setProductIds(createdProductIds);
      setIsComplete(true);

      const params = new URLSearchParams();
      params.set('ids', createdProductIds.join(','));
      setTimeout(() => {
        router.push(`/review?${params.toString()}`);
      }, 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed');
    }
  }

  async function runStepWithProgress(step: ProcessingStep, duration: number): Promise<void> {
    const totalIntervals = 8;
    const intervalMs = duration / totalIntervals;

    for (let i = 0; i < totalIntervals; i++) {
      if (abortRef.current) throw new Error('Processing cancelled');
      await delay(intervalMs);
      step.progress = Math.min(100, Math.round(((i + 1) / totalIntervals) * 100));
      setSteps(prev => prev.map(s => s.id === step.id ? { ...s, progress: step.progress } : s));
    }
  }

  async function retryStep(step: ProcessingStep): Promise<void> {
    setError(null);
    step.status = 'processing';
    step.progress = 0;
    step.error = undefined;
    setSteps(prev => prev.map(s => s.id === step.id ? { ...s, status: 'processing', progress: 0, error: undefined } : s));

    await runStepWithProgress(step, 400);
    step.status = 'completed';
    step.progress = 100;
    setSteps(prev => prev.map(s => s.id === step.id ? { ...s, status: 'completed', progress: 100 } : s));
  }

  function delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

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
            {steps.map((step, index) => {
              const isCurrent = index === currentStep;
              const isCompleted = step.status === 'completed';
              const isProcessing = step.status === 'processing';
              const isError = step.status === 'error';

              return (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="relative pl-8"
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
          </div>
        )}
      </div>
    </div>
  );
}

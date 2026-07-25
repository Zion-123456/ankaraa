'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles, AlertCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getImagesByProduct, putProduct, type ProductRecord } from '@/lib/storage/indexeddb';
import { uploadImageToCloudinary } from '@/lib/services/cloudinary';
import { Button } from '@/components/ui/button';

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
    { id: '2', name: 'Creating catalogue entries', status: 'pending', progress: 0 },
    { id: '3', name: 'Ready for review', status: 'pending', progress: 0 },
  ]);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [productIds, setProductIds] = useState<string[]>([]);
  const abortRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const imageIds = params.get('ids')?.split(',').filter(Boolean) || [];

    if (imageIds.length === 0) {
      setError('No images to process. Please capture or upload images first.');
      return;
    }

    processImages(imageIds);

    return () => {
      abortRef.current = true;
    };
  }, []);

  async function processImages(imageIds: string[]) {
    try {
      const allImages = await getImagesByProduct('');
      const imagesToProcess = allImages.filter(img => imageIds.includes(img.id));

      if (imagesToProcess.length === 0) {
        setError('No images found to process.');
        return;
      }

      const createdProductIds: string[] = [];

      for (let i = 0; i < steps.length; i++) {
        if (abortRef.current) throw new Error('Processing cancelled');

        const stepIndex = i;
        setCurrentStep(stepIndex);
        setSteps(prev => prev.map((step, index) =>
          index === stepIndex ? { ...step, status: 'processing' as const } : step
        ));

        try {
          if (stepIndex === 0) {
            await compressImages(imagesToProcess, stepIndex);
          } else if (stepIndex === 1) {
            await createProducts(imagesToProcess, stepIndex, createdProductIds);
          } else {
            await markReady(stepIndex);
          }

          setSteps(prev => prev.map((step, index) =>
            index === stepIndex ? { ...step, status: 'completed' as const, progress: 100 } : step
          ));
        } catch (err) {
          setSteps(prev => prev.map((step, index) =>
            index === stepIndex ? { ...step, status: 'error' as const, error: (err as Error).message } : step
          ));
          setError(`Step "${steps[stepIndex].name}" failed.`);
          return;
        }
      }

      setProductIds(createdProductIds);
      setIsComplete(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed');
    }
  }

  async function compressImages(images: { id: string; url: string }[], stepIndex: number): Promise<void> {
    const total = images.length;
    for (let i = 0; i < total; i++) {
      if (abortRef.current) throw new Error('Processing cancelled');
      await compressImage(images[i].url);
      const progress = Math.round(((i + 1) / total) * 100);
      setSteps(prev => prev.map((s, idx) => idx === stepIndex ? { ...s, progress } : s));
    }
  }

  function compressImage(dataUrl: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim) { height = (maxDim / width) * height; width = maxDim; }
        if (height > maxDim) { width = (maxDim / height) * width; height = maxDim; }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Failed to compress image'));
        ctx.drawImage(img, 0, 0, width, height);
        resolve();
      };
      img.onerror = () => reject(new Error('Failed to load image for compression'));
      img.src = dataUrl;
    });
  }

  async function createProducts(images: { id: string; url: string }[], stepIndex: number, createdProductIds: string[]): Promise<void> {
    const total = images.length;
    for (let i = 0; i < total; i++) {
      if (abortRef.current) throw new Error('Processing cancelled');
      const image = images[i];
      const productId = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      let imageUrl = image.url;
      try {
        imageUrl = await uploadImageToCloudinary(image.url);
      } catch (uploadError) {
        console.error('Cloudinary upload failed, using local URL:', uploadError);
      }
      const product: ProductRecord = {
        id: productId,
        title: `Fabric Product ${createdProductIds.length + 1}`,
        description: 'Captured fabric product ready for review',
        price: 0,
        images: [imageUrl],
        status: 'available',
        collections: ["Today's Arrivals"],
        colors: [],
        sellerId: 'default',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        synced: imageUrl !== image.url,
      };
      await putProduct(product);
      createdProductIds.push(productId);
      const progress = Math.round(((i + 1) / total) * 100);
      setSteps(prev => prev.map((s, idx) => idx === stepIndex ? { ...s, progress } : s));
    }
  }

  async function markReady(stepIndex: number): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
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
        {error && !isComplete && (
          <Button className="w-full mb-6" onClick={() => { setError(null); window.location.reload(); }}>
            Retry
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
            {steps.map((step, index) => {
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
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }
                      }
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

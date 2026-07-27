'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Check, Globe, Share2, Copy, ArrowRight, RefreshCw, Loader2, MessageCircle, Store, Clock, Package } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getAllProducts, putProduct, type ProductRecord } from '@/lib/storage/indexeddb';
import { getSupabaseClient } from '@/lib/services/supabase';
import { getAllSellers } from '@/lib/storage/indexeddb';

interface PublishStep {
  id: string;
  name: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
}

const PUBLISH_STEPS: PublishStep[] = [
  { id: '1', name: 'Uploading products to cloud', status: 'pending', progress: 0 },
  { id: '2', name: 'Syncing catalogue', status: 'pending', progress: 0 },
  { id: '3', name: 'Finalising listings', status: 'pending', progress: 0 },
];

export default function PublishPage() {
  const router = useRouter();
  const [steps, setSteps] = useState<PublishStep[]>(PUBLISH_STEPS);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPublished, setIsPublished] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [shopUrl, setShopUrl] = useState('ankaraa.app/maryfabrics');
  const [whatsappNumber, setWhatsappNumber] = useState<string | null>(null);
  const [publishTime, setPublishTime] = useState<number | null>(null);
  const [productCount, setProductCount] = useState(0);
  const [sessionIds, setSessionIds] = useState<string[]>([]);
  const [supabaseConfigured, setSupabaseConfigured] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ids = params.get('ids')?.split(',').filter(Boolean) || [];
    setSessionIds(ids);
    publishCollection(ids);
  }, []);

  async function publishCollection(sessionIds: string[] = []) {
    setIsPublishing(true);
    const startTime = Date.now();
    try {
      const products = await getAllProducts();
      let availableProducts = products.filter(p => p.status !== 'sold');
      if (sessionIds.length > 0) {
        availableProducts = availableProducts.filter(p => sessionIds.includes(p.id));
      }

      if (availableProducts.length === 0) {
        setPublishError('No products to publish. Please capture and review images first.');
        setIsPublishing(false);
        return;
      }

      const sellers = await getAllSellers();
      const seller = sellers[0];
      const url = seller ? `${seller.storeSlug}.ankaraa.app` : 'https://ankaraayou.vercel.app';
      setShopUrl(url);
      setWhatsappNumber(seller?.whatsappNumber || null);
      setProductCount(availableProducts.length);

      let supabaseConfiguredLocal = true;
      try {
        await getSupabaseClient().from('products').select('id', { head: true, count: 'exact' });
      } catch (e) {
        supabaseConfiguredLocal = false;
      }
      setSupabaseConfigured(supabaseConfiguredLocal);

      for (let i = 0; i < steps.length; i++) {
        setCurrentStep(i);
        setSteps(prev => prev.map((step, index) =>
          index === i ? { ...step, status: 'processing' as const } : step
        ));

        try {
          await runStepWithProgress(steps[i], 800);

          if (i === 0) {
            if (!supabaseConfiguredLocal) {
              await new Promise(resolve => setTimeout(resolve, 600));
            } else {
              for (const product of availableProducts) {
                const { error } = await getSupabaseClient().from('products').upsert({
                  id: product.id,
                  title: product.title,
                  description: product.description || '',
                  price: product.price,
                  images: product.images,
                  status: product.status,
                  collections: product.collections,
                  colors: product.colors,
                  seller_id: product.sellerId,
                  updated_at: new Date(Date.now()).toISOString(),
                });
                if (error) throw error;
                await putProduct({ ...product, synced: true, updatedAt: Date.now() });
              }
            }
          }

          if (i === 1) {
            if (!supabaseConfiguredLocal) {
              await new Promise(resolve => setTimeout(resolve, 600));
            } else {
              const collections = await import('@/lib/storage/indexeddb').then(m => m.getAllCollections());
              for (const collection of collections) {
                const { error } = await getSupabaseClient().from('collections').upsert({
                  id: collection.id,
                  name: collection.name,
                  description: collection.description || '',
                  product_ids: collection.productIds,
                  seller_id: collection.sellerId,
                  updated_at: new Date(collection.updatedAt).toISOString(),
                });
                if (error) throw error;
              }
              await new Promise(resolve => setTimeout(resolve, 300));
            }
          }

          if (i === 2) {
            if (!supabaseConfiguredLocal) {
              await new Promise(resolve => setTimeout(resolve, 600));
            } else {
              await new Promise(resolve => setTimeout(resolve, 300));
            }
          }

          setSteps(prev => prev.map((step, index) =>
            index === i ? { ...step, status: 'completed' as const, progress: 100 } : step
          ));
        } catch (err) {
          setSteps(prev => prev.map((step, index) =>
            index === i ? { ...step, status: 'error' as const, error: (err as Error).message } : step
          ));
          setPublishError(err instanceof Error ? err.message : 'Publish step failed');
          setIsPublishing(false);
          return;
        }
      }

      setPublishTime(Date.now());
      setIsPublished(true);
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Publishing failed');
    } finally {
      setIsPublishing(false);
    }
  }

  async function runStepWithProgress(step: PublishStep, duration: number): Promise<void> {
    const totalIntervals = 8;
    const intervalMs = duration / totalIntervals;

    for (let i = 0; i < totalIntervals; i++) {
      await delay(intervalMs);
      step.progress = Math.min(100, Math.round(((i + 1) / totalIntervals) * 100));
      setSteps(prev => prev.map(s => s.id === step.id ? { ...s, progress: step.progress } : s));
    }
  }

  function delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shopUrl);
    } catch {
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [shopUrl]);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Ankara Shop',
          text: 'Check out my latest fabric collection!',
          url: `https://${shopUrl}`,
        });
      } catch {
      }
    }
  };

  const handleWhatsAppShare = useCallback(() => {
    if (!whatsappNumber) return;
    const message = `New fabric collection available! View here: https://${shopUrl}`;
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/${whatsappNumber}?text=${encodedMessage}`, '_blank');
  }, [whatsappNumber, shopUrl]);

  const handleRetry = () => {
    router.replace('/publish');
  };

  const handleViewShop = () => {
    router.replace('/shop');
  };

  const handleDone = () => {
    router.replace('/');
  };

  const formattedPublishTime = publishTime ? new Date(publishTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {!isPublished && !publishError && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-center"
          >
            <div className="w-16 h-16 bg-primary/10 rounded-2xl mx-auto mb-4 flex items-center justify-center">
              <Globe className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight mb-2">Publishing Collection</h1>
            <p className="text-muted-foreground text-lg mb-4">Making your products live</p>
            {isPublishing && (
              <p className="text-sm text-muted-foreground">Step {currentStep + 1} of {steps.length}</p>
            )}

            <div className="space-y-4 mt-8">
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
                      <div className="absolute left-3 top-6 bottom-0 w-px bg-border/30" />
                    )}

                    <div className="absolute left-0 top-1">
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
                          <Loader2 className="h-3 w-3 text-primary-foreground" />
                        </motion.div>
                      ) : isError ? (
                        <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
                          <RefreshCw className="h-4 w-4 text-red-foreground" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-border" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <p className={`text-base ${isCompleted || isProcessing ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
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
          </motion.div>
        )}

        {publishError && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <div className="w-16 h-16 bg-red-500/10 rounded-2xl mx-auto mb-4 flex items-center justify-center">
              <RefreshCw className="h-8 w-8 text-red-500" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight mb-2">Publishing Failed</h1>
            <p className="text-muted-foreground text-lg mb-6">{publishError}</p>
            <Button className="w-full h-14 text-base bg-primary hover:bg-primary/90 rounded-2xl" onClick={handleRetry}>
              Try Again
            </Button>
          </motion.div>
        )}

        {isPublished && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="text-center"
          >
            <div className="w-20 h-20 bg-primary rounded-2xl mx-auto mb-6 flex items-center justify-center">
              <Check className="h-10 w-10 text-primary-foreground" />
            </div>

            <h1 className="text-3xl font-semibold tracking-tight mb-2">Published Successfully</h1>
            <p className="text-muted-foreground text-lg mb-2">
              Your collection is now live
            </p>

            <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground mb-6">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {formattedPublishTime}
              </span>
              <span className="flex items-center gap-1.5">
                <Package className="h-4 w-4" />
                {productCount} product{productCount !== 1 ? 's' : ''}
              </span>
            </div>

            {!supabaseConfigured && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-6 text-left">
                <p className="text-sm text-amber-700 font-medium">Cloud sync is not configured</p>
                <p className="text-xs text-amber-700 mt-1">Your products are saved locally. Connect Supabase to publish your shop online.</p>
              </div>
            )}

            <div className="bg-accent/30 rounded-2xl p-6 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Globe className="h-6 w-6 text-primary" />
                <div className="text-left">
                  <p className="font-medium">Your Live Shop</p>
                  <p className="text-sm text-muted-foreground">Share this link with customers</p>
                </div>
              </div>

              <div className="flex gap-2 mb-4">
                <div className="flex-1 bg-background rounded-xl px-4 py-3 font-mono text-sm border">
                  {shopUrl}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopy}
                  className="rounded-xl"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {whatsappNumber && (
                  <Button
                    variant="outline"
                    className="h-12 text-base rounded-xl"
                    onClick={handleWhatsAppShare}
                  >
                    <MessageCircle className="h-5 w-5 mr-2" />
                    WhatsApp
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="h-12 text-base rounded-xl"
                  onClick={handleCopy}
                >
                  <Copy className="h-5 w-5 mr-2" />
                  Copy Link
                </Button>
                <Button
                  variant="outline"
                  className="h-12 text-base rounded-xl"
                  onClick={handleViewShop}
                >
                  <Store className="h-5 w-5 mr-2" />
                  View Live Shop
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <Button
                className="w-full h-14 text-base bg-primary hover:bg-primary/90 rounded-2xl"
                onClick={handleViewShop}
              >
                View Shop
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>

              <Button
                variant="outline"
                className="w-full h-14 text-base rounded-2xl"
                onClick={handleShare}
              >
                <Share2 className="h-5 w-5 mr-2" />
                Share Link
              </Button>

              <Button
                variant="ghost"
                className="w-full h-14 text-base rounded-2xl"
                onClick={handleDone}
              >
                Done
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
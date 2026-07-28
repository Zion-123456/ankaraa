'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Navigation } from '@/components/navigation';
import { ChevronLeft, ChevronRight, Edit2, Check, X, Sparkles, Tag, DollarSign, ShoppingBag, Loader2, Undo2, Eye } from 'lucide-react';
import { useProducts, useUpsertProduct } from '@/hooks';
import { getProduct, putProduct, type ProductRecord, updateCollectionStock } from '@/lib/storage/indexeddb';
import { recordEdit } from '@/lib/services/analytics';

const SWIPE_THRESHOLD = 50;

export default function ReviewPage() {
  const queryClient = useQueryClient();
  const upsertProduct = useUpsertProduct();
  const router = useRouter();
  const { data: allProducts = [], isLoading } = useProducts();
  const [sessionIds, setSessionIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const [editedProduct, setEditedProduct] = useState<ProductRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isMarkingSold, setIsMarkingSold] = useState(false);
  const [undoTimeout, setUndoTimeout] = useState<number | null>(null);
  const [justSoldId, setJustSoldId] = useState<string | null>(null);
  const [editCounts, setEditCounts] = useState<Record<string, number>>({});
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ids = params.get('ids')?.split(',').filter(Boolean) || [];
    setSessionIds(ids);
  }, []);

  const sessionProducts = useMemo(() => {
    if (sessionIds.length === 0) return allProducts;
    return allProducts.filter(p => sessionIds.includes(p.id));
  }, [allProducts, sessionIds]);

  useEffect(() => {
    if (!isLoading && sessionProducts.length > 0) {
      setCurrentProduct(sessionProducts[currentIndex]);
    }
  }, [isLoading, sessionProducts, currentIndex]);

  const [currentProduct, setCurrentProduct] = useState<ProductRecord | null>(null);

  const handleSave = async () => {
    if (!editedProduct) return;
    setIsSaving(true);
    try {
      const updated = { ...editedProduct, updatedAt: Date.now() };
      await putProduct(updated);
      queryClient.setQueryData(['products'], (old) => {
        const products = (old as ProductRecord[] | undefined) ?? allProducts;
        return products.map((p) => (p.id === updated.id ? updated : p));
      });
      setEditing(false);
      setEditCounts(prev => ({ ...prev, [updated.id]: (prev[updated.id] || 0) + 1 }));
      recordEdit(updated.id);
    } catch {
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkAsSold = async () => {
    if (!currentProduct) return;
    setIsMarkingSold(true);
    try {
      const updated = { ...currentProduct, status: 'sold' as const, updatedAt: Date.now() };
      await putProduct(updated);
      queryClient.setQueryData(['products'], (old) => {
        const products = (old as ProductRecord[] | undefined) ?? allProducts;
        return products.map((p) => (p.id === updated.id ? updated : p));
      });
      setCurrentProduct(updated);
      setJustSoldId(updated.id);

      const collections = updated.collections || [];
      if (collections.length > 0) {
        const allCollections = await import('@/lib/storage/indexeddb').then(m => m.getAllCollections());
        const collection = allCollections.find(c => c.name === collections[0]);
        if (collection) {
          await updateCollectionStock(collection.id, {
            soldCount: (collection.soldCount || 0) + 1,
            availableCount: Math.max(0, (collection.availableCount || collection.productIds.length) - 1),
          });
        }
      }

      const timeout = window.setTimeout(() => {
        setJustSoldId(null);
        setUndoTimeout(null);
      }, 5000);
      setUndoTimeout(timeout);
    } catch {
    } finally {
      setIsMarkingSold(false);
    }
  };

  const handleUndoSold = async () => {
    if (!currentProduct || !justSoldId) return;
    if (undoTimeout) window.clearTimeout(undoTimeout);
    try {
      const updated = { ...currentProduct, status: 'available' as const, updatedAt: Date.now() };
      await putProduct(updated);
      queryClient.setQueryData(['products'], (old) => {
        const products = (old as ProductRecord[] | undefined) ?? allProducts;
        return products.map((p) => (p.id === updated.id ? updated : p));
      });
      setCurrentProduct(updated);
      setJustSoldId(null);
      setUndoTimeout(null);
    } catch {
    }
  };

  useEffect(() => {
    return () => {
      if (undoTimeout) window.clearTimeout(undoTimeout);
    };
  }, [undoTimeout]);

  const handleNext = () => {
    if (currentIndex < sessionProducts.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setEditing(false);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setEditing(false);
    }
  };

  const handleEdit = () => {
    setEditing(true);
    setEditedProduct(currentProduct);
  };

  const handleCancel = () => {
    setEditedProduct(sessionProducts[currentIndex]);
    setEditing(false);
  };

  const handleLooksGood = () => {
    setEditing(false);
    setTimeout(() => {
      if (currentIndex < sessionProducts.length - 1) {
        handleNext();
      }
    }, 400);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (editing) return;
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > SWIPE_THRESHOLD) {
      if (diff > 0) {
        handleNext();
      } else {
        handlePrevious();
      }
    }
    touchStartX.current = 0;
    touchEndX.current = 0;
  };

  const handlePublish = () => {
    const params = new URLSearchParams();
    params.set('ids', sessionProducts.map(p => p.id).join(','));
    router.push(`/publish?${params.toString()}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (sessionProducts.length === 0) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="px-6 pt-12 text-center">
          <h1 className="text-3xl font-semibold tracking-tight mb-2">Review</h1>
          <p className="text-muted-foreground text-lg">No products to review</p>
          <Button className="mt-4" onClick={() => router.push('/capture')}>
            Capture Images First
          </Button>
        </div>
        <Navigation />
      </div>
    );
  }

  const confidence = currentProduct?.confidence;
  const confidencePercent = confidence !== undefined ? Math.round(confidence * 100) : null;
  const showLooksGood = confidencePercent !== null && confidencePercent > 70 && !editing;
  const editCount = editCounts[currentProduct?.id || ''] || 0;

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-6 pt-12 pb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight mb-2">Review</h1>
              <p className="text-muted-foreground text-lg">
                {currentIndex + 1} of {sessionProducts.length} products
              </p>
            </div>
            <button
              onClick={handleEdit}
              className="p-3 rounded-xl hover:bg-accent transition-colors"
            >
              <Edit2 className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>
        </motion.div>
      </div>

      <div className="px-6">
        {currentProduct && (
          <div
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentIndex}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              >
            <div className="relative overflow-hidden rounded-2xl shadow-premium bg-card">
              <div className="aspect-square relative overflow-hidden">
                <img
                  src={currentProduct.images[0]}
                  alt={currentProduct.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute top-4 left-4 flex gap-2">
                  {currentProduct.isNewArrival && (
                    <Badge className="bg-green-500 text-white">New Arrival</Badge>
                  )}
                  {!currentProduct.isNewArrival && (
                    <Badge variant="secondary" className="bg-white/20 text-white backdrop-blur-sm">Existing Stock</Badge>
                  )}
                  {confidencePercent !== null && (
                    <Badge className="bg-primary/90 text-primary-foreground">
                      {confidencePercent}% AI
                    </Badge>
                  )}
                </div>
              </div>

              <div className="p-6 space-y-4">
                {editing ? (
                  <div className="space-y-4">
                    <Input
                      value={editedProduct?.title || ''}
                      onChange={(e) => setEditedProduct(prev => prev ? { ...prev, title: e.target.value } : prev)}
                      placeholder="Product title"
                      className="text-lg h-12 rounded-xl"
                      autoFocus
                    />
                    <Input
                      value={editedProduct?.description || ''}
                      onChange={(e) => setEditedProduct(prev => prev ? { ...prev, description: e.target.value } : prev)}
                      placeholder="Description"
                      className="h-12 rounded-xl"
                    />
                    <Input
                      type="number"
                      value={editedProduct?.price || ''}
                      onChange={(e) => setEditedProduct(prev => prev ? { ...prev, price: parseInt(e.target.value) || 0 } : prev)}
                      placeholder="Price (₦)"
                      className="text-lg h-12 rounded-xl"
                    />
                    <div className="flex gap-3">
                      <Button size="lg" onClick={handleSave} className="flex-1 rounded-xl" disabled={isSaving}>
                        {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5 mr-2" />}
                        Save
                      </Button>
                      <Button size="lg" variant="outline" onClick={handleCancel} className="flex-1 rounded-xl">
                        <X className="h-5 w-5 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xl font-semibold mb-1">{currentProduct.title}</h3>
                      <p className="text-muted-foreground">
                        {currentProduct.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-foreground">
                        <DollarSign className="h-6 w-6" />
                        <span className="text-3xl font-bold">₦{(currentProduct.price || 0).toLocaleString()}</span>
                      </div>
                      {editCount > 0 && (
                        <Badge variant="outline" className="text-xs">
                          {editCount} edit{editCount !== 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {currentProduct.collections.map(collection => (
                        <span key={collection} className="px-3 py-1.5 rounded-full bg-accent text-sm">
                          {collection}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {currentProduct.colors.map(color => (
                        <span key={color} className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm">
                          {color}
                        </span>
                      ))}
                    </div>

                    {currentProduct.sku && (
                      <p className="text-xs text-muted-foreground font-mono">SKU: {currentProduct.sku}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
           </motion.div>
         </AnimatePresence>
        </div>
          )}
       </div>

      {justSoldId === currentProduct?.id && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-6 mt-4"
        >
          <div className="flex items-center justify-between bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-red-500" />
              <span className="text-sm font-medium text-red-700">Marked as sold</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleUndoSold}
              className="text-red-700 hover:text-red-800"
            >
              <Undo2 className="h-4 w-4 mr-1" />
              Undo
            </Button>
          </div>
        </motion.div>
      )}

      <div className="px-6 mt-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="lg"
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            className="flex-1 h-14 rounded-2xl"
          >
            <ChevronLeft className="h-5 w-5 mr-2" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={handleNext}
            disabled={currentIndex === sessionProducts.length - 1}
            className="flex-1 h-14 rounded-2xl"
          >
            Next
            <ChevronRight className="h-5 w-5 ml-2" />
          </Button>
        </div>
      </div>

      {currentIndex === sessionProducts.length - 1 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-6 mt-6 space-y-3"
        >
          {showLooksGood && (
            <Button
              size="lg"
              className="w-full h-16 text-lg bg-green-600 hover:bg-green-700 rounded-2xl shadow-premium"
              onClick={handleLooksGood}
            >
              <Eye className="h-5 w-5 mr-2" />
              Looks Good
            </Button>
          )}
          {currentProduct?.status !== 'sold' && (
            <Button
              variant="outline"
              size="lg"
              className="w-full h-14 text-base rounded-2xl border-red-500/30 text-red-500 hover:bg-red-500/10"
              onClick={handleMarkAsSold}
              disabled={isMarkingSold}
            >
              {isMarkingSold ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <ShoppingBag className="h-5 w-5 mr-2" />}
              Mark as Sold
            </Button>
          )}
          <Button
            size="lg"
            className="w-full h-16 text-lg bg-primary hover:bg-primary/90 rounded-2xl shadow-premium"
            onClick={handlePublish}
          >
            Publish Collection
          </Button>
        </motion.div>
      )}

      <Navigation />
    </div>
  );
}

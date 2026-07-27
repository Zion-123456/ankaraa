'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Navigation } from '@/components/navigation';
import { Plus, Clock, FileText, Package, Truck, Tag } from 'lucide-react';
import { useCollections } from '@/hooks';
import { useRouter } from 'next/navigation';
import { getProduct, getAllProducts, type CollectionRecord } from '@/lib/storage/indexeddb';
import { Badge } from '@/components/ui/badge';

export default function CollectionsPage() {
  const router = useRouter();
  const { data: collections = [], isLoading } = useCollections();
  const [coverImages, setCoverImages] = useState<Record<string, string>>({});
  const [collectionStock, setCollectionStock] = useState<Record<string, { initialStock: number; availableCount: number; soldCount: number }>>({});

  useEffect(() => {
    async function loadCovers() {
      const images: Record<string, string> = {};
      const products = await getAllProducts();
      for (const collection of collections) {
        const firstProductId = collection.productIds[0];
        const product = products.find(p => p.id === firstProductId);
        if (product?.images[0]) {
          images[collection.id] = product.images[0];
        }
      }
      setCoverImages(images);
    }
    if (collections.length > 0) {
      loadCovers();
    }
  }, [collections]);

  useEffect(() => {
    async function loadStock() {
      const stockMap: Record<string, { initialStock: number; availableCount: number; soldCount: number }> = {};
      for (const col of collections) {
        stockMap[col.id] = {
          initialStock: col.initialStock ?? col.productIds.length ?? 0,
          availableCount: col.availableCount ?? 0,
          soldCount: col.soldCount ?? 0,
        };
      }
      setCollectionStock(stockMap);
    }
    if (collections.length > 0) {
      loadStock();
    }
  }, [collections]);

  const sortedCollections = useMemo(() => {
    return [...collections].sort((a, b) => {
      const aDate = b.deliveryDate || b.createdAt;
      const bDate = a.deliveryDate || a.createdAt;
      return aDate - bDate;
    });
  }, [collections]);

  const formatDate = (timestamp: number | undefined) => {
    if (!timestamp) return 'No date';
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-6 pt-12 pb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1 className="text-4xl font-semibold tracking-tight mb-2">Collections</h1>
          <p className="text-muted-foreground text-lg">Your fabric catalogues</p>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="px-6 mb-6"
      >
        <button
          className="w-full py-6 rounded-2xl border-2 border-dashed border-border/50 hover:border-border hover:bg-accent/30 transition-all group"
          onClick={() => router.push('/capture')}
        >
          <div className="flex items-center justify-center gap-3">
            <Plus className="h-6 w-6 text-muted-foreground group-hover:text-foreground transition-colors" />
            <span className="text-muted-foreground group-hover:text-foreground transition-colors font-medium">
              Start New Collection
            </span>
          </div>
        </button>
      </motion.div>

      {isLoading ? (
        <div className="px-6 text-center py-12">
          <p className="text-muted-foreground">Loading collections...</p>
        </div>
      ) : collections.length === 0 ? (
        <div className="px-6 text-center py-12">
          <p className="text-muted-foreground">No collections yet</p>
        </div>
      ) : (
        <div className="px-6 space-y-6">
          {sortedCollections.map((collection, index) => {
            const status = collection.synced ? 'published' : 'draft';
            const productCount = collection.productIds.length;
            const coverImage = coverImages[collection.id] || `https://via.placeholder.com/400x300/3b82f6/ffffff?text=${encodeURIComponent(collection.name)}`;
            const progress = collection.productIds.length > 0 ? Math.round((collection.productIds.length / 10) * 100) : 0;
            const stock = collectionStock[collection.id] || { initialStock: 0, availableCount: 0, soldCount: 0 };
            const deliveryDate = collection.deliveryDate;

            return (
              <motion.div
                key={collection.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + index * 0.08 }}
                className="group cursor-pointer"
                onClick={() => router.push(`/collections/${collection.id}`)}
              >
                <div className="relative overflow-hidden rounded-2xl shadow-soft group-hover:shadow-medium transition-all duration-300">
                  <div className="aspect-[4/3] relative overflow-hidden">
                    <img
                      src={coverImage}
                      alt={collection.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                    <div className="absolute top-4 right-4 flex gap-2">
                      <div className={`px-3 py-1.5 rounded-full text-xs font-medium backdrop-blur-sm ${
                        status === 'published'
                          ? 'bg-green-500/90 text-white'
                          : 'bg-amber-500/90 text-white'
                      }`}>
                        {status === 'published' ? 'Published' : 'Draft'}
                      </div>
                      {collection.isNewArrival && (
                        <Badge variant="secondary" className="backdrop-blur-sm">New Arrival</Badge>
                      )}
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <h3 className="text-white text-xl font-semibold mb-2">{collection.name}</h3>
                    {deliveryDate && (
                      <p className="text-white/80 text-sm flex items-center gap-1.5 mb-2">
                        <Truck className="h-4 w-4" />
                        Delivered: {formatDate(deliveryDate)}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-white/80 text-sm">
                      <span className="flex items-center gap-1.5">
                        <FileText className="h-4 w-4" />
                        {productCount} products
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4" />
                        {collection.updatedAt ? new Date(collection.updatedAt).toLocaleDateString() : 'Just now'}
                      </span>
                    </div>
                    {stock.initialStock > 0 && (
                      <div className="mt-3 flex gap-3 text-white/80 text-xs">
                        <span className="flex items-center gap-1">
                          <Package className="h-3 w-3" />
                          Received: {stock.initialStock}
                        </span>
                        <span className="flex items-center gap-1">
                          <Tag className="h-3 w-3" />
                          Available: {stock.availableCount}
                        </span>
                        <span className="flex items-center gap-1">
                          <span>Sold: {stock.soldCount}</span>
                        </span>
                      </div>
                    )}
                    {status === 'draft' && (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-white/80 text-xs mb-1">
                          <span>Progress</span>
                          <span>{progress}%</span>
                        </div>
                        <div className="h-1.5 bg-white/30 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-white rounded-full transition-all duration-500"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <Navigation />
    </div>
  );
}
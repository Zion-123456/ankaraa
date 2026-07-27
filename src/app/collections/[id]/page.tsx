'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import { Navigation } from '@/components/navigation';
import { ArrowLeft, Edit2, MoreVertical, Tag, DollarSign, CheckCircle2, Clock, ShoppingBag, Truck, Undo2 } from 'lucide-react';
import { getCollection, getAllProducts, putProduct, type CollectionRecord, type ProductRecord } from '@/lib/storage/indexeddb';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function CollectionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const collectionId = params.id as string;
  const [collection, setCollection] = useState<CollectionRecord | null>(null);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [soldProductId, setSoldProductId] = useState<string | null>(null);
  const [undoableProducts, setUndoableProducts] = useState<Map<string, number>>(new Map());

  useEffect(() => {
    loadData();
  }, [collectionId]);

  useEffect(() => {
    const interval = setInterval(() => {
      setUndoableProducts(prev => {
        const now = Date.now();
        const next = new Map(prev);
        for (const [id, timestamp] of next) {
          if (now - timestamp > 5 * 60 * 1000) {
            next.delete(id);
          }
        }
        return next;
      });
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  async function loadData() {
    try {
      const col = await getCollection(collectionId);
      setCollection(col || null);

      if (col) {
        const allProducts = await getAllProducts();
        const matched = allProducts.filter(p =>
          p.collections.includes(col.name)
        );
        setProducts(matched.length > 0 ? matched : allProducts);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }

  const handleMarkAsSold = useCallback(async (productId: string) => {
    setSoldProductId(productId);
    try {
      const product = products.find(p => p.id === productId);
      if (product) {
        const updated = { ...product, status: 'sold' as const, updatedAt: Date.now() };
        await putProduct(updated);
        setProducts(prev => prev.map(p => p.id === productId ? updated : p));
        setUndoableProducts(prev => new Map(prev).set(productId, Date.now()));
      }
    } catch {
    } finally {
      setSoldProductId(null);
    }
  }, [products]);

  const handleUndo = useCallback(async (productId: string) => {
    try {
      const product = products.find(p => p.id === productId);
      if (product && product.status === 'sold') {
        const updated = { ...product, status: 'available' as const, updatedAt: Date.now() };
        await putProduct(updated);
        setProducts(prev => prev.map(p => p.id === productId ? updated : p));
        setUndoableProducts(prev => {
          const next = new Map(prev);
          next.delete(productId);
          return next;
        });
      }
    } catch {
    }
  }, [products]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-500';
      case 'reserved': return 'bg-yellow-500';
      case 'sold': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const isUndoable = useCallback((productId: string) => {
    const timestamp = undoableProducts.get(productId);
    if (!timestamp) return false;
    return Date.now() - timestamp <= 5 * 60 * 1000;
  }, [undoableProducts]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="px-6 pt-12 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
        </div>
        <Navigation />
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="px-6 pt-12 text-center">
          <h1 className="text-3xl font-semibold tracking-tight mb-2">Collection Not Found</h1>
          <p className="text-muted-foreground mb-4">This collection does not exist.</p>
          <Button onClick={() => router.push('/collections')}>Back to Collections</Button>
        </div>
        <Navigation />
      </div>
    );
  }

  const availableCount = products.filter(p => p.status === 'available').length;
  const soldCount = products.filter(p => p.status === 'sold').length;
  const reservedCount = products.filter(p => p.status === 'reserved').length;

  const collectionStock = collection.initialStock ?? products.length;
  const collectionSold = collection.soldCount ?? soldCount;
  const collectionAvailable = collection.availableCount ?? availableCount;

  const formatDate = (timestamp: number | undefined) => {
    if (!timestamp) return 'No delivery date';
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
          <button
            onClick={() => router.push('/collections')}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            Back to Collections
          </button>

          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight mb-2">{collection.name}</h1>
              <p className="text-muted-foreground text-lg">{products.length} products</p>
            </div>
            <div className="flex gap-2">
              <button className="p-2 rounded-xl hover:bg-accent transition-colors">
                <Edit2 className="h-5 w-5 text-muted-foreground" />
              </button>
              <button className="p-2 rounded-xl hover:bg-accent transition-colors">
                <MoreVertical className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
          </div>

          {collection.deliveryDate && (
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Truck className="h-4 w-4" />
              Delivery Date: {formatDate(collection.deliveryDate)}
            </div>
          )}
        </motion.div>
      </div>

      <div className="px-6 mb-6">
        <div className="flex gap-4">
          <div className="flex-1 bg-accent/30 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <CheckCircle2 className="h-4 w-4" />
              Initial Stock
            </div>
            <p className="text-2xl font-semibold">{collectionStock}</p>
          </div>
          <div className="flex-1 bg-accent/30 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <Tag className="h-4 w-4" />
              Available
            </div>
            <p className="text-2xl font-semibold">{collectionAvailable}</p>
          </div>
          <div className="flex-1 bg-accent/30 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <ShoppingBag className="h-4 w-4" />
              Sold
            </div>
            <p className="text-2xl font-semibold">{collectionSold}</p>
          </div>
        </div>
      </div>

      {products.length > 0 ? (
        <div className="px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="text-xl font-semibold mb-4">Products</h2>
          </motion.div>

          <div className="grid grid-cols-2 gap-4">
            {products.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + index * 0.05 }}
                className="group cursor-pointer"
              >
                <div className="relative overflow-hidden rounded-2xl shadow-soft group-hover:shadow-medium transition-all duration-300">
                  <div className="aspect-square relative overflow-hidden">
                    <img
                      src={product.images[0]}
                      alt={product.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    <div className="absolute top-3 right-3">
                      <div className={`w-3 h-3 rounded-full border-2 border-white ${getStatusColor(product.status)}`} />
                    </div>
                  </div>

                  <div className="p-4 bg-card">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">{product.id}</p>
                        <p className="text-sm font-medium line-clamp-2">{product.title}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-1 text-foreground">
                        <DollarSign className="h-4 w-4" />
                        <span className="font-semibold">₦{(product.price || 0).toLocaleString()}</span>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        product.status === 'sold' ? 'text-red-600 bg-red-50' :
                        product.status === 'reserved' ? 'text-amber-600 bg-amber-50' :
                        'text-green-600 bg-green-50'
                      }`}>
                        {product.status}
                      </span>
                    </div>

                    {product.status !== 'sold' ? (
                      <Button
                        size="sm"
                        className="w-full"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkAsSold(product.id);
                        }}
                        disabled={soldProductId === product.id}
                      >
                        {soldProductId === product.id ? 'Saving...' : 'Mark as Sold'}
                      </Button>
                    ) : (
                      isUndoable(product.id) && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUndo(product.id);
                          }}
                        >
                          <Undo2 className="h-4 w-4 mr-2" />
                          Undo
                        </Button>
                      )
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        <div className="px-6 text-center py-12">
          <p className="text-muted-foreground">No products in this collection yet</p>
        </div>
      )}

      <Navigation />
    </div>
  );
}
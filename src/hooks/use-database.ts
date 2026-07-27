import { useQuery, useQueryClient, useMutation, useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useCallback } from 'react';
import {
  getDB,
  getAllProducts,
  getProductsBySeller,
  putProduct,
  deleteProduct,
  getAllCollections,
  getCollectionsBySeller,
  putCollection,
  putSyncRecord,
  getSyncRecords,
  deleteSyncRecord,
  clearSyncRecords,
  type ProductRecord,
  type CollectionRecord,
  type SyncRecord,
} from '@/lib/storage/indexeddb';
import { getSupabaseClient } from '@/lib/services/supabase';
import { processSyncQueue } from '@/lib/sync/sync-manager';

export function useProducts(sellerId?: string) {
  return useQuery<ProductRecord[]>({
    queryKey: ['products', sellerId],
    queryFn: async () => {
      if (sellerId) {
        return getProductsBySeller(sellerId);
      }
      return getAllProducts();
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useProduct(id: string) {
  return useQuery<ProductRecord | undefined>({
    queryKey: ['product', id],
    queryFn: () => getProductFromDB(id),
    enabled: !!id,
  });
}

async function getProductFromDB(id: string): Promise<ProductRecord | undefined> {
  const db = await getDB();
  const tx = db.transaction('products');
  return tx.store.get(id);
}

export function useUpsertProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (product: ProductRecord) => {
      await putProduct(product);

      if (navigator.onLine) {
        try {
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
            updated_at: new Date(product.updatedAt).toISOString(),
          });
          if (error) throw error;
        } catch {
          await putSyncRecord({
            id: `sync-${Date.now()}`,
            action: 'upsert',
            entity: 'product',
            entityId: product.id,
            payload: product,
            retries: 0,
            createdAt: Date.now(),
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await deleteProduct(id);

      if (navigator.onLine) {
        try {
          await getSupabaseClient().from('products').delete().eq('id', id);
        } catch {
          await putSyncRecord({
            id: `sync-${Date.now()}`,
            action: 'delete',
            entity: 'product',
            entityId: id,
            payload: { id },
            retries: 0,
            createdAt: Date.now(),
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useCollections(sellerId?: string) {
  return useQuery<CollectionRecord[]>({
    queryKey: ['collections', sellerId],
    queryFn: async () => {
      if (sellerId) {
        return getCollectionsBySeller(sellerId);
      }
      return getAllCollections();
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useUpsertCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (collection: CollectionRecord) => {
      await putCollection(collection);

      if (navigator.onLine) {
        try {
          const { error } = await getSupabaseClient().from('collections').upsert({
            id: collection.id,
            name: collection.name,
            description: collection.description || '',
            product_ids: collection.productIds,
            seller_id: collection.sellerId,
            updated_at: new Date(collection.updatedAt).toISOString(),
          });
          if (error) throw error;
        } catch {
          await putSyncRecord({
            id: `sync-${Date.now()}`,
            action: 'upsert',
            entity: 'collection',
            entityId: collection.id,
            payload: collection,
            retries: 0,
            createdAt: Date.now(),
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
    },
  });
}

export function useSyncQueue() {
  return useQuery<SyncRecord[]>({
    queryKey: ['syncQueue'],
    queryFn: () => getSyncRecords(),
    refetchInterval: 5000,
  });
}

export function useProcessImages() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (files: File[]) => {
      const results: string[] = [];
      for (const file of files) {
        const processed = await processImageFile(file);
        results.push(processed);
      }
      return results;
    },
    onSuccess: (urls) => {
      queryClient.setQueryData(['processed-images'], urls);
    },
  });
}

export function processImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (!e.target?.result) {
        reject(new Error('Failed to read image'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1920;
        let { width, height } = img;
        if (width > maxDim) { height = (maxDim / width) * height; width = maxDim; }
        if (height > maxDim) { width = (maxDim / height) * height; height = maxDim; }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Failed to process image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function useSyncQueueConsumer() {
  useEffect(() => {
    if (navigator.onLine) {
      processSyncQueue();
    }

    const handleOnline = () => {
      processSyncQueue();
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, []);
}

export function useAutoSync() {
  useEffect(() => {
    if (!navigator.onLine) return;

    processSyncQueue();

    const interval = setInterval(() => {
      if (navigator.onLine) {
        processSyncQueue();
      }
    }, 30000);

    return () => {
      clearInterval(interval);
    };
  }, []);
}
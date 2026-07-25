import {
  getSyncRecords,
  deleteSyncRecord,
  putSyncRecord,
  type SyncRecord,
} from '@/lib/storage/indexeddb';
import { getSupabaseClient } from '@/lib/services/supabase';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

async function delay(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processSyncQueue(): Promise<void> {
  const records = await getSyncRecords();
  if (records.length === 0) return;

  for (const record of records) {
    if (record.retries >= MAX_RETRIES) {
      await deleteSyncRecord(record.id);
      continue;
    }

    try {
      await replayOperation(record);
      await deleteSyncRecord(record.id);
    } catch {
      await putSyncRecord({
        ...record,
        retries: record.retries + 1,
      });
      await delay(RETRY_DELAY_MS);
    }
  }
}

async function replayOperation(record: SyncRecord): Promise<void> {
  const payload = record.payload as Record<string, unknown>;

  switch (record.entity) {
    case 'product':
      await replayProduct(record.action, record.entityId, payload);
      break;
    case 'collection':
      await replayCollection(record.action, record.entityId, payload);
      break;
    case 'image':
      await replayImage(record.action, record.entityId, payload);
      break;
  }
}

async function replayProduct(
  action: string,
  entityId: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (action === 'upsert') {
    await getSupabaseClient().from('products').upsert({
      id: payload.id as string,
      title: payload.title as string,
      description: (payload.description as string) || '',
      price: payload.price as number,
      images: payload.images as string[],
      status: payload.status as string,
      collections: payload.collections as string[],
      colors: payload.colors as string[],
      seller_id: payload.sellerId as string,
      updated_at: new Date(payload.updatedAt as number).toISOString(),
    });
  } else if (action === 'delete') {
    await getSupabaseClient().from('products').delete().eq('id', entityId);
  }
}

async function replayCollection(
  action: string,
  entityId: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (action === 'upsert') {
    await getSupabaseClient().from('collections').upsert({
      id: payload.id as string,
      name: payload.name as string,
      description: (payload.description as string) || '',
      product_ids: payload.productIds as string[],
      seller_id: payload.sellerId as string,
      updated_at: new Date(payload.updatedAt as number).toISOString(),
    });
  } else if (action === 'delete') {
    await getSupabaseClient().from('collections').delete().eq('id', entityId);
  }
}

async function replayImage(
  action: string,
  entityId: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (action === 'upsert') {
    await getSupabaseClient().from('images').upsert({
      id: payload.id as string,
      product_id: payload.productId as string,
      url: payload.url as string,
      cloudinary_url: payload.cloudinaryUrl as string,
      uploaded: payload.uploaded as boolean,
    });
  } else if (action === 'delete') {
    await getSupabaseClient().from('images').delete().eq('id', entityId);
  }
}

export const syncManager = {
  processSyncQueue,
  MAX_RETRIES,
  RETRY_DELAY_MS,
};
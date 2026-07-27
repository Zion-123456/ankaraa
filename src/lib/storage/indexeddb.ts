import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

interface AnkaraaDB extends DBSchema {
  products: {
    key: string;
    value: ProductRecord;
    indexes: { 'by-seller': string; 'by-status': string; 'by-collection': string };
  };
  collections: {
    key: string;
    value: CollectionRecord;
    indexes: { 'by-seller': string };
  };
  sellers: {
    key: string;
    value: SellerRecord;
  };
  images: {
    key: string;
    value: ImageRecord;
    indexes: { 'by-product': string };
  };
  syncQueue: {
    key: string;
    value: SyncRecord;
  };
  metrics: {
    key: string;
    value: MetricsRecord;
    indexes: { 'by-session': string };
  };
}

export interface ProductRecord {
  id: string;
  title: string;
  description?: string;
  price: number;
  images: string[];
  status: 'available' | 'reserved' | 'sold';
  collections: string[];
  colors: string[];
  sku?: string;
  confidence?: number;
  sellerId: string;
  createdAt: number;
  updatedAt: number;
  synced: boolean;
  intakeDate?: number;
  isNewArrival?: boolean;
}

export interface CollectionRecord {
  id: string;
  name: string;
  description?: string;
  productIds: string[];
  sellerId: string;
  createdAt: number;
  updatedAt: number;
  synced: boolean;
  initialStock?: number;
  soldCount?: number;
  availableCount?: number;
  deliveryDate?: number;
  isNewArrival?: boolean;
}

export interface SellerRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  storeName?: string;
  storeSlug: string;
  whatsappNumber?: string;
  createdAt: number;
}

export interface ImageRecord {
  id: string;
  productId: string;
  url: string;
  cloudinaryUrl?: string;
  uploaded: boolean;
  createdAt: number;
}

export interface SyncRecord {
  id: string;
  action: 'upsert' | 'delete';
  entity: 'product' | 'collection' | 'image';
  entityId: string;
  payload: unknown;
  retries: number;
  createdAt: number;
}

export interface MetricsRecord {
  id: string;
  sessionId: string;
  sellerId: string;
  startedAt: number;
  completedAt?: number;
  captureToPublishMs?: number;
  aiEditsPerProduct: number[];
  duplicateDetections: number;
  voiceUsed: boolean;
  voiceVsTyping: 'voice' | 'typing';
  processingTimeMs: number;
  publishedCount: number;
  dropOffStep?: string;
  createdAt: number;
}

const DB_NAME = 'ankaraa';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase<AnkaraaDB> | null = null;

export async function getDB(): Promise<IDBPDatabase<AnkaraaDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<AnkaraaDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('products')) {
        const products = db.createObjectStore('products', { keyPath: 'id' });
        products.createIndex('by-seller', 'sellerId');
        products.createIndex('by-status', 'status');
        products.createIndex('by-collection', 'collections', { multiEntry: true });
      }
      if (!db.objectStoreNames.contains('collections')) {
        const collections = db.createObjectStore('collections', { keyPath: 'id' });
        collections.createIndex('by-seller', 'sellerId');
      }
      if (!db.objectStoreNames.contains('sellers')) {
        db.createObjectStore('sellers', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('images')) {
        const images = db.createObjectStore('images', { keyPath: 'id' });
        images.createIndex('by-product', 'productId');
      }
      if (!db.objectStoreNames.contains('syncQueue')) {
        db.createObjectStore('syncQueue', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('metrics')) {
        const metrics = db.createObjectStore('metrics', { keyPath: 'id' });
        metrics.createIndex('by-session', 'sessionId');
      }
    },
  });

  return dbInstance;
}

export async function putProduct(product: ProductRecord): Promise<void> {
  const db = await getDB();
  await db.put('products', product);
}

export async function getProduct(id: string): Promise<ProductRecord | undefined> {
  const db = await getDB();
  return db.get('products', id);
}

export async function getProductsBySeller(sellerId: string): Promise<ProductRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex('products', 'by-seller', sellerId);
}

export async function getProductsByStatus(
  sellerId: string,
  status: 'available' | 'reserved' | 'sold'
): Promise<ProductRecord[]> {
  const db = await getDB();
  const index = db.transaction('products').store.index('by-status');
  const all = await index.getAll();
  return all.filter((p) => p.sellerId === sellerId && p.status === status);
}

export async function getAllProducts(): Promise<ProductRecord[]> {
  const db = await getDB();
  return db.getAll('products');
}

export async function deleteProduct(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('products', id);
}

export async function putCollection(collection: CollectionRecord): Promise<void> {
  const db = await getDB();
  await db.put('collections', collection);
}

export async function getCollection(id: string): Promise<CollectionRecord | undefined> {
  const db = await getDB();
  return db.get('collections', id);
}

export async function getCollectionsBySeller(sellerId: string): Promise<CollectionRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex('collections', 'by-seller', sellerId);
}

export async function getAllCollections(): Promise<CollectionRecord[]> {
  const db = await getDB();
  return db.getAll('collections');
}

export async function putImage(image: ImageRecord): Promise<void> {
  const db = await getDB();
  await db.put('images', image);
}

export async function getImagesByProduct(productId: string): Promise<ImageRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex('images', 'by-product', productId);
}

export async function putSyncRecord(record: SyncRecord): Promise<void> {
  const db = await getDB();
  await db.put('syncQueue', record);
}

export async function getSyncRecords(): Promise<SyncRecord[]> {
  const db = await getDB();
  return db.getAll('syncQueue');
}

export async function deleteSyncRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('syncQueue', id);
}

export async function clearSyncRecords(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('syncQueue', 'readwrite');
  await tx.store.clear();
  await tx.done;
}

export async function getAllSellers(): Promise<SellerRecord[]> {
  const db = await getDB();
  return db.getAll('sellers');
}

export async function putSeller(seller: SellerRecord): Promise<void> {
  const db = await getDB();
  await db.put('sellers', seller);
}

export async function markProductSold(productId: string): Promise<ProductRecord | undefined> {
  const db = await getDB();
  const product = await db.get('products', productId);
  if (!product || product.status === 'sold') return product;
  const updated: ProductRecord = {
    ...product,
    status: 'sold',
    updatedAt: Date.now(),
  };
  await db.put('products', updated);
  return updated;
}

export async function undoMarkProductSold(productId: string): Promise<ProductRecord | undefined> {
  const db = await getDB();
  const product = await db.get('products', productId);
  if (!product || product.status !== 'sold') return product;
  const updated: ProductRecord = {
    ...product,
    status: 'available',
    updatedAt: Date.now(),
  };
  await db.put('products', updated);
  return updated;
}

export async function getProductsByIntakeDate(sellerId: string): Promise<ProductRecord[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('products', 'by-seller', sellerId);
  return all.sort((a, b) => (b.intakeDate || b.createdAt) - (a.intakeDate || a.createdAt));
}

export async function updateCollectionStock(
  collectionId: string,
  delta: { initialStock?: number; soldCount?: number; availableCount?: number }
): Promise<void> {
  const db = await getDB();
  const collection = await db.get('collections', collectionId);
  if (!collection) return;
  const updated: CollectionRecord = {
    ...collection,
    initialStock: delta.initialStock ?? collection.initialStock ?? 0,
    soldCount: delta.soldCount ?? collection.soldCount ?? 0,
    availableCount: delta.availableCount ?? collection.availableCount ?? 0,
    updatedAt: Date.now(),
  };
  await db.put('collections', updated);
}

export async function putMetrics(metrics: MetricsRecord): Promise<void> {
  const db = await getDB();
  await db.put('metrics', metrics);
}

export async function getMetricsBySession(sessionId: string): Promise<MetricsRecord | undefined> {
  const db = await getDB();
  return db.getFromIndex('metrics', 'by-session', sessionId);
}

export async function getAllMetrics(): Promise<MetricsRecord[]> {
  const db = await getDB();
  return db.getAll('metrics');
}

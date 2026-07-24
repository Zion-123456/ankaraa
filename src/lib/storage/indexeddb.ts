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
  sellerId: string;
  createdAt: number;
  updatedAt: number;
  synced: boolean;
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

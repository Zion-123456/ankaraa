export type ProductStatus = 'available' | 'reserved' | 'sold';

export interface Product {
  id: string;
  title: string;
  description?: string;
  price: number;
  images: string[];
  status: ProductStatus;
  collections: string[];
  colors: string[];
  tags?: string[];
  sku?: string;
  confidence?: number;
  createdAt: Date;
  updatedAt: Date;
  sellerId: string;
  intakeDate?: Date;
  isNewArrival?: boolean;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  productIds: string[];
  sellerId: string;
  createdAt: Date;
  updatedAt: Date;
  initialStock?: number;
  soldCount?: number;
  availableCount?: number;
  deliveryDate?: Date;
  isNewArrival?: boolean;
}

export interface Seller {
  id: string;
  name: string;
  email: string;
  phone?: string;
  storeName?: string;
  storeSlug: string;
  whatsappNumber?: string;
  createdAt: Date;
}

export interface ProcessingStep {
  id: string;
  name: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
}

export interface AIProcessingResult {
  products: Partial<Product>[];
  collections: Partial<Collection>[];
  steps: ProcessingStep[];
}

export interface ValidationMetrics {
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

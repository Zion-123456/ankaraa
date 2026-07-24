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
  createdAt: Date;
  updatedAt: Date;
  sellerId: string;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  productIds: string[];
  createdAt: Date;
  sellerId: string;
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
  collections: Collection[];
  steps: ProcessingStep[];
}

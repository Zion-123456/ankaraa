import { z } from 'zod';

export const productStatusSchema = z.enum(['available', 'reserved', 'sold']);

export const productSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  price: z.number().min(0).max(999999999),
  images: z.array(z.string().url()).min(1),
  status: productStatusSchema.default('available'),
  collections: z.array(z.string()).default([]),
  colors: z.array(z.string()).default([]),
  sellerId: z.string().min(1),
});

export const productCreateSchema = productSchema.omit({ id: true }).extend({
  id: z.string().optional(),
});

export const productUpdateSchema = productSchema.partial().extend({
  id: z.string().min(1),
});

export const productBulkCreateSchema = z.array(productCreateSchema);

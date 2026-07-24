import { z } from 'zod';

export const collectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100),
  description: z.string().max(1000).optional(),
  productIds: z.array(z.string()).default([]),
  sellerId: z.string().min(1),
});

export const collectionCreateSchema = collectionSchema.omit({ id: true }).extend({
  id: z.string().optional(),
});

export const collectionUpdateSchema = collectionSchema.partial().extend({
  id: z.string().min(1),
});

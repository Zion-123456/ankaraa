import { z } from 'zod';

export const imageProcessingStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(['pending', 'processing', 'completed', 'error']),
  progress: z.number().min(0).max(100),
  error: z.string().optional(),
});

export const aiProcessingResultSchema = z.object({
  products: z.array(
    z.object({
      title: z.string().min(1).max(200),
      description: z.string().max(2000).optional(),
      price: z.number().min(0).max(999999999).optional(),
      images: z.array(z.string().url()),
      colors: z.array(z.string()),
      collections: z.array(z.string()),
      confidence: z.number().min(0).max(1).optional(),
    })
  ),
  collections: z.array(
    z.object({
      name: z.string().min(1).max(100),
      products: z.array(z.string()),
    })
  ),
  steps: z.array(imageProcessingStepSchema),
});

export type AIProcessingResult = z.infer<typeof aiProcessingResultSchema>;
export type ImageProcessingStep = z.infer<typeof imageProcessingStepSchema>;

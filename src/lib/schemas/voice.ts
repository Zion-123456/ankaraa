import { z } from 'zod';

export const voiceProductSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  price: z.number().min(0).max(999999999).optional(),
  colors: z.array(z.string()).optional(),
  collections: z.array(z.string()).optional(),
  quantity: z.number().min(0).optional(),
  unit: z.enum(['yards', 'meters', 'pieces']).optional(),
});

export type VoiceProductInput = z.infer<typeof voiceProductSchema>;

export const voiceRawSchema = z.object({
  transcript: z.string().min(1),
  confidence: z.number().min(0).max(1).optional(),
});

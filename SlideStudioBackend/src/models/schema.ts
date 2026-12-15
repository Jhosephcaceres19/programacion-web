
import { z } from 'zod';

const slideTypeSchema = z.enum([
  'title',
  'content',
]);

const slideLayoutSchema = z.enum([
  'text-only',
  'image-only',
  'text-and-image',
]);

export const projectCreateSchema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().optional(),
});

export const projectSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(150),
  description: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),

  slide: z.array(
    z.object({
      id: z.string().uuid(),
      projectId: z.string().uuid(),

      title: z.string(),
      content: z.string(),

      type: slideTypeSchema,
      layout: slideLayoutSchema,

      imageUrl: z.string().optional(),
      author: z.string().optional(),
      topic: z.string().optional(),
      date: z.string().optional(),

      order: z.number().int().min(0),

      createdAt: z.string().datetime(),
      updatedAt: z.string().datetime(),
    }),
  ),
});

export const slideCreateSchema = z.object({
  title: z.string().default(''),
  content: z.string().default(''),

  type: slideTypeSchema.default('content'),
  layout: slideLayoutSchema.default('text-only'),

  imageUrl: z.string().optional(),
  author: z.string().optional(),
  topic: z.string().optional(),
  date: z.string().optional(),

  order: z.number().int().min(0),
});

export const slideUpdateSchema = slideCreateSchema;

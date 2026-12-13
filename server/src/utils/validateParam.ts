import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.string().uuid('Identifiant invalide'),
});

// Helper : retourne un string validé, ou jette une ZodError
export const validateId = (params: unknown): string => {
  return idParamSchema.parse(params).id;
};
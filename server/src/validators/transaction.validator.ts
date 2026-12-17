import { z } from 'zod';

export const createTransferSchema = z.object({
  beneficiaryId: z.string().uuid(),
  totalEur: z.number().positive().finite(),
});

export const transactionIdParamSchema = z.object({
  id: z.string().uuid('Identifiant de transaction invalide'),
});
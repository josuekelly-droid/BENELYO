import { z } from 'zod';
export declare const createTransferSchema: z.ZodObject<{
    beneficiaryId: z.ZodString;
    amountEur: z.ZodNumber;
}, z.core.$strip>;
export declare const transactionIdParamSchema: z.ZodObject<{
    id: z.ZodString;
}, z.core.$strip>;
//# sourceMappingURL=transaction.validator.d.ts.map
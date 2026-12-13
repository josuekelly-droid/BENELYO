import { z } from 'zod';
export declare const beneficiarySchema: z.ZodObject<{
    firstName: z.ZodString;
    lastName: z.ZodString;
    phone: z.ZodString;
    operator: z.ZodEnum<{
        MTN: "MTN";
        MOOV: "MOOV";
    }>;
}, z.core.$strip>;
export declare const idParamSchema: z.ZodObject<{
    id: z.ZodString;
}, z.core.$strip>;
export declare const updateBeneficiarySchema: z.ZodObject<{
    firstName: z.ZodOptional<z.ZodString>;
    lastName: z.ZodOptional<z.ZodString>;
    phone: z.ZodOptional<z.ZodString>;
    operator: z.ZodOptional<z.ZodEnum<{
        MTN: "MTN";
        MOOV: "MOOV";
    }>>;
}, z.core.$strip>;
//# sourceMappingURL=beneficiary.validator.d.ts.map
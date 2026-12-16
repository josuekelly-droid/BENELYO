import { Prisma } from '@prisma/client';
export declare const computeAmounts: (amountEurInput: number) => Promise<{
    amountEur: Prisma.Decimal;
    commissionEur: Prisma.Decimal;
    netAmountEur: Prisma.Decimal;
    exchangeRate: Prisma.Decimal;
    grossAmountXof: Prisma.Decimal;
    amountXof: Prisma.Decimal;
}>;
export declare const createTransfer: (userId: string, beneficiaryId: string, amountEurInput: number) => Promise<{
    transactionId: string;
    reference: string;
    paymentUrl: any;
    amounts: {
        amountEur: string;
        commissionEur: string;
        netAmountEur: string;
        exchangeRate: string;
        grossAmountXof: string;
        amountXof: string;
    };
}>;
//# sourceMappingURL=transaction.service.d.ts.map
export declare const sendVerificationEmail: (to: string, firstName: string, token: string) => Promise<void>;
export declare const sendPasswordResetEmail: (to: string, firstName: string, token: string) => Promise<void>;
export declare const sendTransferConfirmedEmail: (to: string, firstName: string, reference: string, amountEur: string, amountXof: string, beneficiaryName: string) => Promise<void>;
export declare const sendTransferSuccessEmail: (to: string, firstName: string, reference: string, amountXof: string, beneficiaryName: string, beneficiaryPhone: string) => Promise<void>;
export declare const sendTransferFailedEmail: (to: string, firstName: string, reference: string, amountEur: string, reason: string) => Promise<void>;
//# sourceMappingURL=email.d.ts.map
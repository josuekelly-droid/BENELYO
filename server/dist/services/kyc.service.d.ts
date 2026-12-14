export declare const saveKycDocument: (userId: string, type: string, file: Express.Multer.File) => Promise<{
    type: string;
    userId: string;
    id: string;
    createdAt: Date;
    updatedAt: Date;
    status: string;
    storagePath: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    rejectionReason: string | null;
    reviewedAt: Date | null;
    reviewedBy: string | null;
}>;
export declare const getKycDocumentFile: (documentId: string) => Promise<{
    buffer: Buffer<ArrayBufferLike>;
    mimeType: string;
    originalName: string;
}>;
//# sourceMappingURL=kyc.service.d.ts.map
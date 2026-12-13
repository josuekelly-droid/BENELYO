export interface JwtPayload {
    userId: string;
    role: string;
    jti: string;
}
export declare const signToken: (userId: string, role: string, rememberMe?: boolean) => string;
export declare const verifyToken: (token: string) => JwtPayload;
export declare const storeSession: (jti: string, userId: string, rememberMe?: boolean) => Promise<void>;
export declare const isSessionValid: (jti: string) => Promise<boolean>;
export declare const revokeSession: (jti: string) => Promise<void>;
//# sourceMappingURL=jwt.d.ts.map
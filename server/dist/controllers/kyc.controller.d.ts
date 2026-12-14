import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
export declare const getKycStatus: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const submitKyc: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const listPendingKyc: (_req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const approveKyc: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const rejectKyc: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=kyc.controller.d.ts.map
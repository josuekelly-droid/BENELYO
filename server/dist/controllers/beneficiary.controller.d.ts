import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
export declare const createBeneficiary: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const listBeneficiaries: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const updateBeneficiary: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const deleteBeneficiary: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=beneficiary.controller.d.ts.map
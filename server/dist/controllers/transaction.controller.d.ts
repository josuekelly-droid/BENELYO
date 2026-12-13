import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
export declare const simulateTransfer: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const createTransferHandler: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const listTransactions: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getTransaction: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=transaction.controller.d.ts.map
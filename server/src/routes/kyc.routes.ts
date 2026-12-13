import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';
import { saveKycDocument, getKycDocumentFile } from '../services/kyc.service';
import { AppError } from '../utils/errors';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 Mo max
});

// ===== ROUTES UTILISATEUR =====
router.post(
  '/upload',
  requireAuth,
  upload.single('document'),
  async (req: any, res, next) => {
    try {
      const { type } = req.body;
      if (!type) throw new AppError('Type de document requis', 400);
      const doc = await saveKycDocument(req.user!.userId, type, req.file);
      res.status(201).json({ success: true, data: doc });
    } catch (err) {
      next(err);
    }
  }
);

// ===== ROUTES ADMIN =====
router.get(
  '/:documentId',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  async (req, res, next) => {
    try {
      const file = await getKycDocumentFile(req.params.documentId);
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${file.originalName}"`
      );
      res.send(file.buffer);
    } catch (err) {
      next(err);
    }
  }
);

export default router;